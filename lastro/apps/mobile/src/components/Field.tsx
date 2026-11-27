import { Text, TextInput, View, type KeyboardTypeOptions } from 'react-native';
import { fonts, layout, radius, useTheme } from '@lastro/ui';

export function Field({
  label, value, onChangeText, placeholder, keyboardType,
}: { label: string; value: string; onChangeText: (t: string) => void; placeholder?: string; keyboardType?: KeyboardTypeOptions }) {
  const { palette } = useTheme();
  return (
    <View style={{ gap: 6 }}>
      <Text style={{ color: palette.textSecondary, fontFamily: fonts.medium, fontSize: 13 }}>{label}</Text>
      <TextInput
        accessibilityLabel={label} value={value} onChangeText={onChangeText} placeholder={placeholder}
        keyboardType={keyboardType} placeholderTextColor={palette.textSecondary}
        style={{
          minHeight: layout.minTouch, borderRadius: radius.control, borderWidth: 1, borderColor: palette.line,
          paddingHorizontal: 12, color: palette.text, fontFamily: fonts.regular, fontSize: 15,
        }}
      />
    </View>
  );
}
