import type { ReactNode } from 'react';
import { Pressable, Text, View } from 'react-native';
import { useTheme } from '../ThemeProvider';
import { fonts, layout } from '../tokens';

export function ListRow({
  title, subtitle, leading, trailing, onPress,
}: { title: string; subtitle?: string; leading?: ReactNode; trailing?: ReactNode; onPress?: () => void }) {
  const { palette } = useTheme();
  return (
    <Pressable
      accessibilityRole={onPress ? 'button' : undefined}
      onPress={onPress}
      style={{ minHeight: layout.minTouch, flexDirection: 'row', alignItems: 'center', gap: 12 }}
    >
      {leading}
      <View style={{ flex: 1 }}>
        <Text style={{ color: palette.text, fontFamily: fonts.medium, fontSize: 15 }}>{title}</Text>
        {subtitle ? <Text style={{ color: palette.textSecondary, fontFamily: fonts.regular, fontSize: 12 }}>{subtitle}</Text> : null}
      </View>
      {trailing}
    </Pressable>
  );
}
