import { Pressable, Text, View } from 'react-native';
import { useTheme } from '../ThemeProvider';
import { fonts, layout, radius } from '../tokens';
import { Icon, type IconName } from './Icon';
import { GlassSurface, useGlassMode } from './GlassSurface';

export type TabItem = { key: string; label: string; icon: IconName };

/** Barra de abas com o botão + no centro. `items` tem 4 abas: duas antes e duas depois do +. */
export function TabBar({
  items, activeKey, onSelect, onAdd, bottomInset = 0,
}: { items: TabItem[]; activeKey: string; onSelect: (key: string) => void; onAdd: () => void; bottomInset?: number }) {
  const { palette } = useTheme();
  const floating = useGlassMode() !== 'off';
  const tab = (t: TabItem) => {
    const on = t.key === activeKey;
    const color = on ? palette.accent : palette.textSecondary;
    return (
      <Pressable
        key={t.key} accessibilityRole="tab" accessibilityState={{ selected: on }} onPress={() => onSelect(t.key)}
        style={{ minWidth: 64, minHeight: layout.minTouch, alignItems: 'center', justifyContent: 'center', gap: 2 }}
      >
        <Icon name={t.icon} size={22} color={color} />
        <Text style={{ color, fontFamily: on ? fonts.semibold : fonts.medium, fontSize: 11 }}>{t.label}</Text>
      </Pressable>
    );
  };
  const row = (
    <View
      style={{
        flexDirection: 'row', alignItems: 'center', justifyContent: 'space-around', paddingTop: 8,
        paddingBottom: floating ? 8 : 8 + bottomInset,
      }}
    >
      {items.slice(0, 2).map(tab)}
      <Pressable
        accessibilityRole="button" accessibilityLabel="Novo lançamento" onPress={onAdd}
        style={{ width: 52, height: 52, borderRadius: radius.card, backgroundColor: palette.accent, alignItems: 'center', justifyContent: 'center', marginTop: -6 }}
      >
        <Icon name="plus" size={24} color={palette.accentOn} />
      </Pressable>
      {items.slice(2).map(tab)}
    </View>
  );
  if (floating) {
    return (
      <View style={{ paddingHorizontal: 12, paddingBottom: 12 + bottomInset }}>
        <GlassSurface solidColor={palette.surface} borderColor={palette.line} borderRadius={30}>
          {row}
        </GlassSurface>
      </View>
    );
  }
  return (
    <View style={{ backgroundColor: palette.surface, borderTopWidth: 1, borderTopColor: palette.line }}>{row}</View>
  );
}
