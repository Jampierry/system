import { Pressable, Text } from 'react-native';
import { fonts, layout, useTheme } from '@lastro/ui';

export function Chip({ label, on, onPress }: { label: string; on?: boolean; onPress?: () => void }) {
  const { palette } = useTheme();
  return (
    <Pressable
      accessibilityRole="button" accessibilityState={{ selected: !!on }} onPress={onPress}
      style={{
        minHeight: layout.minTouch, paddingHorizontal: 16, borderRadius: 22, justifyContent: 'center',
        backgroundColor: on ? palette.accent : palette.surface, borderWidth: 1, borderColor: on ? palette.accent : palette.line,
      }}
    >
      <Text style={{ color: on ? palette.accentOn : palette.text, fontFamily: on ? fonts.semibold : fonts.medium, fontSize: 13 }}>{label}</Text>
    </Pressable>
  );
}
