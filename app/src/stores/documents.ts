import { useEffect, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  GroundedAnswer,
  ProcessingJob,
  StudyDocument,
} from '@ai-vathi/shared';
import {
  checkServerHealth,
  deleteDocument as apiDeleteDocument,
  getDocumentDetail,
  listDocuments,
  listSavedDocumentIds,
  renameDocument as apiRenameDocument,
  retryDocumentProcessing as apiRetryDocument,
  ServerHealth,
  toggleSavedDocument as apiToggleSavedDocument,
} from '../services/apiClient';

const DOCUMENTS_CACHE_KEY = 'ai_vathi_documents_cache_v1';
const MAX_RECENT_DOCUMENTS = 8;

export interface DocumentQaTurn {
  id: string;
  question: string;
  answer: GroundedAnswer;
  createdAt: string;
}

export interface DocumentsStoreState {
  documents: StudyDocument[];
  recentDocumentIds: string[];
  savedDocumentIds: string[];
  jobsByDocId: Record<string, ProcessingJob>;
  qaByScopeKey: Record<string, DocumentQaTurn[]>;
  serverHealth: ServerHealth | null;
  isLoading: boolean;
  isRefreshing: boolean;
  serverError: string | null;
}

const initialState: DocumentsStoreState = {
  documents: [],
  recentDocumentIds: [],
  savedDocumentIds: [],
  jobsByDocId: {},
  qaByScopeKey: {},
  serverHealth: null,
  isLoading: false,
  isRefreshing: false,
  serverError: null,
};

let memoryState: DocumentsStoreState = { ...initialState };
let hasHydrated = false;
let hydrationPromise: Promise<DocumentsStoreState> | null = null;
const activePollers = new Set<string>();
const listeners = new Set<(state: DocumentsStoreState, hydrated: boolean) => void>();

function notify() {
  listeners.forEach((l) => l(memoryState, hasHydrated));
}

function updateState(updater: (prev: DocumentsStoreState) => DocumentsStoreState) {
  memoryState = updater(memoryState);
  notify();
}

async function persistCache(state: DocumentsStoreState): Promise<void> {
  try {
    await AsyncStorage.setItem(
      DOCUMENTS_CACHE_KEY,
      JSON.stringify({
        documents: state.documents,
        recentDocumentIds: state.recentDocumentIds,
        savedDocumentIds: state.savedDocumentIds,
      })
    );
  } catch {
    // Cache persistence failures are non-fatal
  }
}

export async function loadDocumentsCache(): Promise<DocumentsStoreState> {
  if (hasHydrated) return memoryState;
  if (hydrationPromise) return hydrationPromise;

  hydrationPromise = (async () => {
    try {
      const raw = await AsyncStorage.getItem(DOCUMENTS_CACHE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<{
          documents: StudyDocument[];
          recentDocumentIds: string[];
          savedDocumentIds: string[];
        }>;
        memoryState = {
          ...memoryState,
          documents: Array.isArray(parsed.documents) ? parsed.documents : [],
          recentDocumentIds: Array.isArray(parsed.recentDocumentIds)
            ? parsed.recentDocumentIds
            : [],
          savedDocumentIds: Array.isArray(parsed.savedDocumentIds)
            ? parsed.savedDocumentIds
            : [],
        };
      }
    } catch {
      // Ignore corrupt cache
    } finally {
      hasHydrated = true;
      notify();
    }
    return memoryState;
  })();

  return hydrationPromise;
}

export function pollDocumentUntilDone(docId: string): void {
  if (activePollers.has(docId)) return;
  activePollers.add(docId);

  const runLoop = async () => {
    try {
      for (let attempt = 0; attempt < 180; attempt += 1) {
        if (!activePollers.has(docId)) break;
        const detail = await getDocumentDetail(docId);
        updateState((prev) => {
          const exists = prev.documents.some((d) => d.id === docId);
          const nextDocs = exists
            ? prev.documents.map((d) => (d.id === docId ? detail.document : d))
            : [detail.document, ...prev.documents];
          const nextJobs = detail.job
            ? { ...prev.jobsByDocId, [docId]: detail.job }
            : prev.jobsByDocId;
          const next = {
            ...prev,
            documents: nextDocs,
            jobsByDocId: nextJobs,
            serverError: null,
          };
          void persistCache(next);
          return next;
        });

        if (detail.document.status === 'completed' || detail.document.status === 'failed') {
          break;
        }
        await new Promise((r) => setTimeout(r, 900));
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Status check failed.';
      updateState((prev) => ({ ...prev, serverError: message }));
    } finally {
      activePollers.delete(docId);
    }
  };

  void runLoop();
}

export async function refreshDocuments(silent = false): Promise<void> {
  await loadDocumentsCache();
  updateState((prev) => ({
    ...prev,
    isLoading: !silent && prev.documents.length === 0,
    isRefreshing: silent || prev.documents.length > 0,
    serverError: null,
  }));

  try {
    const [health, docs, savedIds] = await Promise.all([
      checkServerHealth().catch(() => null),
      listDocuments(),
      listSavedDocumentIds().catch(() => memoryState.savedDocumentIds),
    ]);

    updateState((prev) => {
      const validIds = new Set(docs.map((d) => d.id));
      const next = {
        ...prev,
        documents: docs,
        savedDocumentIds: savedIds.filter((id) => validIds.has(id)),
        recentDocumentIds: prev.recentDocumentIds.filter((id) => validIds.has(id)),
        serverHealth: health ?? prev.serverHealth,
        isLoading: false,
        isRefreshing: false,
        serverError: null,
      };
      void persistCache(next);
      return next;
    });

    for (const d of docs) {
      if (d.status !== 'completed' && d.status !== 'failed') {
        pollDocumentUntilDone(d.id);
      }
    }
  } catch (err) {
    const message =
      err instanceof Error ? err.message : 'Could not sync documents from server.';
    updateState((prev) => ({
      ...prev,
      isLoading: false,
      isRefreshing: false,
      serverError: message,
    }));
  }
}

export function registerUploadedDocument(
  doc: StudyDocument,
  job: ProcessingJob | null
): void {
  updateState((prev) => {
    const filtered = prev.documents.filter((d) => d.id !== doc.id);
    const nextJobs = job ? { ...prev.jobsByDocId, [doc.id]: job } : prev.jobsByDocId;
    const nextRecent = [doc.id, ...prev.recentDocumentIds.filter((x) => x !== doc.id)].slice(
      0,
      MAX_RECENT_DOCUMENTS
    );
    const next: DocumentsStoreState = {
      ...prev,
      documents: [doc, ...filtered],
      jobsByDocId: nextJobs,
      recentDocumentIds: nextRecent,
      serverError: null,
    };
    void persistCache(next);
    return next;
  });

  if (doc.status !== 'completed' && doc.status !== 'failed') {
    pollDocumentUntilDone(doc.id);
  }
}

export function markDocumentOpened(docId: string): void {
  updateState((prev) => {
    const nextRecent = [docId, ...prev.recentDocumentIds.filter((x) => x !== docId)].slice(
      0,
      MAX_RECENT_DOCUMENTS
    );
    const next = { ...prev, recentDocumentIds: nextRecent };
    void persistCache(next);
    return next;
  });
}

export async function renameStudyDocument(id: string, title: string): Promise<StudyDocument> {
  const updated = await apiRenameDocument(id, title);
  updateState((prev) => {
    const next = {
      ...prev,
      documents: prev.documents.map((d) => (d.id === id ? updated : d)),
    };
    void persistCache(next);
    return next;
  });
  return updated;
}

export async function retryStudyDocument(id: string): Promise<void> {
  const result = await apiRetryDocument(id);
  registerUploadedDocument(result.document, result.job);
}

export async function deleteStudyDocument(id: string): Promise<void> {
  activePollers.delete(id);
  await apiDeleteDocument(id);
  updateState((prev) => {
    const nextJobs = { ...prev.jobsByDocId };
    delete nextJobs[id];
    const next: DocumentsStoreState = {
      ...prev,
      documents: prev.documents.filter((d) => d.id !== id),
      recentDocumentIds: prev.recentDocumentIds.filter((x) => x !== id),
      savedDocumentIds: prev.savedDocumentIds.filter((x) => x !== id),
      jobsByDocId: nextJobs,
    };
    void persistCache(next);
    return next;
  });
}

export async function toggleDocumentSaved(id: string): Promise<boolean> {
  const isNowSaved = await apiToggleSavedDocument(id);
  updateState((prev) => {
    const nextIds = isNowSaved
      ? Array.from(new Set([id, ...prev.savedDocumentIds]))
      : prev.savedDocumentIds.filter((x) => x !== id);
    const next = { ...prev, savedDocumentIds: nextIds };
    void persistCache(next);
    return next;
  });
  return isNowSaved;
}

export function appendDocumentQaTurn(scopeKey: string, turn: DocumentQaTurn): void {
  updateState((prev) => {
    const existing = prev.qaByScopeKey[scopeKey] || [];
    return {
      ...prev,
      qaByScopeKey: {
        ...prev.qaByScopeKey,
        [scopeKey]: [...existing, turn],
      },
    };
  });
}

export async function clearDocumentsStore(): Promise<void> {
  activePollers.clear();
  memoryState = { ...initialState };
  notify();
  try {
    await AsyncStorage.removeItem(DOCUMENTS_CACHE_KEY);
  } catch {
    // Ignore
  }
}

export function useDocuments() {
  const [state, setState] = useState<DocumentsStoreState>(memoryState);
  const [hydrated, setHydrated] = useState<boolean>(hasHydrated);

  useEffect(() => {
    const listener = (next: DocumentsStoreState, nextHydrated: boolean) => {
      setState(next);
      setHydrated(nextHydrated);
    };
    listeners.add(listener);
    if (!hasHydrated) {
      void loadDocumentsCache().then((cached) => {
        setState(cached);
        setHydrated(true);
      });
    }
    return () => {
      listeners.delete(listener);
    };
  }, []);

  const recentDocuments = state.recentDocumentIds
    .map((id) => state.documents.find((d) => d.id === id))
    .filter((d): d is StudyDocument => Boolean(d));

  const savedDocuments = state.savedDocumentIds
    .map((id) => state.documents.find((d) => d.id === id))
    .filter((d): d is StudyDocument => Boolean(d));

  return {
    ...state,
    recentDocuments,
    savedDocuments,
    isHydrated: hydrated,
    refreshDocuments,
    registerUploadedDocument,
    markDocumentOpened,
    renameStudyDocument,
    retryStudyDocument,
    deleteStudyDocument,
    toggleDocumentSaved,
    appendDocumentQaTurn,
    clearDocumentsStore,
  };
}

