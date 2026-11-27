import type { ReactNode } from 'react';
import { ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { fonts, layout, useTheme } from '@lastro/ui';

/** Fundo, margem lateral e título de toda tela. `right` fica ao lado do título. */
export function Screen({ title, right, children }: { title: string; right?: ReactNode; children: ReactNode }) {
  const { palette } = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <View style={{ flex: 1, backgroundColor: palette.bg }}>
      <View
        style={{
          paddingTop: insets.top + 12, paddingHorizontal: layout.gutter, paddingBottom: 8,
          flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 56 + insets.top,
        }}
      >
        <Text accessibilityRole="header" style={{ color: palette.text, fontFamily: fonts.semibold, fontSize: 22 }}>{title}</Text>
        {right}
      </View>
      <ScrollView contentContainerStyle={{ paddingHorizontal: layout.gutter, paddingBottom: 24, gap: 14 }}>{children}</ScrollView>
    </View>
  );
}
