import { router } from 'expo-router';
import React from 'react';
import { I18nextProvider } from 'react-i18next';
import renderer, { act } from 'react-test-renderer';

import HomeScreen from '@/app/(tabs)/index';
import { AppThemeProvider } from '@/contexts/ThemeContext';
import i18n, { initI18n } from '@/lib/i18n';

jest.mock('expo-router', () => {
  const ReactActual = require('react');
  return {
    router: { push: jest.fn() },
    // Behaves like the real hook: the callback runs as an effect, not during
    // every render (HomeScreen's reload would otherwise loop on setState).
    useFocusEffect: (cb: () => () => void) => {
      ReactActual.useEffect(() => cb(), []);
    },
  };
});
jest.mock('expo-localization', () => ({ getLocales: jest.fn(() => [{ languageCode: 'pl' }]) }));
jest.mock('@expo/vector-icons/Ionicons', () => 'Ionicons');
jest.mock('react-native-safe-area-context', () => ({
  SafeAreaView: ({ children }: { children: React.ReactNode }) => children,
}));

describe('HomeScreen', () => {
  it('opens the history screen', async () => {
    await initI18n();
    let tree!: renderer.ReactTestRenderer;
    await act(async () => {
      tree = renderer.create(
        <I18nextProvider i18n={i18n}>
          <AppThemeProvider skipInitialLoad initialThemeMode="light">
            <HomeScreen />
          </AppThemeProvider>
        </I18nextProvider>
      );
      await Promise.resolve();
    });
    await act(async () => {
      tree.root.findAllByProps({ testID: 'open-history-button' })[0].props.onPress();
    });
    expect(router.push).toHaveBeenCalledWith('/history');
    await act(async () => tree.unmount());
  });
});
