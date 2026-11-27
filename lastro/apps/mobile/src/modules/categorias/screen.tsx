import { useState } from 'react';
import { Text, View } from 'react-native';
import { Button, Card, Icon, ListRow, fonts, useTheme } from '@lastro/ui';
import { ICON_NAMES, categoryColors, type IconName } from '@lastro/ui/catalog';
import { Chip } from '../../components/Chip';
import { Field } from '../../components/Field';
import { Screen } from '../../components/Screen';
import { useBump, useDb, useQuery } from '../../data/DbProvider';
import { createCategory, listCategories } from './service';

export default function Categorias() {
  const { palette } = useTheme();
  const db = useDb();
  const bump = useBump();
  const list = useQuery((d) => listCategories(d)) ?? [];
  const [name, setName] = useState('');
  const [icon, setIcon] = useState<IconName>('tag');
  const [color, setColor] = useState<string>(categoryColors[0]);
  const [error, setError] = useState<string>();

  async function save() {
    setError(undefined);
    try { await createCategory(db, { name, icon, color, kind: 'expense' }); setName(''); bump(); } catch (e) { setError(e instanceof Error ? e.message : 'Não foi possível salvar.'); }
  }
  return (
    <Screen title="Categorias">
      <Card>
        {list.map((c) => (
          <ListRow key={c.id} title={c.name} subtitle={c.kind === 'income' ? 'Receita' : c.kind === 'expense' ? 'Despesa' : 'Receita e despesa'}
            leading={<View style={{ width: 36, height: 36, borderRadius: 10, alignItems: 'center', justifyContent: 'center', backgroundColor: palette.track }}><Icon name={c.icon as IconName} color={c.color} /></View>} />
        ))}
      </Card>
      <Card>
        <Text style={{ color: palette.text, fontFamily: fonts.semibold, fontSize: 15 }}>Nova categoria</Text>
        <Field label="Nome" value={name} onChangeText={setName} placeholder="Pets" />
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          {ICON_NAMES.filter((i) => !['plus', 'close', 'chevron-left', 'chevron-right', 'search', 'eye'].includes(i)).map((i) => (
            <Chip key={i} label={i} on={icon === i} onPress={() => setIcon(i)} />
          ))}
        </View>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
          {categoryColors.map((c) => (
            <View key={c} accessibilityRole="button" accessibilityLabel={`Cor ${c}`} accessibilityState={{ selected: color === c }} onTouchEnd={() => setColor(c)}
              style={{ width: 44, height: 44, borderRadius: 12, backgroundColor: c, borderWidth: color === c ? 3 : 1, borderColor: color === c ? palette.text : palette.line }} />
          ))}
        </View>
        {error ? <Text accessibilityRole="alert" style={{ color: palette.expense, fontFamily: fonts.medium }}>{error}</Text> : null}
        <Button label="Salvar categoria" onPress={save} />
      </Card>
    </Screen>
  );
}
