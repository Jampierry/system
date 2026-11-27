import { Pressable, Text } from 'react-native';
import { useTheme } from '../ThemeProvider';
import { fonts, layout, radius } from '../tokens';

export function Button({
  label, onPress, variant = 'primary',
}: { label: string; onPress: () => void; variant?: 'primary' | 'secondary' }) {
  const { palette } = useTheme();
  const primary = variant === 'primary';
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={{
        minHeight: layout.minTouch + 8, borderRadius: radius.control, alignItems: 'center', justifyContent: 'center',
        backgroundColor: primary ? palette.accent : palette.surface, borderWidth: primary ? 0 : 1, borderColor: palette.line,
      }}
    >
      <Text style={{ color: primary ? palette.accentOn : palette.text, fontFamily: fonts.semibold, fontSize: 16 }}>{label}</Text>
    </Pressable>
  );
}
