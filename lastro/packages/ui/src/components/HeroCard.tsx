import type { ReactNode } from 'react';
import { View } from 'react-native';
import { useTheme } from '../ThemeProvider';
import { radius } from '../tokens';
import { GlassSurface } from './GlassSurface';

/** Cartão de saldo. O chip desenhado no canto é o detalhe de marca do Cobalto. */
export function HeroCard({ children }: { children: ReactNode }) {
  const { palette } = useTheme();
  return (
    <GlassSurface
      solidColor={palette.hero}
      borderColor={palette.hero}
      borderRadius={radius.card}
      tintOpacity={0.88}
      style={{ padding: 16, gap: 8 }}
    >
      <View
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        style={{
          position: 'absolute', right: 16, top: 16, width: 38, height: 26, borderRadius: 6,
          borderWidth: 1, borderColor: 'rgba(255,255,255,0.34)', backgroundColor: 'rgba(255,255,255,0.16)',
        }}
      >
        <View style={{ position: 'absolute', left: 6, top: 7, width: 9, height: 7, borderRadius: 2, backgroundColor: 'rgba(255,255,255,0.55)' }} />
      </View>
      {children}
    </GlassSurface>
  );
}
