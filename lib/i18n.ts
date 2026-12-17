import * as Localization from 'expo-localization';
import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';

import { loadPreferences, savePreferences } from '@/lib/storage/preferencesStorage';
import en from '@/locales/en.json';
import pl from '@/locales/pl.json';
import type { AppLanguage } from '@/types/preferences';

export const resources = {
  pl: { translation: pl },
  en: { translation: en },
} as const;

export function detectDeviceLanguage(): AppLanguage {
  try {
    const locales = Localization.getLocales();
    const primaryCode = locales[0]?.languageCode?.toLowerCase();
    if (primaryCode === 'pl') {
      return 'pl';
    }
    return 'en';
  } catch {
    return 'en';
  }
}

export async function initI18n(): Promise<AppLanguage> {
  const prefs = await loadPreferences();
  const initialLanguage: AppLanguage = prefs.language ?? detectDeviceLanguage();

  if (!i18n.isInitialized) {
    await i18n.use(initReactI18next).init({
      resources,
      lng: initialLanguage,
      fallbackLng: 'en',
      interpolation: {
        escapeValue: false,
      },
    });
  } else if (i18n.language !== initialLanguage) {
    await i18n.changeLanguage(initialLanguage);
  }

  return initialLanguage;
}

export async function changeAppLanguage(language: AppLanguage): Promise<void> {
  await i18n.changeLanguage(language);
  await savePreferences({ language });
}

export default i18n;
