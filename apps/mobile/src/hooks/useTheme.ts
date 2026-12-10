import { useColorScheme } from 'react-native';
import { colors, darkColors } from '@/theme/colors';
import { useSettingsStore } from '@/store/settings.store';

export function useTheme() {
  const systemScheme = useColorScheme();
  const themeMode = useSettingsStore((s) => s.themeMode);

  const isDark =
    themeMode === 'dark' ||
    (themeMode === 'system' && systemScheme === 'dark');

  return { colors: isDark ? darkColors : colors, isDark };
}
