import { useAppStore } from '@/store/useAppStore';
import { colors, darkColors, type ThemeColors } from './colors';

export function useThemeColors(): {
  colors: ThemeColors;
  isDark: boolean;
} {
  const isDark = useAppStore((s) => s.darkModeEnabled);
  return {
    colors: isDark ? darkColors : colors,
    isDark,
  };
}
