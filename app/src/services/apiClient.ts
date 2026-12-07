import AsyncStorage from '@react-native-async-storage/async-storage';
import * as SecureStore from 'expo-secure-store';
import {
  AskDocumentQuestionRequest,
  DocumentChapter,
  DocumentPage,
  DocumentQuizRequest,
  GroundedAnswer,
  GroundedAnswerSchema,
  PipelineExecutionResult,
  PipelineExecutionResultSchema,
  ProcessingJob,
  Quiz,
  QuizSchema,
  RetrievalDiagnostics,
  StudyDocument,
  ValidBoardId,
  ValidClassLevel,
  ValidLanguage,
  ValidSubjectId,
} from '@ai-vathi/shared';

const AUTH_SESSION_STORAGE_KEY = 'ai_vathi_auth_session_v1';

export interface AuthSession {
  ownerId: string;
  token: string;
}

export interface ServerHealth {
  status: string;
  geminiConfigured: boolean;
  geminiModel: string | null;
  embeddingModel: string;
  isRealSemanticEmbeddings: boolean;
  ocrEngine: string;
  maxPdfBytes: number;
  maxPages: number;
}

export interface UploadDocumentParams {
  fileUri: string;
  fileName: string;
  mimeType: string;
  title: string;
  classLevel: ValidClassLevel;
  board: ValidBoardId;
  subject: ValidSubjectId;
  language: ValidLanguage;
  chapterLabel?: string;
}

export interface UploadDocumentResponse {
  duplicate: boolean;
  document: StudyDocument;
  job: ProcessingJob | null;
}

export interface DocumentDetailResponse {
  document: StudyDocument;
  chapters: DocumentChapter[];
  job: ProcessingJob | null;
}

export class ApiClientError extends Error {
  constructor(
    message: string,
    public readonly statusCode: number = 0,
    public readonly isNetworkError: boolean = false
  ) {
    super(message);
    this.name = 'ApiClientError';
  }
}

export function getApiBaseUrl(): string {
  const configured = process.env.EXPO_PUBLIC_API_URL?.trim();
  const base = configured && configured.length > 0 ? configured : 'http://127.0.0.1:3001';
  return base.replace(/\/+$/, '');
}

let cachedSession: AuthSession | null = null;
let sessionPromise: Promise<AuthSession> | null = null;

async function readStoredSession(): Promise<AuthSession | null> {
  if (cachedSession) return cachedSession;
  try {
    const secureRaw = await SecureStore.getItemAsync(AUTH_SESSION_STORAGE_KEY);
    if (secureRaw) {
      const parsed = JSON.parse(secureRaw) as Partial<AuthSession>;
      if (parsed.ownerId && parsed.token) {
        cachedSession = { ownerId: parsed.ownerId, token: parsed.token };
        return cachedSession;
      }
    }
  } catch {
    // SecureStore might be unavailable in certain environments; fall back to AsyncStorage
  }

  try {
    const fallbackRaw = await AsyncStorage.getItem(AUTH_SESSION_STORAGE_KEY);
    if (fallbackRaw) {
      const parsed = JSON.parse(fallbackRaw) as Partial<AuthSession>;
      if (parsed.ownerId && parsed.token) {
        cachedSession = { ownerId: parsed.ownerId, token: parsed.token };
        return cachedSession;
      }
    }
  } catch {
    // Ignore storage read failure
  }

  return null;
}

async function writeStoredSession(session: AuthSession): Promise<void> {
  cachedSession = session;
  const serialized = JSON.stringify(session);
  try {
    await SecureStore.setItemAsync(AUTH_SESSION_STORAGE_KEY, serialized);
  } catch {
    await AsyncStorage.setItem(AUTH_SESSION_STORAGE_KEY, serialized);
  }
}

export async function clearApiSession(): Promise<void> {
  cachedSession = null;
  sessionPromise = null;
  try {
    await SecureStore.deleteItemAsync(AUTH_SESSION_STORAGE_KEY);
  } catch {
    // Ignore
  }
  try {
    await AsyncStorage.removeItem(AUTH_SESSION_STORAGE_KEY);
  } catch {
    // Ignore
  }
}

async function fetchWithTimeout(
  url: string,
  init: RequestInit,
  timeoutMs = 25000
): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...init, signal: controller.signal });
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    const isAbort = err instanceof Error && err.name === 'AbortError';
    throw new ApiClientError(
      isAbort
        ? 'Server request timed out. Please check your connection and try again.'
        : `Cannot reach AI Vathi document service (${getApiBaseUrl()}): ${msg}`,
      0,
      true
    );
  } finally {
    clearTimeout(timer);
  }
}

export async function ensureAuthSession(forceRefresh = false): Promise<AuthSession> {
  if (!forceRefresh) {
    const existing = await readStoredSession();
    if (existing) return existing;
    if (sessionPromise) return sessionPromise;
  } else {
    await clearApiSession();
  }

  sessionPromise = (async () => {
    const res = await fetchWithTimeout(
      `${getApiBaseUrl()}/v1/auth/session`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({}),
      },
      15000
    );

    if (!res.ok) {
      throw new ApiClientError(
        `Could not create secure session (HTTP ${res.status}).`,
        res.status
      );
    }

    const data = (await res.json()) as Partial<AuthSession>;
    if (!data.ownerId || !data.token) {
      throw new ApiClientError('Server returned an invalid session payload.', 500);
    }

    const session: AuthSession = { ownerId: data.ownerId, token: data.token };
    await writeStoredSession(session);
    return session;
  })();

  try {
    return await sessionPromise;
  } finally {
    sessionPromise = null;
  }
}

async function requestJson<T>(
  path: string,
  init: RequestInit = {},
  timeoutMs = 25000,
  allowReauthRetry = true
): Promise<T> {
  const session = await ensureAuthSession(false);
  const headers: Record<string, string> = {
    Authorization: `Bearer ${session.token}`,
    ...((init.headers as Record<string, string> | undefined) || {}),
  };

  if (init.body && !headers['Content-Type']) {
    headers['Content-Type'] = 'application/json';
  }

  const res = await fetchWithTimeout(`${getApiBaseUrl()}${path}`, { ...init, headers }, timeoutMs);

  if (res.status === 401 && allowReauthRetry) {
    await ensureAuthSession(true);
    return requestJson<T>(path, init, timeoutMs, false);
  }

  let payload: unknown = null;
  const text = await res.text();
  if (text) {
    try {
      payload = JSON.parse(text);
    } catch {
      payload = { message: text };
    }
  }

  if (!res.ok) {
    const errObj = payload as { error?: string; message?: string } | null;
    const message =
      errObj?.error || errObj?.message || `Server error (HTTP ${res.status}).`;
    throw new ApiClientError(message, res.status, false);
  }

  return payload as T;
}

export async function getAuthHeaders(): Promise<Record<string, string>> {
  const session = await ensureAuthSession(false);
  return {
    Authorization: `Bearer ${session.token}`,
  };
}

export function buildPageImageUrl(documentId: string, pageSeq: number): string {
  return `${getApiBaseUrl()}/v1/documents/${encodeURIComponent(documentId)}/pages/${pageSeq}/image`;
}

export async function checkServerHealth(): Promise<ServerHealth> {
  const res = await fetchWithTimeout(`${getApiBaseUrl()}/v1/health`, { method: 'GET' }, 8000);
  if (!res.ok) {
    throw new ApiClientError(`Health check failed (HTTP ${res.status})`, res.status);
  }
  return (await res.json()) as ServerHealth;
}

export async function uploadDocumentFile(
  params: UploadDocumentParams,
  onProgress?: (fraction: number) => void
): Promise<UploadDocumentResponse> {
  const sendOnce = async (allowRetry: boolean): Promise<UploadDocumentResponse> => {
    const session = await ensureAuthSession(false);
    const url = `${getApiBaseUrl()}/v1/documents/upload`;

    const result = await new Promise<{ status: number; bodyText: string }>((resolve, reject) => {
      const xhr = new XMLHttpRequest();
      xhr.open('POST', url);
      xhr.timeout = 90000;
      xhr.setRequestHeader('Authorization', `Bearer ${session.token}`);

      xhr.upload.onprogress = (evt) => {
        if (evt.lengthComputable && evt.total > 0 && onProgress) {
          onProgress(Math.min(1, Math.max(0, evt.loaded / evt.total)));
        }
      };

      xhr.onload = () => {
        resolve({ status: xhr.status, bodyText: xhr.responseText || '' });
      };

      xhr.onerror = () => {
        reject(
          new ApiClientError(
            `Upload connection failed. Ensure AI Vathi backend is running at ${getApiBaseUrl()}.`,
            0,
            true
          )
        );
      };

      xhr.ontimeout = () => {
        reject(
          new ApiClientError(
            'Upload timed out. Large documents require a steady connection.',
            408,
            true
          )
        );
      };

      const form = new FormData();
      form.append('title', params.title);
      form.append('classLevel', String(params.classLevel));
      form.append('board', params.board);
      form.append('subject', params.subject);
      form.append('language', params.language);
      if (params.chapterLabel?.trim()) {
        form.append('chapterLabel', params.chapterLabel.trim());
      }
      form.append(
        'file',
        {
          uri: params.fileUri,
          name: params.fileName,
          type: params.mimeType || 'application/octet-stream',
        } as unknown as Blob
      );

      xhr.send(form);
    });

    if (result.status === 401 && allowRetry) {
      await ensureAuthSession(true);
      return sendOnce(false);
    }

    let parsed: unknown = null;
    if (result.bodyText) {
      try {
        parsed = JSON.parse(result.bodyText);
      } catch {
        parsed = { message: result.bodyText };
      }
    }

    if (result.status < 200 || result.status >= 300) {
      const errObj = parsed as { error?: string; message?: string } | null;
      throw new ApiClientError(
        errObj?.error || errObj?.message || `Upload rejected (HTTP ${result.status}).`,
        result.status
      );
    }

    onProgress?.(1);
    return parsed as UploadDocumentResponse;
  };

  return sendOnce(true);
}

export async function listDocuments(filters?: {
  q?: string;
  subject?: string;
  classLevel?: number;
  board?: string;
}): Promise<StudyDocument[]> {
  const qs = new URLSearchParams();
  if (filters?.q?.trim()) qs.set('q', filters.q.trim());
  if (filters?.subject && filters.subject !== 'all') qs.set('subject', filters.subject);
  if (filters?.classLevel) qs.set('classLevel', String(filters.classLevel));
  if (filters?.board && filters.board !== 'all') qs.set('board', filters.board);
  const suffix = qs.toString() ? `?${qs.toString()}` : '';
  const data = await requestJson<{ documents: StudyDocument[] }>(`/v1/documents${suffix}`);
  return data.documents || [];
}

export async function getDocumentDetail(id: string): Promise<DocumentDetailResponse> {
  return requestJson<DocumentDetailResponse>(`/v1/documents/${encodeURIComponent(id)}`);
}

export async function getDocumentPages(
  id: string,
  opts?: { offset?: number; limit?: number; pageNumber?: number }
): Promise<DocumentPage[]> {
  const qs = new URLSearchParams();
  if (typeof opts?.offset === 'number') qs.set('offset', String(opts.offset));
  if (typeof opts?.limit === 'number') qs.set('limit', String(opts.limit));
  if (typeof opts?.pageNumber === 'number') qs.set('pageNumber', String(opts.pageNumber));
  const suffix = qs.toString() ? `?${qs.toString()}` : '';
  const data = await requestJson<{ pages: DocumentPage[] }>(
    `/v1/documents/${encodeURIComponent(id)}/pages${suffix}`
  );
  return data.pages || [];
}

export async function renameDocument(id: string, title: string): Promise<StudyDocument> {
  const data = await requestJson<{ document: StudyDocument }>(
    `/v1/documents/${encodeURIComponent(id)}`,
    {
      method: 'PATCH',
      body: JSON.stringify({ title }),
    }
  );
  return data.document;
}

export async function retryDocumentProcessing(
  id: string
): Promise<{ document: StudyDocument; job: ProcessingJob }> {
  return requestJson<{ document: StudyDocument; job: ProcessingJob }>(
    `/v1/documents/${encodeURIComponent(id)}/retry`,
    {
      method: 'POST',
      body: JSON.stringify({}),
    }
  );
}

export async function deleteDocument(id: string): Promise<void> {
  await requestJson<{ deleted: boolean; id: string }>(
    `/v1/documents/${encodeURIComponent(id)}`,
    { method: 'DELETE' }
  );
}

export async function listSavedDocumentIds(): Promise<string[]> {
  const data = await requestJson<{ documentIds: string[] }>('/v1/documents/saved');
  return data.documentIds || [];
}

export async function toggleSavedDocument(id: string): Promise<boolean> {
  const data = await requestJson<{ documentId: string; saved: boolean }>(
    `/v1/documents/saved/${encodeURIComponent(id)}`,
    {
      method: 'POST',
      body: JSON.stringify({}),
    }
  );
  return Boolean(data.saved);
}

export async function askDocumentQuestion(
  req: AskDocumentQuestionRequest
): Promise<{ conversationId: string; answer: GroundedAnswer }> {
  const data = await requestJson<{ conversationId: string; answer: unknown }>(
    '/v1/rag/ask',
    {
      method: 'POST',
      body: JSON.stringify(req),
    },
    35000
  );
  return {
    conversationId: data.conversationId,
    answer: GroundedAnswerSchema.parse(data.answer),
  };
}

export async function generateGroundedLesson(req: AskDocumentQuestionRequest): Promise<{
  execution: PipelineExecutionResult;
  diagnostics: RetrievalDiagnostics;
  providerMode: 'gemini' | 'development_lexical';
}> {
  const data = await requestJson<{
    execution: unknown;
    diagnostics: RetrievalDiagnostics;
    providerMode: 'gemini' | 'development_lexical';
  }>(
    '/v1/rag/lesson',
    {
      method: 'POST',
      body: JSON.stringify(req),
    },
    45000
  );
  return {
    execution: PipelineExecutionResultSchema.parse(data.execution),
    diagnostics: data.diagnostics,
    providerMode: data.providerMode,
  };
}

export async function generateGroundedQuiz(req: DocumentQuizRequest): Promise<{
  quiz: Quiz;
  diagnostics: RetrievalDiagnostics;
  providerMode: 'gemini' | 'development_lexical';
}> {
  const data = await requestJson<{
    quiz: unknown;
    diagnostics: RetrievalDiagnostics;
    providerMode: 'gemini' | 'development_lexical';
  }>(
    '/v1/rag/quiz',
    {
      method: 'POST',
      body: JSON.stringify(req),
    },
    45000
  );
  return {
    quiz: QuizSchema.parse(data.quiz),
    diagnostics: data.diagnostics,
    providerMode: data.providerMode,
  };
}

