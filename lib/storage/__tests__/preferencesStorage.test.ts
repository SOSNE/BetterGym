import AsyncStorage from '@react-native-async-storage/async-storage';

import {
  PREFERENCES_STORAGE_KEY,
  getDefaultPreferences,
  loadPreferences,
  resetPreferences,
  savePreferences,
} from '../preferencesStorage';

jest.mock('@react-native-async-storage/async-storage', () => {
  let store: Record<string, string> = {};
  return {
    __esModule: true,
    default: {
      getItem: jest.fn(async (key: string) => (key in store ? store[key] : null)),
      setItem: jest.fn(async (key: string, value: string) => {
        store[key] = value;
      }),
      removeItem: jest.fn(async (key: string) => {
        delete store[key];
      }),
      clear: jest.fn(async () => {
        store = {};
      }),
    },
  };
});

describe('preferencesStorage', () => {
  beforeEach(async () => {
    jest.clearAllMocks();
    await (AsyncStorage as unknown as { clear: () => Promise<void> }).clear();
  });

  it('returns default preferences when storage is empty', async () => {
    const prefs = await loadPreferences();
    expect(prefs).toEqual(getDefaultPreferences());
  });

  it('saves and reloads preferences across calls', async () => {
    const saved = await savePreferences({
      themeMode: 'dark',
      accentId: 'slate',
      language: 'pl',
    });

    expect(saved.themeMode).toBe('dark');
    expect(saved.accentId).toBe('slate');
    expect(saved.language).toBe('pl');
    expect(typeof saved.updatedAt).toBe('string');

    const loaded = await loadPreferences();
    expect(loaded).toEqual(saved);
  });

  it('merges partial updates without overwriting existing fields', async () => {
    await savePreferences({ themeMode: 'light', accentId: 'clay', language: 'en' });
    const updated = await savePreferences({ accentId: 'moss' });

    expect(updated.themeMode).toBe('light');
    expect(updated.accentId).toBe('moss');
    expect(updated.language).toBe('en');
  });

  it('falls back safely when stored JSON is corrupted or invalid', async () => {
    await AsyncStorage.setItem(PREFERENCES_STORAGE_KEY, '{not-valid-json');
    expect(await loadPreferences()).toEqual(getDefaultPreferences());

    await AsyncStorage.setItem(
      PREFERENCES_STORAGE_KEY,
      JSON.stringify({ themeMode: 'neon', accentId: 'rainbow', language: 'de' })
    );
    expect(await loadPreferences()).toEqual(getDefaultPreferences());
  });

  it('returns defaults when AsyncStorage.getItem rejects', async () => {
    (AsyncStorage.getItem as jest.Mock).mockRejectedValueOnce(new Error('Disk read error'));
    const prefs = await loadPreferences();
    expect(prefs).toEqual(getDefaultPreferences());
  });

  it('resets persisted preferences', async () => {
    await savePreferences({ themeMode: 'dark', accentId: 'ochre', language: 'pl' });
    const reset = await resetPreferences();
    expect(reset).toEqual(getDefaultPreferences());
    expect(await loadPreferences()).toEqual(getDefaultPreferences());
  });
});
