export type ThemeMode = 'system' | 'light' | 'dark';

export type AccentId = 'azure' | 'sage' | 'slate' | 'clay' | 'ochre' | 'moss';

export type AppLanguage = 'pl' | 'en';

export interface UserPreferences {
  themeMode: ThemeMode;
  accentId: AccentId;
  language: AppLanguage | null;
  displayName: string;
  updatedAt: string;
}

export const THEME_MODES: readonly ThemeMode[] = ['system', 'light', 'dark'];
export const ACCENT_IDS: readonly AccentId[] = ['azure', 'sage', 'slate', 'clay', 'ochre', 'moss'];
export const APP_LANGUAGES: readonly AppLanguage[] = ['pl', 'en'];
