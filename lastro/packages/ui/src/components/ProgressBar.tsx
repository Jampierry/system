import { View } from 'react-native';
import { useTheme } from '../ThemeProvider';
import { bar } from '../tokens';

export function ProgressBar({ pct, warn = false }: { pct: number; warn?: boolean }) {
  const { palette } = useTheme();
  const width = `${Math.max(0, Math.min(100, pct))}%` as const;
  return (
    <View
      accessibilityRole="progressbar"
      accessibilityValue={{ min: 0, max: 100, now: Math.round(Math.min(100, Math.max(0, pct))) }}
      style={{ height: bar.height, borderRadius: bar.height / 2, backgroundColor: palette.track, overflow: 'hidden' }}
    >
      <View style={{ width, height: '100%', borderRadius: bar.height / 2, backgroundColor: warn ? palette.expense : palette.accent }} />
    </View>
  );
}
