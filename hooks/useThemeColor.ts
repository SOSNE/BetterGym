import { getThemeColors, type ResolvedThemeColors } from '@/constants/Colors';
import { useTheme } from '@/contexts/ThemeContext';

export function useThemeColor(
  props: { light?: string; dark?: string },
  colorName: keyof ResolvedThemeColors
): string {
  const { resolvedScheme, colors } = useTheme();
  const colorFromProps = props[resolvedScheme];

  if (colorFromProps) {
    return colorFromProps;
  }

  return colors[colorName] ?? getThemeColors(resolvedScheme, 'azure')[colorName];
}
