import { ACCENT_IDS } from '@/types/preferences';

import {
  AccentPresets,
  BaseColors,
  getColorSaturation,
  getContrastRatio,
  getThemeColors,
} from '../Colors';

describe('Muted theme palette and WCAG contrast', () => {
  it('ensures text meets WCAG AA contrast (>= 4.5:1) against all base surfaces', () => {
    (['light', 'dark'] as const).forEach((scheme) => {
      const palette = BaseColors[scheme];
      expect(getContrastRatio(palette.text, palette.background)).toBeGreaterThanOrEqual(4.5);
      expect(
        getContrastRatio(palette.text, palette.secondaryBackground)
      ).toBeGreaterThanOrEqual(4.5);
      expect(getContrastRatio(palette.text, palette.card)).toBeGreaterThanOrEqual(4.5);
      expect(getContrastRatio(palette.secondaryText, palette.background)).toBeGreaterThanOrEqual(
        4.5
      );
    });
  });

  it('keeps dark primary text at >= 7:1 against background and card', () => {
    const dark = BaseColors.dark;
    expect(getContrastRatio(dark.text, dark.background)).toBeGreaterThanOrEqual(7);
    expect(getContrastRatio(dark.text, dark.card)).toBeGreaterThanOrEqual(7);
  });

  it('ensures every accent preset meets contrast and muted presets stay low-saturation', () => {
    ACCENT_IDS.forEach((accentId) => {
      const preset = AccentPresets[accentId];
      expect(preset).toBeDefined();

      (['light', 'dark'] as const).forEach((scheme) => {
        const tokens = preset[scheme];
        const base = BaseColors[scheme];

        expect(getContrastRatio(tokens.primary, tokens.onPrimary)).toBeGreaterThanOrEqual(4.5);
        expect(getContrastRatio(tokens.primary, tokens.primaryMuted)).toBeGreaterThanOrEqual(4.5);
        expect(getContrastRatio(tokens.primary, base.background)).toBeGreaterThanOrEqual(3.0);
        expect(getContrastRatio(base.text, tokens.primaryMuted)).toBeGreaterThanOrEqual(4.5);
        if (accentId !== 'azure') {
          expect(getColorSaturation(tokens.primary)).toBeLessThanOrEqual(0.45);
        }
      });
    });
  });

  it('resolves complete theme color objects for every scheme and accent', () => {
    ACCENT_IDS.forEach((accentId) => {
      const light = getThemeColors('light', accentId);
      const dark = getThemeColors('dark', accentId);
      expect(light.tint).toBe(AccentPresets[accentId].light.primary);
      expect(dark.tint).toBe(AccentPresets[accentId].dark.primary);
      expect(Object.keys(light).sort()).toEqual(Object.keys(dark).sort());
    });
  });
});
