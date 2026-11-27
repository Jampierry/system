import type { ReactNode } from 'react';
import { View, type ViewStyle } from 'react-native';
import { useTheme } from '../ThemeProvider';
import { radius } from '../tokens';

export function Card({ children, style }: { children: ReactNode; style?: ViewStyle }) {
  const { palette } = useTheme();
  return (
    <View
      style={[
        { backgroundColor: palette.surface, borderColor: palette.line, borderWidth: 1, borderRadius: radius.card, padding: 16, gap: 12 },
        style,
      ]}
    >
      {children}
    </View>
  );
}
