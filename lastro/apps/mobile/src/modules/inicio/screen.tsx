import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { Link, useRouter } from 'expo-router';
import { and, isNull } from 'drizzle-orm';
import {
  accountBalance, accounts, categories, categoryTotals, formatBRL, monthlySeries, todayLocal, transactions,
} from '@lastro/core';
import { Card, HeroCard, ListRow, Money, ProgressBar, fonts, useTheme } from '@lastro/ui';
import { Screen } from '../../components/Screen';
import { MonthSwitcher } from '../../components/MonthSwitcher';
import { useQuery } from '../../data/DbProvider';
import { listBudgetStatus } from '../orcamento/service';

export default function Inicio() {
  const { palette } = useTheme();
  const router = useRouter();
  const [month, setMonth] = useState(todayLocal(new Date()).slice(0, 7));
  const data = useQuery((db) => {
    const accs = db.select().from(accounts).where(isNull(accounts.deletedAt)).all();
    const txs = db.select().from(transactions).where(and(isNull(transactions.deletedAt))).all();
    const cats = db.select().from(categories).where(isNull(categories.deletedAt)).all();
    return { accs, txs, cats };
  }, []);
  const budget = useQuery((db) => listBudgetStatus(db, month), [month]);
  if (!data) return <Screen title="Início"><View /></Screen>;

  const balances = data.accs.map((a) => ({ a, value: accountBalance(a.initialBalance, data.txs, a.id) }));
  const total = balances.reduce((s, b) => s + b.value, 0);
  const point = monthlySeries(data.txs, month, 1)[0] ?? { income: 0, expense: 0 };
  const catName = (id: string | null) => data.cats.find((c) => c.id === id)?.name ?? 'Sem categoria';
  const top = categoryTotals(data.txs, month).slice(0, 3);
  const biggest = top[0]?.total ?? 1;

  return (
    <Screen title="Início" right={<MonthSwitcher month={month} onChange={setMonth} />}>
      <HeroCard>
        <Text style={{ color: palette.heroMuted, fontFamily: fonts.medium, fontSize: 13 }}>Saldo em contas</Text>
        <Text style={{ color: palette.heroOn, fontFamily: fonts.semibold, fontSize: 32, fontVariant: ['tabular-nums'] }}>
          <Money value={total} size={32} style={{ color: palette.heroOn }} />
        </Text>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 4 }}>
          <View>
            <Text style={{ color: palette.heroMuted, fontFamily: fonts.medium, fontSize: 12 }}>Receitas</Text>
            <Money value={point.income} size={17} style={{ color: palette.heroIncome }} />
          </View>
          <View style={{ alignItems: 'flex-end' }}>
            <Text style={{ color: palette.heroMuted, fontFamily: fonts.medium, fontSize: 12 }}>Despesas</Text>
            <Money value={point.expense} size={17} style={{ color: palette.heroExpense }} />
          </View>
        </View>
      </HeroCard>

      <Card>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
          <Text style={{ color: palette.text, fontFamily: fonts.semibold, fontSize: 15 }}>Contas</Text>
          <Link href="/contas" style={{ color: palette.accent, fontFamily: fonts.medium, fontSize: 13 }}>Ver todas</Link>
        </View>
        {balances.length === 0 ? (
          <Text style={{ color: palette.textSecondary, fontFamily: fonts.regular, fontSize: 13 }}>
            Nenhuma conta ainda. Cadastre a primeira em Mais, Contas.
          </Text>
        ) : (
          balances.map(({ a, value }) => (
            <ListRow key={a.id} title={a.name} subtitle={a.type} trailing={<Money value={value} />} />
          ))
        )}
      </Card>

      {budget && budget.totalLimit > 0 ? (
        <Pressable accessibilityRole="button" onPress={() => router.push('/orcamento')}>
          <Card>
            <Text style={{ color: palette.text, fontFamily: fonts.semibold, fontSize: 15 }}>Orçamento do mês</Text>
            <ProgressBar pct={(budget.totalSpent * 100) / budget.totalLimit} warn={budget.totalSpent * 100 >= budget.totalLimit * 90} />
            <Text style={{ color: palette.textSecondary, fontFamily: fonts.regular, fontSize: 13 }}>
              {formatBRL(budget.totalSpent)} de {formatBRL(budget.totalLimit)} · restam {formatBRL(Math.max(0, budget.totalLimit - budget.totalSpent))}
            </Text>
          </Card>
        </Pressable>
      ) : null}

      <Card>
        <Text style={{ color: palette.text, fontFamily: fonts.semibold, fontSize: 15 }}>Gastos por categoria</Text>
        {top.length === 0 ? (
          <Text style={{ color: palette.textSecondary, fontFamily: fonts.regular, fontSize: 13 }}>Sem despesas neste mês.</Text>
        ) : (
          top.map((t) => (
            <View key={t.categoryId ?? 'none'} style={{ gap: 4 }}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                <Text style={{ color: palette.text, fontFamily: fonts.medium, fontSize: 14 }}>{catName(t.categoryId)}</Text>
                <Money value={t.total} size={14} />
              </View>
              <ProgressBar pct={(t.total * 100) / biggest} />
            </View>
          ))
        )}
      </Card>
    </Screen>
  );
}
