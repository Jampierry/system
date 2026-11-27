import type { ReactNode } from 'react';
import { Platform, View, type ViewStyle } from 'react-native';
import { BlurView } from 'expo-blur';
import { GlassView } from 'expo-glass-effect';
import { glassMode, parseOsVersion, type GlassMode } from '../glass';
import { useTheme } from '../ThemeProvider';

export function useGlassMode(): GlassMode {
  const { glass } = useTheme();
  const os = Platform.OS === 'ios' ? 'ios' : 'android';
  return glassMode(os, parseOsVersion(Platform.Version), glass);
}

type Props = {
  children: ReactNode;
  /** Cor do fundo quando o vidro está desligado. Com vidro, vira a base translúcida. */
  solidColor: string;
  borderColor: string;
  borderRadius: number;
  /** Quanto da cor entra sobre o desfoque (0 a 1). Cartões com texto claro pedem mais. */
  tintOpacity?: number;
  style?: ViewStyle;
};

/** Superfície que vira Liquid Glass quando o interruptor está ligado, e é sólida quando não. */
export function GlassSurface({ children, solidColor, borderColor, borderRadius, tintOpacity = 0.55, style }: Props) {
  const mode = useGlassMode();
  const { scheme } = useTheme();
  const base: ViewStyle = { borderRadius, overflow: 'hidden', ...style };

  if (mode === 'native') {
    return (
      <GlassView glassEffectStyle="regular" tintColor={solidColor} style={base}>
        {children}
      </GlassView>
    );
  }
  if (mode === 'blur') {
    return (
      <View style={[base, { borderWidth: 1, borderColor: scheme === 'dark' ? 'rgba(255,255,255,0.18)' : 'rgba(255,255,255,0.8)' }]}>
        <BlurView intensity={40} tint={scheme} style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }} />
        <View style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: solidColor, opacity: tintOpacity }} />
        {children}
      </View>
    );
  }
  return <View style={[base, { backgroundColor: solidColor, borderWidth: 1, borderColor }]}>{children}</View>;
}
