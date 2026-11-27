import { useState } from 'react';
import { Text, View } from 'react-native';
import { isNull } from 'drizzle-orm';
import { categories, parseBRL, todayLocal, formatBRL } from '@lastro/core';
import { Button, Card, ProgressBar, fonts, useTheme } from '@lastro/ui';
import { Chip } from '../../components/Chip';
import { Field } from '../../components/Field';
import { MonthSwitcher } from '../../components/MonthSwitcher';
import { Screen } from '../../components/Screen';
import { useBump, useDb, useQuery } from '../../data/DbProvider';
import { listBudgetStatus, setBudget } from './service';

export default function Orcamento() {
  const { palette } = useTheme();
  const db = useDb();
  const bump = useBump();
  const [month, setMonth] = useState(todayLocal(new Date()).slice(0, 7));
  const [catId, setCatId] = useState<string>();
  const [limit, setLimit] = useState('');
  const [error, setError] = useState<string>();
  const data = useQuery(async (d) => ({
    status: await listBudgetStatus(d, month),
    cats: d.select().from(categories).where(isNull(categories.deletedAt)).all().filter((c) => c.kind !== 'income'),
  }), [month]);

  async function save() {
    setError(undefined);
    if (!catId) return setError('Escolha uma categoria.');
    try { await setBudget(db, catId, parseBRL(limit)); setLimit(''); bump(); } catch (e) { setError(e instanceof Error ? e.message : 'Valor inválido.'); }
  }

  const s = data?.status;
  const pct = s && s.totalLimit > 0 ? Math.floor((s.totalSpent * 100) / s.totalLimit) : 0;
  return (
    <Screen title="Orçamento" right={<MonthSwitcher month={month} onChange={setMonth} />}>
      <Card>
        <Text style={{ color: palette.textSecondary, fontFamily: fonts.medium, fontSize: 13 }}>Gasto no mês</Text>
        <Text style={{ color: palette.text, fontFamily: fonts.semibold, fontSize: 30, fontVariant: ['tabular-nums'] }}>{formatBRL(s?.totalSpent ?? 0)}</Text>
        <ProgressBar pct={pct} warn={pct >= 90} />
        <Text style={{ color: palette.textSecondary, fontFamily: fonts.regular, fontSize: 13 }}>
          {s && s.totalLimit > 0 ? `Limite do mês ${formatBRL(s.totalLimit)} · restam ${formatBRL(Math.max(0, s.totalLimit - s.totalSpent))}` : 'Defina limites por categoria abaixo.'}
        </Text>
      </Card>
      <Card>
        {s?.items.length ? s.items.map((i) => (
          <View key={i.categoryId} style={{ gap: 6 }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
              <Text style={{ color: palette.text, fontFamily: fonts.medium, fontSize: 14 }}>{i.name}</Text>
              <Text style={{ color: palette.text, fontFamily: fonts.semibold, fontSize: 13, fontVariant: ['tabular-nums'] }}>{formatBRL(i.spent)} / {formatBRL(i.limit)}</Text>
            </View>
            <ProgressBar pct={i.pct} warn={i.level !== 'ok'} />
            {i.level !== 'ok' ? <Text style={{ color: palette.expense, fontFamily: fonts.medium, fontSize: 12 }}>{i.level === 'over' ? 'Passou do limite' : 'Perto do limite'}</Text> : null}
          </View>
        )) : <Text style={{ color: palette.textSecondary, fontFamily: fonts.regular, fontSize: 14 }}>Nenhum limite definido.</Text>}
      </Card>
      <Card>
        <Text style={{ color: palette.text, fontFamily: fonts.semibold, fontSize: 15 }}>Definir limite</Text>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          {data?.cats.map((c) => <Chip key={c.id} label={c.name} on={catId === c.id} onPress={() => setCatId(c.id)} />)}
        </View>
        <Field label="Limite mensal" value={limit} onChangeText={setLimit} placeholder="1.000,00" keyboardType="decimal-pad" />
        {error ? <Text accessibilityRole="alert" style={{ color: palette.expense, fontFamily: fonts.medium }}>{error}</Text> : null}
        <Button label="Salvar limite" onPress={save} />
      </Card>
    </Screen>
  );
}
