import React from 'react';
import { Text } from 'react-native';
import renderer, { act } from 'react-test-renderer';

import { AccentPresets } from '@/constants/Colors';
import { loadPreferences, savePreferences } from '@/lib/storage/preferencesStorage';

import { AppThemeProvider, useTheme } from '../ThemeContext';

jest.mock('@/lib/storage/preferencesStorage', () => ({
  loadPreferences: jest.fn(async () => ({
    themeMode: 'light',
    accentId: 'sage',
    language: null,
    updatedAt: '2026-01-01T00:00:00.000Z',
  })),
  savePreferences: jest.fn(async (patch) => ({
    themeMode: patch.themeMode ?? 'light',
    accentId: patch.accentId ?? 'sage',
    language: patch.language ?? null,
    updatedAt: '2026-01-01T00:00:00.000Z',
  })),
}));

function ThemeProbe({ onReady }: { onReady: (ctx: ReturnType<typeof useTheme>) => void }) {
  const ctx = useTheme();
  onReady(ctx);
  return <Text>{`${ctx.resolvedScheme}:${ctx.accentId}:${ctx.colors.tint}`}</Text>;
}

describe('ThemeContext', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('loads persisted themeMode and accentId and updates colors on change', async () => {
    (loadPreferences as jest.Mock).mockResolvedValueOnce({
      themeMode: 'dark',
      accentId: 'slate',
      language: 'pl',
      updatedAt: '2026-01-01T00:00:00.000Z',
    });

    let latest!: ReturnType<typeof useTheme>;
    await act(async () => {
      renderer.create(
        <AppThemeProvider>
          <ThemeProbe onReady={(ctx) => (latest = ctx)} />
        </AppThemeProvider>
      );
    });

    expect(latest.isLoaded).toBe(true);
    expect(latest.resolvedScheme).toBe('dark');
    expect(latest.accentId).toBe('slate');
    expect(latest.colors.tint).toBe(AccentPresets.slate.dark.primary);

    await act(async () => {
      await latest.setThemeMode('light');
      await latest.setAccentId('clay');
    });

    expect(latest.resolvedScheme).toBe('light');
    expect(latest.accentId).toBe('clay');
    expect(latest.colors.tint).toBe(AccentPresets.clay.light.primary);
    expect(savePreferences).toHaveBeenCalledWith({ themeMode: 'light' });
    expect(savePreferences).toHaveBeenCalledWith({ accentId: 'clay' });
  });
});
