import type { AccentId } from '@/types/preferences';

export interface BasePalette {
  text: string;
  secondaryText: string;
  background: string;
  secondaryBackground: string;
  card: string;
  border: string;
  icon: string;
  tabIconDefault: string;
  success: string;
  warning: string;
  danger: string;
}

export interface AccentTokens {
  primary: string;
  primaryMuted: string;
  onPrimary: string;
}

export interface AccentPreset {
  id: AccentId;
  light: AccentTokens;
  dark: AccentTokens;
}

export interface ResolvedThemeColors extends BasePalette {
  tint: string;
  tabIconSelected: string;
  accent: string;
  accentMuted: string;
  onAccent: string;
  altGreenColor: string;
}

export const BaseColors: Record<'light' | 'dark', BasePalette> = {
  light: {
    text: '#1B1D1E',
    secondaryText: '#555B60',
    background: '#F4F4F1',
    secondaryBackground: '#E7E7E2',
    card: '#FFFFFF',
    border: '#D2D3CC',
    icon: '#5B6267',
    tabIconDefault: '#666D73',
    success: '#3A6659',
    warning: '#6E5834',
    danger: '#844848',
  },
  dark: {
    text: '#F2F4F7',
    secondaryText: '#98A2B3',
    background: '#0B0E13',
    secondaryBackground: '#1A2029',
    card: '#141922',
    border: '#2E3746',
    icon: '#98A2B3',
    tabIconDefault: '#7C8696',
    success: '#78A697',
    warning: '#B39B6D',
    danger: '#C28282',
  },
};

export const AccentPresets: Record<AccentId, AccentPreset> = {
  azure: {
    id: 'azure',
    light: {
      primary: '#1D5FD0',
      primaryMuted: '#E3ECFB',
      onPrimary: '#FFFFFF',
    },
    dark: {
      primary: '#4A8EF7',
      primaryMuted: '#16273F',
      onPrimary: '#06101F',
    },
  },
  sage: {
    id: 'sage',
    light: {
      primary: '#3A6659',
      primaryMuted: '#DFE8E4',
      onPrimary: '#FFFFFF',
    },
    dark: {
      primary: '#78A697',
      primaryMuted: '#24332E',
      onPrimary: '#141617',
    },
  },
  slate: {
    id: 'slate',
    light: {
      primary: '#435A6E',
      primaryMuted: '#DFE5EB',
      onPrimary: '#FFFFFF',
    },
    dark: {
      primary: '#849CB3',
      primaryMuted: '#252F38',
      onPrimary: '#141617',
    },
  },
  clay: {
    id: 'clay',
    light: {
      primary: '#7A4F40',
      primaryMuted: '#ECE2DE',
      onPrimary: '#FFFFFF',
    },
    dark: {
      primary: '#B88B7A',
      primaryMuted: '#362823',
      onPrimary: '#141617',
    },
  },
  ochre: {
    id: 'ochre',
    light: {
      primary: '#6E5834',
      primaryMuted: '#EBE5DA',
      onPrimary: '#FFFFFF',
    },
    dark: {
      primary: '#B39B6D',
      primaryMuted: '#342D21',
      onPrimary: '#141617',
    },
  },
  moss: {
    id: 'moss',
    light: {
      primary: '#4C6142',
      primaryMuted: '#E2E8DF',
      onPrimary: '#FFFFFF',
    },
    dark: {
      primary: '#8BA37D',
      primaryMuted: '#283224',
      onPrimary: '#141617',
    },
  },
};

export function getThemeColors(
  scheme: 'light' | 'dark',
  accentId: AccentId = 'azure'
): ResolvedThemeColors {
  const base = BaseColors[scheme];
  const preset = AccentPresets[accentId] ?? AccentPresets.azure;
  const accent = preset[scheme];

  return {
    ...base,
    tint: accent.primary,
    tabIconSelected: accent.primary,
    accent: accent.primary,
    accentMuted: accent.primaryMuted,
    onAccent: accent.onPrimary,
    altGreenColor: AccentPresets.sage[scheme].primary,
  };
}

export const Colors: Record<'light' | 'dark', ResolvedThemeColors> = {
  light: getThemeColors('light', 'azure'),
  dark: getThemeColors('dark', 'azure'),
};

function parseHexColor(hex: string): [number, number, number] {
  const normalized = hex.replace('#', '');
  if (normalized.length !== 6) {
    throw new Error(`Expected 6-digit hex color, received "${hex}"`);
  }
  const r = parseInt(normalized.slice(0, 2), 16);
  const g = parseInt(normalized.slice(2, 4), 16);
  const b = parseInt(normalized.slice(4, 6), 16);
  return [r, g, b];
}

function relativeLuminance(hex: string): number {
  const [r, g, b] = parseHexColor(hex).map((channel) => {
    const srgb = channel / 255;
    return srgb <= 0.03928 ? srgb / 12.92 : Math.pow((srgb + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/**
 * Computes WCAG 2.1 contrast ratio between two hex colors (1 to 21).
 */
export function getContrastRatio(hexA: string, hexB: string): number {
  const lumA = relativeLuminance(hexA);
  const lumB = relativeLuminance(hexB);
  const lighter = Math.max(lumA, lumB);
  const darker = Math.min(lumA, lumB);
  return (lighter + 0.05) / (darker + 0.05);
}

/**
 * Returns HSL saturation (0 to 1) so tests can enforce a muted, low-saturation palette.
 */
export function getColorSaturation(hex: string): number {
  const [r, g, b] = parseHexColor(hex).map((c) => c / 255);
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  if (max === min) {
    return 0;
  }
  const l = (max + min) / 2;
  const d = max - min;
  return l > 0.5 ? d / (2 - max - min) : d / (max + min);
}
