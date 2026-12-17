import AsyncStorage from '@react-native-async-storage/async-storage';

import {
  ACCENT_IDS,
  APP_LANGUAGES,
  THEME_MODES,
  type AccentId,
  type AppLanguage,
  type ThemeMode,
  type UserPreferences,
} from '@/types/preferences';

export const PREFERENCES_STORAGE_KEY = 'bettergym:preferences:v1';
export const SYNC_QUEUE_STORAGE_KEY = 'bettergym:sync_queue:v1';

export function getDefaultPreferences(): UserPreferences {
  return {
    themeMode: 'system',
    accentId: 'azure',
    language: null,
    displayName: '',
    updatedAt: new Date(0).toISOString(),
  };
}

function isThemeMode(value: unknown): value is ThemeMode {
  return typeof value === 'string' && (THEME_MODES as readonly string[]).includes(value);
}

function isAccentId(value: unknown): value is AccentId {
  return typeof value === 'string' && (ACCENT_IDS as readonly string[]).includes(value);
}

function isAppLanguage(value: unknown): value is AppLanguage {
  return typeof value === 'string' && (APP_LANGUAGES as readonly string[]).includes(value);
}

function sanitizePreferences(raw: unknown): UserPreferences {
  const defaults = getDefaultPreferences();
  if (!raw || typeof raw !== 'object') {
    return defaults;
  }

  const record = raw as Record<string, unknown>;
  return {
    themeMode: isThemeMode(record.themeMode) ? record.themeMode : defaults.themeMode,
    accentId: isAccentId(record.accentId) ? record.accentId : defaults.accentId,
    language: isAppLanguage(record.language) ? record.language : null,
    displayName:
      typeof record.displayName === 'string' && record.displayName.trim()
        ? record.displayName.trim()
        : defaults.displayName,
    updatedAt: typeof record.updatedAt === 'string' ? record.updatedAt : defaults.updatedAt,
  };
}

let pendingWrite: Promise<void> = Promise.resolve();

async function readPreferencesRaw(): Promise<UserPreferences> {
  try {
    const raw = await AsyncStorage.getItem(PREFERENCES_STORAGE_KEY);
    if (!raw) {
      return getDefaultPreferences();
    }
    return sanitizePreferences(JSON.parse(raw));
  } catch {
    return getDefaultPreferences();
  }
}

/**
 * Loads persisted user preferences from AsyncStorage, falling back safely to defaults
 * if the storage is empty, unreadable, or contains corrupted JSON.
 */
export async function loadPreferences(): Promise<UserPreferences> {
  await pendingWrite;
  return readPreferencesRaw();
}

/**
 * Merges and persists user preferences sequentially to AsyncStorage so rapid
 * consecutive updates never overwrite each other.
 */
export async function savePreferences(
  patch: Partial<Omit<UserPreferences, 'updatedAt'>>
): Promise<UserPreferences> {
  const runWrite = async (): Promise<UserPreferences> => {
    const current = await readPreferencesRaw();
    const next = sanitizePreferences({
      ...current,
      ...patch,
      updatedAt: new Date().toISOString(),
    });

    try {
      await AsyncStorage.setItem(PREFERENCES_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Keep in-memory state responsive even if device storage write fails temporarily.
    }

    return next;
  };

  const resultPromise = pendingWrite.then(runWrite, runWrite);
  pendingWrite = resultPromise.then(
    () => undefined,
    () => undefined
  );
  return resultPromise;
}

export async function resetPreferences(): Promise<UserPreferences> {
  const runReset = async (): Promise<UserPreferences> => {
    const defaults = getDefaultPreferences();
    try {
      await AsyncStorage.removeItem(PREFERENCES_STORAGE_KEY);
    } catch {
      // Ignore storage removal errors.
    }
    return defaults;
  };

  const resultPromise = pendingWrite.then(runReset, runReset);
  pendingWrite = resultPromise.then(
    () => undefined,
    () => undefined
  );
  return resultPromise;
}
