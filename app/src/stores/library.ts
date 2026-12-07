import { useEffect, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { z } from 'zod';
import {
  Lesson,
  LessonSchema,
  Quiz,
  QuizSchema,
  TeachingPlan,
  TeachingPlanSchema,
  VALID_LANGUAGES,
} from '@ai-vathi/shared';
import {
  buildQuizRevisionSummary,
  computeProgressMetrics,
  ProgressMetrics,
} from '../utils/learningHelpers';
import { setCurrentLesson } from './session';
import { clearDocumentsStore } from './documents';
import { clearApiSession } from '../services/apiClient';

const LIBRARY_STORAGE_KEY = 'ai_vathi_learning_library_v1';
const MAX_RECENT_TOPICS = 10;
const MAX_QUIZ_ATTEMPTS = 25;

export const SavedLessonRecordSchema = z.object({
  id: z.string(),
  lesson: LessonSchema,
  quiz: QuizSchema.nullable(),
  plan: TeachingPlanSchema.nullable().optional().default(null),
  savedAt: z.string(),
});

export type SavedLessonRecord = z.infer<typeof SavedLessonRecordSchema>;

export const RecentTopicRecordSchema = z.object({
  lessonId: z.string(),
  concept: z.string(),
  topic: z.string(),
  subject: z.string(),
  classLevel: z.number().int().min(6).max(12),
  board: z.string(),
  language: z.enum(VALID_LANGUAGES),
  lastStudiedAt: z.string(),
  completed: z.boolean().default(false),
  lesson: LessonSchema,
  quiz: QuizSchema.nullable().optional().default(null),
  plan: TeachingPlanSchema.nullable().optional().default(null),
});

export type RecentTopicRecord = z.infer<typeof RecentTopicRecordSchema>;

export const QuizAttemptRecordSchema = z.object({
  id: z.string(),
  lessonId: z.string(),
  concept: z.string(),
  subject: z.string(),
  score: z.number().int().min(0),
  total: z.number().int().min(1),
  percentage: z.number().int().min(0).max(100),
  conceptsToRevise: z.array(z.string()),
  completedAt: z.string(),
});

export type QuizAttemptRecord = z.infer<typeof QuizAttemptRecordSchema>;

const PersistedLibrarySchema = z.object({
  savedLessons: z.array(SavedLessonRecordSchema).optional().default([]),
  recentTopics: z.array(RecentTopicRecordSchema).optional().default([]),
  quizAttempts: z.array(QuizAttemptRecordSchema).optional().default([]),
});

export interface LearningLibraryState {
  savedLessons: SavedLessonRecord[];
  recentTopics: RecentTopicRecord[];
  quizAttempts: QuizAttemptRecord[];
}

const initialLibraryState: LearningLibraryState = {
  savedLessons: [],
  recentTopics: [],
  quizAttempts: [],
};

let memoryLibrary: LearningLibraryState = { ...initialLibraryState };
let libraryHydrated = false;
let libraryHydrationPromise: Promise<LearningLibraryState> | null = null;
const libraryListeners = new Set<(state: LearningLibraryState, hydrated: boolean) => void>();

function notify() {
  libraryListeners.forEach((listener) => listener(memoryLibrary, libraryHydrated));
}

async function persistLibrary(next: LearningLibraryState): Promise<void> {
  try {
    await AsyncStorage.setItem(LIBRARY_STORAGE_KEY, JSON.stringify(next));
  } catch (e) {
    console.warn('Could not persist learning library:', e);
  }
}

export async function loadStoredLibrary(): Promise<LearningLibraryState> {
  if (libraryHydrated) {
    return memoryLibrary;
  }
  if (libraryHydrationPromise) {
    return libraryHydrationPromise;
  }

  libraryHydrationPromise = (async () => {
    try {
      const raw = await AsyncStorage.getItem(LIBRARY_STORAGE_KEY);
      if (raw) {
        const parsedJson: unknown = JSON.parse(raw);
        const validated = PersistedLibrarySchema.safeParse(parsedJson);
        if (validated.success) {
          memoryLibrary = {
            savedLessons: validated.data.savedLessons,
            recentTopics: validated.data.recentTopics.slice(0, MAX_RECENT_TOPICS),
            quizAttempts: validated.data.quizAttempts.slice(0, MAX_QUIZ_ATTEMPTS),
          };
        } else {
          await AsyncStorage.removeItem(LIBRARY_STORAGE_KEY);
          memoryLibrary = { ...initialLibraryState };
        }
      }
    } catch (e) {
      console.warn('Could not load learning library from AsyncStorage:', e);
      memoryLibrary = { ...initialLibraryState };
    } finally {
      libraryHydrated = true;
      notify();
    }
    return memoryLibrary;
  })();

  return libraryHydrationPromise;
}

export function isLessonSaved(lessonId: string): boolean {
  return memoryLibrary.savedLessons.some((item) => item.id === lessonId);
}

export function saveLessonRecord(
  lesson: Lesson,
  quiz: Quiz | null = null,
  plan: TeachingPlan | null = null
): void {
  const now = new Date().toISOString();
  const nextRecord: SavedLessonRecord = {
    id: lesson.id,
    lesson,
    quiz,
    plan,
    savedAt: now,
  };
  const remaining = memoryLibrary.savedLessons.filter((item) => item.id !== lesson.id);
  memoryLibrary = {
    ...memoryLibrary,
    savedLessons: [nextRecord, ...remaining],
  };
  notify();
  void persistLibrary(memoryLibrary);
}

export function removeSavedLesson(lessonId: string): void {
  const nextSaved = memoryLibrary.savedLessons.filter((item) => item.id !== lessonId);
  if (nextSaved.length === memoryLibrary.savedLessons.length) return;
  memoryLibrary = {
    ...memoryLibrary,
    savedLessons: nextSaved,
  };
  notify();
  void persistLibrary(memoryLibrary);
}

export function toggleSaveLesson(
  lesson: Lesson,
  quiz: Quiz | null = null,
  plan: TeachingPlan | null = null
): boolean {
  if (isLessonSaved(lesson.id)) {
    removeSavedLesson(lesson.id);
    return false;
  }
  saveLessonRecord(lesson, quiz, plan);
  return true;
}

export function recordLessonOpened(
  lesson: Lesson,
  quiz: Quiz | null = null,
  plan: TeachingPlan | null = null
): void {
  const existing = memoryLibrary.recentTopics.find((item) => item.lessonId === lesson.id);
  const nextRecord: RecentTopicRecord = {
    lessonId: lesson.id,
    concept: lesson.detectedConcept,
    topic: lesson.detectedTopic,
    subject: lesson.detectedSubject,
    classLevel: lesson.classLevel,
    board: lesson.board,
    language: lesson.language,
    lastStudiedAt: new Date().toISOString(),
    completed: existing?.completed ?? false,
    lesson,
    quiz: quiz ?? existing?.quiz ?? null,
    plan: plan ?? existing?.plan ?? null,
  };

  const others = memoryLibrary.recentTopics.filter((item) => item.lessonId !== lesson.id);
  memoryLibrary = {
    ...memoryLibrary,
    recentTopics: [nextRecord, ...others].slice(0, MAX_RECENT_TOPICS),
  };
  notify();
  void persistLibrary(memoryLibrary);
}

export function markLessonCompleted(lessonId: string): void {
  let changed = false;
  const updatedRecent = memoryLibrary.recentTopics.map((item) => {
    if (item.lessonId !== lessonId || item.completed) return item;
    changed = true;
    return {
      ...item,
      completed: true,
    };
  });
  if (!changed) return;

  memoryLibrary = {
    ...memoryLibrary,
    recentTopics: updatedRecent,
  };
  notify();
  void persistLibrary(memoryLibrary);
}

export function recordQuizAttempt(
  lesson: Lesson | null,
  quiz: Quiz,
  selectedAnswers: Record<string, number>,
  isTamil: boolean
): QuizAttemptRecord {
  const summary = buildQuizRevisionSummary(lesson, quiz, selectedAnswers, isTamil);
  const matchedRecent = memoryLibrary.recentTopics.find((t) => t.lessonId === quiz.lessonId);
  const subject = lesson?.detectedSubject ?? matchedRecent?.subject ?? 'physics';
  const concept =
    lesson?.detectedConcept ??
    matchedRecent?.concept ??
    (isTamil ? 'பாடப் புரிதல் தேர்வு' : 'Lesson Assessment');

  const attempt: QuizAttemptRecord = {
    id: `${quiz.lessonId}-${Date.now()}`,
    lessonId: quiz.lessonId,
    concept,
    subject,
    score: summary.score,
    total: summary.total,
    percentage: summary.percentage,
    conceptsToRevise: summary.conceptsToRevise,
    completedAt: new Date().toISOString(),
  };

  const updatedRecent = memoryLibrary.recentTopics.map((item) =>
    item.lessonId === quiz.lessonId ? { ...item, completed: true } : item
  );

  memoryLibrary = {
    ...memoryLibrary,
    recentTopics: updatedRecent,
    quizAttempts: [attempt, ...memoryLibrary.quizAttempts].slice(0, MAX_QUIZ_ATTEMPTS),
  };
  notify();
  void persistLibrary(memoryLibrary);
  return attempt;
}

export function findStoredLessonById(
  lessonId: string
): { lesson: Lesson; quiz: Quiz | null; plan: TeachingPlan | null } | null {
  const fromSaved = memoryLibrary.savedLessons.find((item) => item.id === lessonId);
  if (fromSaved) {
    return {
      lesson: fromSaved.lesson,
      quiz: fromSaved.quiz ?? null,
      plan: fromSaved.plan ?? null,
    };
  }
  const fromRecent = memoryLibrary.recentTopics.find((item) => item.lessonId === lessonId);
  if (fromRecent) {
    return {
      lesson: fromRecent.lesson,
      quiz: fromRecent.quiz ?? null,
      plan: fromRecent.plan ?? null,
    };
  }
  return null;
}

export function openStoredLesson(
  lesson: Lesson,
  quiz: Quiz | null = null,
  plan: TeachingPlan | null = null
): void {
  setCurrentLesson(lesson, quiz, plan, []);
  recordLessonOpened(lesson, quiz, plan);
}

export async function clearLibraryData(): Promise<void> {
  memoryLibrary = { ...initialLibraryState };
  libraryHydrated = true;
  libraryHydrationPromise = null;
  notify();
  await clearDocumentsStore();
  await clearApiSession();
  try {
    await AsyncStorage.removeItem(LIBRARY_STORAGE_KEY);
  } catch (e) {
    console.warn('Could not clear learning library:', e);
  }
}

export function getLibraryMetrics(): ProgressMetrics {
  return computeProgressMetrics(
    memoryLibrary.recentTopics,
    memoryLibrary.savedLessons.length,
    memoryLibrary.quizAttempts
  );
}

export function useLibrary() {
  const [state, setState] = useState<{ library: LearningLibraryState; isHydrated: boolean }>({
    library: memoryLibrary,
    isHydrated: libraryHydrated,
  });

  useEffect(() => {
    const listener = (lib: LearningLibraryState, hydrated: boolean) => {
      setState({ library: lib, isHydrated: hydrated });
    };
    libraryListeners.add(listener);
    if (!libraryHydrated) {
      void loadStoredLibrary().then((lib) => {
        setState({ library: lib, isHydrated: true });
      });
    }
    return () => {
      libraryListeners.delete(listener);
    };
  }, []);

  const metrics = computeProgressMetrics(
    state.library.recentTopics,
    state.library.savedLessons.length,
    state.library.quizAttempts
  );

  return {
    ...state.library,
    metrics,
    isHydrated: state.isHydrated,
    isLessonSaved: (lessonId: string) =>
      state.library.savedLessons.some((item) => item.id === lessonId),
    saveLessonRecord,
    removeSavedLesson,
    toggleSaveLesson,
    recordLessonOpened,
    markLessonCompleted,
    recordQuizAttempt,
    findStoredLessonById,
    openStoredLesson,
    clearLibraryData,
  };
}
