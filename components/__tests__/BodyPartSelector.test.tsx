import React from 'react';
import { I18nextProvider } from 'react-i18next';
import renderer, { act } from 'react-test-renderer';

import { BodyPartSelector } from '@/components/BodyPartSelector';
import { AccentPresets } from '@/constants/Colors';
import { AppThemeProvider } from '@/contexts/ThemeContext';
import i18n, { initI18n } from '@/lib/i18n';

jest.mock('expo-localization', () => ({
  getLocales: jest.fn(() => [{ languageCode: 'pl' }]),
}));

describe('BodyPartSelector', () => {
  beforeEach(async () => {
    await initI18n();
    await act(async () => {
      await i18n.changeLanguage('pl');
    });
  });

  it('highlights selected muscle groups with active theme accent and invokes onToggle', async () => {
    const onToggle = jest.fn();
    let tree!: renderer.ReactTestRenderer;

    await act(async () => {
      tree = renderer.create(
        <I18nextProvider i18n={i18n}>
          <AppThemeProvider skipInitialLoad initialThemeMode="light" initialAccentId="sage">
            <BodyPartSelector selected={['chest', 'legs']} onToggle={onToggle} />
          </AppThemeProvider>
        </I18nextProvider>
      );
    });

    try {
      const chest = tree.root.findByProps({ testID: 'body-part-chest' });
      expect(chest.props.accessibilityState).toEqual({ selected: true });
      expect(JSON.stringify(chest.props.style)).toContain(AccentPresets.sage.light.primary);

      await act(async () => {
        tree.root.findByProps({ testID: 'body-part-back' }).props.onPress();
      });
      expect(onToggle).toHaveBeenCalledWith('back');
    } finally {
      await act(async () => {
        tree.unmount();
      });
    }
  });
});
