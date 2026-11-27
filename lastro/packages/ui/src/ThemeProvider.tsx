import { createContext, useContext, useMemo, type ReactNode } from 'react';
import { useColorScheme } from 'react-native';
import { tokens, type Palette } from './tokens';

export type ThemeMode = 'system' | 'light' | 'dark';
export type Theme = { palette: Palette; mode: ThemeMode; scheme: 'light' | 'dark'; glass: boolean };

const ThemeContext = createContext<Theme>({ palette: tokens.light, mode: 'system', scheme: 'light', glass: false });

export function ThemeProvider({
  mode = 'system',
  glass = false,
  children,
}: {
  mode?: ThemeMode;
  glass?: boolean;
  children: ReactNode;
}) {
  const system = useColorScheme() === 'dark' ? 'dark' : 'light';
  const scheme = mode === 'system' ? system : mode;
  const value = useMemo<Theme>(() => ({ palette: tokens[scheme], mode, scheme, glass }), [scheme, mode, glass]);
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme(): Theme {
  return useContext(ThemeContext);
}
