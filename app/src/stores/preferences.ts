import { useState, useEffect } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { z } from 'zod';
import {
  ValidClassLevel,
  ValidBoardId,
  ValidLanguage,
  VALID_CLASS_LEVELS,
  VALID_BOARD_IDS,
  VALID_LANGUAGES,
} from '@ai-vathi/shared';

export interface UserPreferences {
  classLevel: ValidClassLevel | null;
  boardId: ValidBoardId | null;
  language: ValidLanguage;
  isConfigured: boolean;
  theme: 'dark';
}

const STORAGE_KEY = 'ai_vathi_user_preferences_v2';

const StoredPreferencesSchema = z.object({
  classLevel: z
    .number()
    .int()
    .refine((v): v is ValidClassLevel => (VALID_CLASS_LEVELS as readonly number[]).includes(v))
    .nullable(),
  boardId: z.enum(VALID_BOARD_IDS).nullable(),
  language: z.enum(VALID_LANGUAGES),
  isConfigured: z.boolean(),
  theme: z.literal('dark').optional().default('dark'),
});

const defaultPreferences: UserPreferences = {
  classLevel: null,
  boardId: null,
  language: 'en',
  isConfigured: false,
  theme: 'dark',
};

let memoryPreferences: UserPreferences = { ...defaultPreferences };
let hasHydrated = false;
let hydrationPromise: Promise<UserPreferences> | null = null;
const listeners = new Set<(prefs: UserPreferences, hydrated: boolean) => void>();

function notify() {
  listeners.forEach((listener) => listener(memoryPreferences, hasHydrated));
}

function normalizeConfiguredFlag(prefs: UserPreferences): UserPreferences {
  const hasValidChoices = prefs.classLevel !== null && prefs.boardId !== null;
  return {
    ...prefs,
    isConfigured: hasValidChoices ? prefs.isConfigured : false,
    theme: 'dark',
  };
}

export async function loadStoredPreferences(): Promise<UserPreferences> {
  if (hasHydrated) {
    return memoryPreferences;
  }
  if (hydrationPromise) {
    return hydrationPromise;
  }

  hydrationPromise = (async () => {
    try {
      const raw = await AsyncStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsedJson: unknown = JSON.parse(raw);
        const validated = StoredPreferencesSchema.safeParse(parsedJson);
        if (validated.success) {
          memoryPreferences = normalizeConfiguredFlag(validated.data);
        } else {
          await AsyncStorage.removeItem(STORAGE_KEY);
          memoryPreferences = { ...defaultPreferences };
        }
      }
    } catch (e) {
      console.warn('Could not load preferences from AsyncStorage:', e);
      memoryPreferences = { ...defaultPreferences };
    } finally {
      hasHydrated = true;
      notify();
    }
    return memoryPreferences;
  })();

  return hydrationPromise;
}

async function persistPreferences(next: UserPreferences): Promise<UserPreferences> {
  memoryPreferences = normalizeConfiguredFlag(next);
  hasHydrated = true;
  notify();

  try {
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(memoryPreferences));
  } catch (e) {
    console.warn('Could not save preferences to AsyncStorage:', e);
  }
  return memoryPreferences;
}

export interface UpdatePreferenceOptions {
  markConfiguredIfReady?: boolean;
  preserveConfigured?: boolean;
}

export async function savePreferences(
  newPrefs: Partial<UserPreferences>,
  options: UpdatePreferenceOptions = { markConfiguredIfReady: false, preserveConfigured: true }
): Promise<UserPreferences> {
  const candidate: UserPreferences = {
    ...memoryPreferences,
    ...newPrefs,
    theme: 'dark',
  };

  if (options.markConfiguredIfReady && candidate.classLevel !== null && candidate.boardId !== null) {
    candidate.isConfigured = true;
  } else if (options.preserveConfigured === false && newPrefs.isConfigured === undefined) {
    candidate.isConfigured = false;
  }

  return persistPreferences(candidate);
}

export async function completeOnboardingPreferences(language: ValidLanguage): Promise<UserPreferences> {
  const candidate: UserPreferences = {
    ...memoryPreferences,
    language,
    isConfigured: memoryPreferences.classLevel !== null && memoryPreferences.boardId !== null,
    theme: 'dark',
  };
  return persistPreferences(candidate);
}

export async function clearStoredPreferences(): Promise<UserPreferences> {
  memoryPreferences = { ...defaultPreferences };
  hasHydrated = true;
  notify();
  try {
    await AsyncStorage.removeItem(STORAGE_KEY);
  } catch (e) {
    console.warn('Could not clear preferences:', e);
  }
  return memoryPreferences;
}

export function getPreferencesSnapshot(): UserPreferences {
  return memoryPreferences;
}

export function usePreferences() {
  const [state, setState] = useState<{ preferences: UserPreferences; isHydrated: boolean }>({
    preferences: memoryPreferences,
    isHydrated: hasHydrated,
  });

  useEffect(() => {
    const listener = (prefs: UserPreferences, hydrated: boolean) => {
      setState({ preferences: prefs, isHydrated: hydrated });
    };
    listeners.add(listener);
    if (!hasHydrated) {
      loadStoredPreferences().then((prefs) => {
        setState({ preferences: prefs, isHydrated: true });
      });
    }
    return () => {
      listeners.delete(listener);
    };
  }, []);

  return {
    preferences: state.preferences,
    isHydrated: state.isHydrated,
    updatePreferences: savePreferences,
    setOnboardingClassLevel: (classLevel: ValidClassLevel) =>
      savePreferences({ classLevel }, { markConfiguredIfReady: false, preserveConfigured: true }),
    setOnboardingBoardId: (boardId: ValidBoardId) =>
      savePreferences({ boardId }, { markConfiguredIfReady: false, preserveConfigured: true }),
    completeOnboarding: completeOnboardingPreferences,
    setClassLevel: (classLevel: ValidClassLevel) =>
      savePreferences({ classLevel }, { markConfiguredIfReady: true, preserveConfigured: true }),
    setBoardId: (boardId: ValidBoardId) =>
      savePreferences({ boardId }, { markConfiguredIfReady: true, preserveConfigured: true }),
    setLanguage: (language: ValidLanguage) =>
      savePreferences({ language }, { markConfiguredIfReady: true, preserveConfigured: true }),
    clearPreferences: clearStoredPreferences,
  };
}
