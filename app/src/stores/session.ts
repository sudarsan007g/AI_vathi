import { useState, useEffect } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { z } from 'zod';
import {
  Lesson,
  LessonSchema,
  Quiz,
  QuizSchema,
  TeachingPlan,
  TeachingPlanSchema,
  AdaptiveExplanationSession,
  AdaptiveExplanationSessionSchema,
  AdaptiveMode,
  AskScope,
  StageDiagnostic,
  StageDiagnosticSchema,
  AdaptedStep,
  ValidClassLevel,
  ValidBoardId,
  ValidLanguage,
} from '@ai-vathi/shared';

export interface QnAItem {
  id: string;
  question: string;
  answer: string;
  relatedStepOrder?: number;
}

export interface PendingLessonInput {
  text: string;
  classLevel: ValidClassLevel;
  board: ValidBoardId;
  language: ValidLanguage;
  documentScope?: AskScope;
  documentScopeLabel?: string;
}

export interface SessionState {
  currentLesson: Lesson | null;
  currentQuiz: Quiz | null;
  currentPlan: TeachingPlan | null;
  activeStepIndex: number;
  adaptiveSession: AdaptiveExplanationSession | null;
  activeAdaptiveMode: AdaptiveMode;
  diagnostics: StageDiagnostic[];
  qaByLessonId: Record<string, QnAItem[]>;
  pendingInput: PendingLessonInput | null;
  pendingDraftText: string;
}

const SESSION_STORAGE_KEY = 'ai_vathi_learning_session_v1';

const QnAItemSchema = z.object({
  id: z.string(),
  question: z.string(),
  answer: z.string(),
  relatedStepOrder: z.number().int().optional(),
});

const PersistedSessionSchema = z.object({
  currentLesson: LessonSchema.nullable(),
  currentQuiz: QuizSchema.nullable(),
  currentPlan: TeachingPlanSchema.nullable().optional().default(null),
  activeStepIndex: z.number().int().min(0).default(0),
  adaptiveSession: AdaptiveExplanationSessionSchema.nullable().optional().default(null),
  diagnostics: z.array(StageDiagnosticSchema).optional().default([]),
  qaByLessonId: z.record(z.string(), z.array(QnAItemSchema)).optional().default({}),
});

const initialSessionState: SessionState = {
  currentLesson: null,
  currentQuiz: null,
  currentPlan: null,
  activeStepIndex: 0,
  adaptiveSession: null,
  activeAdaptiveMode: 'standard',
  diagnostics: [],
  qaByLessonId: {},
  pendingInput: null,
  pendingDraftText: '',
};

let memorySession: SessionState = { ...initialSessionState };
let sessionHydrated = false;
let sessionHydrationPromise: Promise<SessionState> | null = null;

const sessionListeners = new Set<(state: SessionState, hydrated: boolean) => void>();

function notify() {
  sessionListeners.forEach((listener) => listener(memorySession, sessionHydrated));
}

async function persistSession(next: SessionState) {
  try {
    const payload = {
      currentLesson: next.currentLesson,
      currentQuiz: next.currentQuiz,
      currentPlan: next.currentPlan,
      activeStepIndex: next.activeStepIndex,
      adaptiveSession: next.adaptiveSession,
      diagnostics: next.diagnostics,
      qaByLessonId: next.qaByLessonId,
    };
    await AsyncStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(payload));
  } catch (e) {
    console.warn('Could not persist learning session:', e);
  }
}

export async function loadStoredSession(): Promise<SessionState> {
  if (sessionHydrated) {
    return memorySession;
  }
  if (sessionHydrationPromise) {
    return sessionHydrationPromise;
  }

  sessionHydrationPromise = (async () => {
    try {
      const raw = await AsyncStorage.getItem(SESSION_STORAGE_KEY);
      if (raw) {
        const parsedJson: unknown = JSON.parse(raw);
        const validated = PersistedSessionSchema.safeParse(parsedJson);
        if (validated.success) {
          const data = validated.data;
          const totalSteps = data.currentLesson?.steps.length ?? 0;
          const boundedStepIndex =
            totalSteps > 0 ? Math.min(Math.max(0, data.activeStepIndex), totalSteps - 1) : 0;

          memorySession = {
            ...memorySession,
            currentLesson: data.currentLesson,
            currentQuiz: data.currentQuiz,
            currentPlan: data.currentPlan ?? null,
            activeStepIndex: boundedStepIndex,
            adaptiveSession: data.adaptiveSession ?? null,
            activeAdaptiveMode: data.adaptiveSession?.currentMode ?? 'standard',
            diagnostics: data.diagnostics ?? [],
            qaByLessonId: data.qaByLessonId ?? {},
          };
        } else {
          await AsyncStorage.removeItem(SESSION_STORAGE_KEY);
        }
      }
    } catch (e) {
      console.warn('Could not load saved learning session:', e);
    } finally {
      sessionHydrated = true;
      notify();
    }
    return memorySession;
  })();

  return sessionHydrationPromise;
}

export function setPendingInput(input: PendingLessonInput | null) {
  memorySession = {
    ...memorySession,
    pendingInput: input,
  };
  notify();
}

export function setPendingDraftText(text: string) {
  memorySession = {
    ...memorySession,
    pendingDraftText: text,
  };
  notify();
}

export function setCurrentLesson(
  lesson: Lesson | null,
  quiz?: Quiz | null,
  plan?: TeachingPlan | null,
  diagnostics?: StageDiagnostic[]
) {
  memorySession = {
    ...memorySession,
    currentLesson: lesson,
    currentQuiz: quiz || null,
    currentPlan: plan || null,
    activeStepIndex: 0,
    adaptiveSession: null,
    activeAdaptiveMode: 'standard',
    diagnostics: diagnostics || [],
    pendingInput: null,
    pendingDraftText: '',
  };
  notify();
  void persistSession(memorySession);
}

export function setAdaptiveSession(session: AdaptiveExplanationSession | null) {
  memorySession = {
    ...memorySession,
    adaptiveSession: session,
    activeAdaptiveMode: session ? session.currentMode : 'standard',
  };
  notify();
  void persistSession(memorySession);
}

export function setAdaptedStep(stepOrder: number, adaptedStep: AdaptedStep) {
  if (!memorySession.adaptiveSession) return;
  const updatedSession: AdaptiveExplanationSession = {
    ...memorySession.adaptiveSession,
    adaptedSteps: {
      ...memorySession.adaptiveSession.adaptedSteps,
      [stepOrder]: adaptedStep,
    },
    currentMode: adaptedStep.mode,
  };
  memorySession = {
    ...memorySession,
    adaptiveSession: updatedSession,
    activeAdaptiveMode: adaptedStep.mode,
  };
  notify();
  void persistSession(memorySession);
}

export function setActiveStepIndex(index: number) {
  const totalSteps = memorySession.currentLesson?.steps.length ?? 0;
  const bounded = totalSteps > 0 ? Math.min(Math.max(0, index), totalSteps - 1) : 0;
  memorySession = {
    ...memorySession,
    activeStepIndex: bounded,
  };
  notify();
  void persistSession(memorySession);
}

export function appendLessonQA(lessonId: string, item: QnAItem) {
  const existing = memorySession.qaByLessonId[lessonId] || [];
  memorySession = {
    ...memorySession,
    qaByLessonId: {
      ...memorySession.qaByLessonId,
      [lessonId]: [...existing, item],
    },
  };
  notify();
  void persistSession(memorySession);
}

export async function clearLearningSession() {
  memorySession = { ...initialSessionState };
  sessionHydrated = true;
  notify();
  try {
    await AsyncStorage.removeItem(SESSION_STORAGE_KEY);
  } catch (e) {
    console.warn('Could not clear learning session:', e);
  }
}

export function getCurrentSession(): SessionState {
  return memorySession;
}

export function useSession() {
  const [state, setState] = useState<{ session: SessionState; isHydrated: boolean }>({
    session: memorySession,
    isHydrated: sessionHydrated,
  });

  useEffect(() => {
    const listener = (sess: SessionState, hydrated: boolean) => {
      setState({ session: sess, isHydrated: hydrated });
    };
    sessionListeners.add(listener);
    if (!sessionHydrated) {
      loadStoredSession().then((sess) => {
        setState({ session: sess, isHydrated: true });
      });
    }
    return () => {
      sessionListeners.delete(listener);
    };
  }, []);

  return {
    ...state.session,
    isHydrated: state.isHydrated,
    setCurrentLesson,
    setAdaptiveSession,
    setAdaptedStep,
    setActiveStepIndex,
    setPendingInput,
    setPendingDraftText,
    appendLessonQA,
    clearLearningSession,
  };
}
