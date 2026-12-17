import React from 'react';
import { I18nextProvider } from 'react-i18next';
import renderer, { act } from 'react-test-renderer';

import { RestTimerBar } from '@/components/RestTimerBar';
import { AppThemeProvider } from '@/contexts/ThemeContext';
import i18n, { initI18n } from '@/lib/i18n';

jest.mock('expo-localization', () => ({
  getLocales: jest.fn(() => [{ languageCode: 'pl' }]),
}));

describe('RestTimerBar', () => {
  it('shows the remaining time and wires adjust / skip actions', async () => {
    await initI18n();
    const onAdjust = jest.fn();
    const onSkip = jest.fn();
    let tree!: renderer.ReactTestRenderer;
    await act(async () => {
      tree = renderer.create(
        <I18nextProvider i18n={i18n}>
          <AppThemeProvider skipInitialLoad initialThemeMode="light" initialAccentId="sage">
            <RestTimerBar endsAt={Date.now() + 90_000} onAdjust={onAdjust} onSkip={onSkip} onFinish={jest.fn()} />
          </AppThemeProvider>
        </I18nextProvider>
      );
    });
    try {
      const root = tree.root;
      expect(JSON.stringify(tree.toJSON())).toMatch(/"1:(29|30)"/);
      await act(async () => {
        root.findByProps({ testID: 'rest-timer-plus' }).props.onPress();
        root.findByProps({ testID: 'rest-timer-skip' }).props.onPress();
      });
      expect(onAdjust).toHaveBeenCalledWith(15);
      expect(onSkip).toHaveBeenCalled();
    } finally {
      await act(async () => {
        tree.unmount();
      });
    }
  });
});
