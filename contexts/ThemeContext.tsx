import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { useColorScheme as useSystemColorScheme } from 'react-native';

import { getThemeColors, type ResolvedThemeColors } from '@/constants/Colors';
import { loadPreferences, savePreferences } from '@/lib/storage/preferencesStorage';
import type { AccentId, ThemeMode } from '@/types/preferences';

export interface ThemeContextValue {
  themeMode: ThemeMode;
  resolvedScheme: 'light' | 'dark';
  accentId: AccentId;
  colors: ResolvedThemeColors;
  isLoaded: boolean;
  setThemeMode: (mode: ThemeMode) => Promise<void>;
  setAccentId: (accentId: AccentId) => Promise<void>;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

export interface AppThemeProviderProps {
  children: React.ReactNode;
  initialThemeMode?: ThemeMode;
  initialAccentId?: AccentId;
  skipInitialLoad?: boolean;
}

export function AppThemeProvider({
  children,
  initialThemeMode = 'system',
  initialAccentId = 'azure',
  skipInitialLoad = false,
}: AppThemeProviderProps) {
  const systemScheme = useSystemColorScheme();
  const [themeMode, setThemeModeState] = useState<ThemeMode>(initialThemeMode);
  const [accentId, setAccentIdState] = useState<AccentId>(initialAccentId);
  const [isLoaded, setIsLoaded] = useState<boolean>(skipInitialLoad);

  useEffect(() => {
    if (skipInitialLoad) {
      return;
    }

    let cancelled = false;
    loadPreferences()
      .then((prefs) => {
        if (cancelled) {
          return;
        }
        setThemeModeState(prefs.themeMode);
        setAccentIdState(prefs.accentId);
      })
      .finally(() => {
        if (!cancelled) {
          setIsLoaded(true);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [skipInitialLoad]);

  const setThemeMode = useCallback(async (mode: ThemeMode) => {
    setThemeModeState(mode);
    await savePreferences({ themeMode: mode });
  }, []);

  const setAccentId = useCallback(async (nextAccent: AccentId) => {
    setAccentIdState(nextAccent);
    await savePreferences({ accentId: nextAccent });
  }, []);

  const resolvedScheme: 'light' | 'dark' =
    themeMode === 'system' ? (systemScheme === 'dark' ? 'dark' : 'light') : themeMode;

  const colors = useMemo(
    () => getThemeColors(resolvedScheme, accentId),
    [resolvedScheme, accentId]
  );

  const value = useMemo<ThemeContextValue>(
    () => ({
      themeMode,
      resolvedScheme,
      accentId,
      colors,
      isLoaded,
      setThemeMode,
      setAccentId,
    }),
    [themeMode, resolvedScheme, accentId, colors, isLoaded, setThemeMode, setAccentId]
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme(): ThemeContextValue {
  const context = useContext(ThemeContext);
  const systemScheme = useSystemColorScheme() === 'dark' ? 'dark' : 'light';

  if (context) {
    return context;
  }

  return {
    themeMode: 'system',
    resolvedScheme: systemScheme,
    accentId: 'azure',
    colors: getThemeColors(systemScheme, 'azure'),
    isLoaded: true,
    setThemeMode: async () => {},
    setAccentId: async () => {},
  };
}
