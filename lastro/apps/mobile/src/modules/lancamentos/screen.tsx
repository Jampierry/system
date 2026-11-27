import { useState } from 'react';
import { useRouter } from 'expo-router';
import { Text, View } from 'react-native';
import { isNull } from 'drizzle-orm';
import { accounts, categories, todayLocal, type Tx } from '@lastro/core';
import { Card, ListRow, Money, fonts, useTheme } from '@lastro/ui';
import { Screen } from '../../components/Screen';
import { Chip } from '../../components/Chip';
import { MonthSwitcher } from '../../components/MonthSwitcher';
import { useQuery } from '../../data/DbProvider';
import { dayLabel } from '../../lib/format';
import { listByDay } from './service';

type Filter = 'all' | 'income' | 'expense';

export default function Lancamentos() {
  const { palette } = useTheme();
  const router = useRouter();
  const today = todayLocal(new Date());
  const [month, setMonth] = useState(today.slice(0, 7));
  const [filter, setFilter] = useState<Filter>('all');
  const data = useQuery(
    async (db) => ({
      groups: await listByDay(db, { month, ...(filter === 'all' ? {} : { kind: filter }) }),
      accs: db.select().from(accounts).where(isNull(accounts.deletedAt)).all(),
      cats: db.select().from(categories).where(isNull(categories.deletedAt)).all(),
    }),
    [month, filter],
  );

  const title = (t: Tx) => t.description ?? data?.cats.find((c) => c.id === t.categoryId)?.name ?? 'Lançamento';
  const sub = (t: Tx) =>
    [data?.cats.find((c) => c.id === t.categoryId)?.name, data?.accs.find((a) => a.id === t.accountId)?.name, t.status === 'pending' ? 'pendente' : null]
      .filter(Boolean)
      .join(' · ');

  return (
    <Screen title="Lançamentos" right={<MonthSwitcher month={month} onChange={setMonth} />}>
      <View style={{ flexDirection: 'row', gap: 8 }}>
        <Chip label="Todos" on={filter === 'all'} onPress={() => setFilter('all')} />
        <Chip label="Receitas" on={filter === 'income'} onPress={() => setFilter('income')} />
        <Chip label="Despesas" on={filter === 'expense'} onPress={() => setFilter('expense')} />
      </View>
      {data && data.groups.length === 0 ? (
        <Card>
          <Text style={{ color: palette.textSecondary, fontFamily: fonts.regular, fontSize: 14 }}>
            Nenhum lançamento neste mês. Toque no + para adicionar o primeiro.
          </Text>
        </Card>
      ) : (
        data?.groups.map((g) => (
          <Card key={g.date}>
            <Text style={{ color: palette.textSecondary, fontFamily: fonts.semibold, fontSize: 12 }}>{dayLabel(g.date, today)}</Text>
            {g.items.map((t) => (
              <ListRow
                key={t.id}
                title={title(t)}
                subtitle={sub(t)}
                onPress={() => router.push(`/lancamento/${t.id}` as never)}
                trailing={
                  <Money
                    value={t.kind === 'expense' ? -t.amount : t.amount}
                    signed
                    tone={t.kind === 'income' ? 'income' : t.kind === 'expense' ? 'expense' : 'neutral'}
                  />
                }
              />
            ))}
          </Card>
        ))
      )}
    </Screen>
  );
}
