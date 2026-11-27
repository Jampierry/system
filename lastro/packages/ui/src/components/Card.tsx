import type { ReactNode } from 'react';
import type { ViewStyle } from 'react-native';
import { useTheme } from '../ThemeProvider';
import { radius } from '../tokens';
import { GlassSurface } from './GlassSurface';

export function Card({ children, style }: { children: ReactNode; style?: ViewStyle }) {
  const { palette } = useTheme();
  return (
    <GlassSurface
      solidColor={palette.surface}
      borderColor={palette.line}
      borderRadius={radius.card}
      style={{ padding: 16, gap: 12, ...style }}
    >
      {children}
    </GlassSurface>
  );
}
