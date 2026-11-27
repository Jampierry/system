import { Pressable, Text, View } from 'react-native';
import { Icon, fonts, layout, useTheme } from '@lastro/ui';
import { monthLabel, shiftMonth } from '../lib/format';

export function MonthSwitcher({ month, onChange }: { month: string; onChange: (m: string) => void }) {
  const { palette } = useTheme();
  const btn = (delta: number, name: 'chevron-left' | 'chevron-right', label: string) => (
    <Pressable
      accessibilityRole="button" accessibilityLabel={label} onPress={() => onChange(shiftMonth(month, delta))}
      style={{
        width: layout.minTouch, height: layout.minTouch, borderRadius: 12, alignItems: 'center', justifyContent: 'center',
        backgroundColor: palette.surface, borderWidth: 1, borderColor: palette.line,
      }}
    >
      <Icon name={name} color={palette.text} />
    </Pressable>
  );
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
      {btn(-1, 'chevron-left', 'Mês anterior')}
      <Text style={{ color: palette.text, fontFamily: fonts.semibold, fontSize: 16, minWidth: 84, textAlign: 'center' }}>{monthLabel(month)}</Text>
      {btn(1, 'chevron-right', 'Próximo mês')}
    </View>
  );
}
