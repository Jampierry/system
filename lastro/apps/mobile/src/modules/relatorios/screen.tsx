import { useState } from 'react';
import { Text, View } from 'react-native';
import Svg, { Circle, G } from 'react-native-svg';
import { isNull } from 'drizzle-orm';
import { categories, categoryTotals, formatBRL, monthlySeries, todayLocal, transactions } from '@lastro/core';
import { Card, fonts, useTheme } from '@lastro/ui';
import { MonthSwitcher } from '../../components/MonthSwitcher';
import { Screen } from '../../components/Screen';
import { useQuery } from '../../data/DbProvider';
import { monthLabel } from '../../lib/format';

export default function Relatorios() {
  const { palette } = useTheme();
  const [month, setMonth] = useState(todayLocal(new Date()).slice(0, 7));
  const data = useQuery((d) => ({
    txs: d.select().from(transactions).where(isNull(transactions.deletedAt)).all(),
    cats: d.select().from(categories).where(isNull(categories.deletedAt)).all(),
  }));
  const txs = data?.txs ?? [];
  const totals = categoryTotals(txs, month);
  const sum = totals.reduce((s, t) => s + t.total, 0);
  const series = monthlySeries(txs, month, 6);
  const peak = Math.max(1, ...series.flatMap((p) => [p.income, p.expense]));
  const avg = Math.round(series.reduce((s, p) => s + p.income - p.expense, 0) / series.length);
  const name = (id: string | null) => data?.cats.find((c) => c.id === id)?.name ?? 'Sem categoria';

  const R = 38, C = 2 * Math.PI * R;
  let offset = 0;
  return (
    <Screen title="Relatórios" right={<MonthSwitcher month={month} onChange={setMonth} />}>
      <Card>
        <Text style={{ color: palette.text, fontFamily: fonts.semibold, fontSize: 15 }}>Despesas por categoria</Text>
        {totals.length === 0 ? (
          <Text style={{ color: palette.textSecondary, fontFamily: fonts.regular, fontSize: 14 }}>Sem despesas neste mês.</Text>
        ) : (
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 16 }}>
            <Svg width={120} height={120} viewBox="0 0 100 100" accessibilityLabel={`Despesas do mês: ${formatBRL(sum)}`}>
              <G rotation={-90} origin="50, 50">
                {totals.slice(0, 4).map((t, i) => {
                  const len = (t.total / sum) * C;
                  const el = (
                    <Circle key={t.categoryId ?? 'none'} cx={50} cy={50} r={R} fill="none" stroke={palette.chart[i]} strokeWidth={14}
                      strokeDasharray={`${len} ${C}`} strokeDashoffset={-offset} />
                  );
                  offset += len;
                  return el;
                })}
              </G>
            </Svg>
            <View style={{ flex: 1, gap: 6 }}>
              {totals.slice(0, 4).map((t, i) => (
                <View key={t.categoryId ?? 'none'} style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                  <View style={{ width: 10, height: 10, borderRadius: 3, backgroundColor: palette.chart[i] }} />
                  <Text style={{ flex: 1, color: palette.text, fontFamily: fonts.regular, fontSize: 13 }}>{name(t.categoryId)}</Text>
                  <Text style={{ color: palette.text, fontFamily: fonts.semibold, fontSize: 13, fontVariant: ['tabular-nums'] }}>{Math.round(t.pct)}%</Text>
                </View>
              ))}
            </View>
          </View>
        )}
      </Card>
      <Card>
        <Text style={{ color: palette.text, fontFamily: fonts.semibold, fontSize: 15 }}>Receitas e despesas, 6 meses</Text>
        <View style={{ flexDirection: 'row', alignItems: 'flex-end', height: 120, gap: 6 }}>
          {series.map((p) => (
            <View key={p.month} style={{ flex: 1, flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'center', gap: 3, height: '100%' }}>
              <View accessibilityLabel={`${monthLabel(p.month)} receitas ${formatBRL(p.income)}`} style={{ width: 10, height: Math.max(2, (p.income / peak) * 110), backgroundColor: palette.income, borderRadius: 3 }} />
              <View accessibilityLabel={`${monthLabel(p.month)} despesas ${formatBRL(p.expense)}`} style={{ width: 10, height: Math.max(2, (p.expense / peak) * 110), backgroundColor: palette.expense, borderRadius: 3 }} />
            </View>
          ))}
        </View>
        <View style={{ flexDirection: 'row', gap: 6 }}>
          {series.map((p) => <Text key={p.month} style={{ flex: 1, textAlign: 'center', color: palette.textSecondary, fontFamily: fonts.regular, fontSize: 11 }}>{monthLabel(p.month).slice(0, 3)}</Text>)}
        </View>
      </Card>
      <Card>
        <Text style={{ color: palette.textSecondary, fontFamily: fonts.medium, fontSize: 13 }}>Sobra média por mês</Text>
        <Text style={{ color: palette.text, fontFamily: fonts.semibold, fontSize: 22, fontVariant: ['tabular-nums'] }}>{formatBRL(avg)}</Text>
      </Card>
    </Screen>
  );
}
