import * as Localization from 'expo-localization';

import en from '@/locales/en.json';
import pl from '@/locales/pl.json';
import { loadPreferences, savePreferences } from '@/lib/storage/preferencesStorage';

import i18n, { changeAppLanguage, detectDeviceLanguage, initI18n } from '../i18n';

jest.mock('expo-localization', () => ({
  getLocales: jest.fn(() => [{ languageCode: 'en' }]),
}));

jest.mock('@/lib/storage/preferencesStorage', () => ({
  loadPreferences: jest.fn(async () => ({
    themeMode: 'system',
    accentId: 'sage',
    language: null,
    updatedAt: '2026-01-01T00:00:00.000Z',
  })),
  savePreferences: jest.fn(async (patch) => ({
    themeMode: 'system',
    accentId: 'sage',
    language: patch.language ?? 'en',
    updatedAt: '2026-01-01T00:00:00.000Z',
  })),
}));

function flattenKeys(obj: Record<string, unknown>, prefix = ''): string[] {
  return Object.entries(obj).flatMap(([key, value]) => {
    const fullKey = prefix ? `${prefix}.${key}` : key;
    if (value && typeof value === 'object' && !Array.isArray(value)) {
      return flattenKeys(value as Record<string, unknown>, fullKey);
    }
    return [fullKey];
  });
}

describe('i18n localization', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('keeps identical translation keys between pl and en dictionaries', () => {
    const plKeys = flattenKeys(pl).sort();
    const enKeys = flattenKeys(en).sort();
    expect(plKeys).toEqual(enKeys);
  });

  it('detects Polish device locale and falls back to English for other locales', () => {
    (Localization.getLocales as jest.Mock).mockReturnValueOnce([{ languageCode: 'pl' }]);
    expect(detectDeviceLanguage()).toBe('pl');

    (Localization.getLocales as jest.Mock).mockReturnValueOnce([{ languageCode: 'de' }]);
    expect(detectDeviceLanguage()).toBe('en');
  });

  it('initializes from persisted preference over device locale and switches language', async () => {
    (Localization.getLocales as jest.Mock).mockReturnValue([{ languageCode: 'pl' }]);
    (loadPreferences as jest.Mock).mockResolvedValueOnce({
      themeMode: 'system',
      accentId: 'sage',
      language: 'en',
      updatedAt: '2026-01-01T00:00:00.000Z',
    });

    const resolved = await initI18n();
    expect(resolved).toBe('en');
    expect(i18n.t('tabs.settings')).toBe('Settings');

    await changeAppLanguage('pl');
    expect(i18n.language).toBe('pl');
    expect(i18n.t('tabs.settings')).toBe('Ustawienia');
    expect(savePreferences).toHaveBeenCalledWith({ language: 'pl' });
  });
});
