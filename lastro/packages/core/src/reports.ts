import { addMonthsClamped } from './dates';
import type { Cents } from './money';
import type { Tx } from './db/schema';

const monthOf = (t: Tx) => t.date.slice(0, 7);
const counts = (t: Tx) => !t.deletedAt && t.kind !== 'transfer';

export type CategoryTotal = { categoryId: string | null; total: Cents; pct: number };

/** Despesas do mês por categoria. Conta pela data da compra; transferências ficam de fora. */
export function categoryTotals(txs: Tx[], month: string): CategoryTotal[] {
  const byCat = new Map<string | null, Cents>();
  let all = 0;
  for (const t of txs) {
    if (!counts(t) || t.kind !== 'expense' || monthOf(t) !== month) continue;
    byCat.set(t.categoryId, (byCat.get(t.categoryId) ?? 0) + t.amount);
    all += t.amount;
  }
  return [...byCat.entries()]
    .map(([categoryId, total]) => ({ categoryId, total, pct: all > 0 ? (total * 100) / all : 0 }))
    .sort((a, b) => b.total - a.total);
}

export type MonthPoint = { month: string; income: Cents; expense: Cents };

export function monthlySeries(txs: Tx[], endMonth: string, months = 6): MonthPoint[] {
  const points: MonthPoint[] = [];
  for (let k = months - 1; k >= 0; k--) {
    points.push({ month: addMonthsClamped(`${endMonth}-01`, -k).slice(0, 7), income: 0, expense: 0 });
  }
  const index = new Map(points.map((p) => [p.month, p]));
  for (const t of txs) {
    if (!counts(t)) continue;
    const p = index.get(monthOf(t));
    if (!p) continue;
    if (t.kind === 'income') p.income += t.amount;
    else p.expense += t.amount;
  }
  return points;
}
