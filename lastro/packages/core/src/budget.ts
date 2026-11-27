import type { Cents } from './money';

export type BudgetLevel = 'ok' | 'near' | 'over';

/** `near` a partir de 90% do limite, `over` acima de 100%. */
export function budgetStatus(spent: Cents, limit: Cents): { pct: number; level: BudgetLevel } {
  const pct = limit > 0 ? Math.floor((spent * 100) / limit) : 0;
  let level: BudgetLevel = 'ok';
  if (spent > limit) level = 'over';
  else if (limit > 0 && spent * 100 >= limit * 90) level = 'near';
  return { pct, level };
}

export function goalProgress(target: Cents, contributions: Cents[]): { saved: Cents; pct: number } {
  const saved = contributions.reduce((a, b) => a + b, 0);
  return { saved, pct: target > 0 ? Math.floor((saved * 100) / target) : 0 };
}
