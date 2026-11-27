import { Text, type TextStyle } from 'react-native';
import { formatBRL, type Cents } from '@lastro/core';
import { useTheme } from '../ThemeProvider';
import { fonts } from '../tokens';

/** Valor em reais com algarismos tabulares. `tone` escolhe a cor semântica. */
export function Money({
  value, tone = 'neutral', size = 15, signed = false, style,
}: {
  value: Cents; tone?: 'neutral' | 'income' | 'expense'; size?: number; signed?: boolean; style?: TextStyle;
}) {
  const { palette } = useTheme();
  const color = tone === 'income' ? palette.income : tone === 'expense' ? palette.expense : palette.text;
  const text = signed ? `${value < 0 ? '−' : '+'} ${formatBRL(Math.abs(value))}` : formatBRL(value);
  return (
    <Text style={[{ color, fontSize: size, fontFamily: fonts.semibold, fontVariant: ['tabular-nums'] }, style]}>{text}</Text>
  );
}
