import {
  DarkTheme,
  DefaultTheme,
  ThemeProvider as NavigationThemeProvider,
  type Theme,
} from '@react-navigation/native';
import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import React, { useEffect, useMemo, useState } from 'react';
import 'react-native-reanimated';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { ActiveWorkoutProvider } from '@/contexts/ActiveWorkoutContext';
import { AppThemeProvider, useTheme } from '@/contexts/ThemeContext';
import { initI18n } from '@/lib/i18n';
import { syncWorkoutsOnLaunch } from '@/lib/sync/workoutSync';

SplashScreen.preventAutoHideAsync().catch(() => {
  // Ignore if splash screen was already hidden or unsupported in test runner.
});

function RootNavigator() {
  const { resolvedScheme, colors, isLoaded: themeLoaded } = useTheme();
  const [i18nReady, setI18nReady] = useState(false);
  const [fontsLoaded] = useFonts({
    SpaceMono: require('../assets/fonts/SpaceMono-Regular.ttf'),
  });

  useEffect(() => {
    let active = true;
    initI18n()
      .catch(() => {
        // Fallback language ('en') remains available if initialization fails.
      })
      .finally(() => {
        if (active) {
          setI18nReady(true);
          void syncWorkoutsOnLaunch(); // push offline saves, pull remote; never blocks UI
        }
      });

    return () => {
      active = false;
    };
  }, []);

  const appReady = fontsLoaded && themeLoaded && i18nReady;

  useEffect(() => {
    if (appReady) {
      SplashScreen.hideAsync().catch(() => {});
    }
  }, [appReady]);

  const navigationTheme = useMemo<Theme>(() => {
    const base = resolvedScheme === 'dark' ? DarkTheme : DefaultTheme;
    return {
      ...base,
      colors: {
        ...base.colors,
        primary: colors.accent,
        background: colors.background,
        card: colors.card,
        text: colors.text,
        border: colors.border,
        notification: colors.accent,
      },
    };
  }, [resolvedScheme, colors]);

  if (!appReady) {
    return null;
  }

  return (
    <NavigationThemeProvider value={navigationTheme}>
      <StatusBar style={resolvedScheme === 'dark' ? 'light' : 'dark'} />
      <Stack>
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        {/* Back-only native header: these screens render their own titles. */}
        {(['library', 'settings', 'history'] as const).map((name) => (
          <Stack.Screen
            key={name}
            name={name}
            options={{
              title: '',
              headerShadowVisible: false,
              headerTintColor: colors.accent,
              headerStyle: { backgroundColor: colors.background },
              animation: 'slide_from_right',
            }}
          />
        ))}
        <Stack.Screen name="+not-found" />
      </Stack>
    </NavigationThemeProvider>
  );
}

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <AppThemeProvider>
        <ActiveWorkoutProvider>
          <RootNavigator />
        </ActiveWorkoutProvider>
      </AppThemeProvider>
    </SafeAreaProvider>
  );
}
