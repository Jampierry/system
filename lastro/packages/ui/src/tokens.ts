/** Direção visual Cobalto. Cores, cantos e medidas da especificação. */
export type Palette = {
  bg: string; surface: string; line: string;
  text: string; textSecondary: string;
  accent: string; accentOn: string;
  hero: string; heroOn: string; heroMuted: string; heroIncome: string; heroExpense: string;
  income: string; expense: string; track: string;
  chart: [string, string, string, string];
};

export const tokens: { light: Palette; dark: Palette } = {
  light: {
    bg: '#F1F4FA', surface: '#FFFFFF', line: '#DCE3F0',
    text: '#121A2B', textSecondary: '#505C75',
    accent: '#1F4FD6', accentOn: '#FFFFFF',
    hero: '#1B3FA8', heroOn: '#FFFFFF', heroMuted: '#BCCBF5', heroIncome: '#8BE0C2', heroExpense: '#FFB4A3',
    income: '#0B6B57', expense: '#B3402A', track: '#E1E7F3',
    chart: ['#1F4FD6', '#6F8FEA', '#B7C8F5', '#A9B2C6'],
  },
  dark: {
    bg: '#0B101B', surface: '#131A2A', line: '#222B42',
    text: '#E6EBF7', textSecondary: '#97A2BC',
    accent: '#86A6FF', accentOn: '#0A1226',
    hero: '#1A2D6B', heroOn: '#FFFFFF', heroMuted: '#AFC0F0', heroIncome: '#8BE0C2', heroExpense: '#FFB4A3',
    income: '#6FD3B1', expense: '#F0917C', track: '#222B42',
    chart: ['#86A6FF', '#5C7FE0', '#3A55A8', '#4A5470'],
  },
};

export const radius = { card: 16, control: 12, pill: 999 } as const;
export const bar = { height: 8 } as const;
export const layout = { minTouch: 44, gutter: 20 } as const;

/** Nomes das variações da Manrope carregadas pelo app (expo-font). */
export const fonts = {
  regular: 'Manrope_400Regular',
  medium: 'Manrope_500Medium',
  semibold: 'Manrope_600SemiBold',
  bold: 'Manrope_700Bold',
} as const;

function luminance(hex: string): number {
  const n = parseInt(hex.replace('#', ''), 16);
  const ch = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * ch[0]! + 0.7152 * ch[1]! + 0.0722 * ch[2]!;
}

/** Razão de contraste WCAG entre duas cores #RRGGBB. */
export function contrast(fg: string, bg: string): number {
  const [a, b] = [luminance(fg), luminance(bg)].sort((x, y) => y - x) as [number, number];
  return (a + 0.05) / (b + 0.05);
}
