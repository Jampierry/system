import { and, eq, isNull } from 'drizzle-orm';
import {
  budgetStatus, budgets, categories, categoryTotals, ensureDeviceId, newId, transactions,
  type BudgetLevel, type Cents, type Db,
} from '@lastro/core';

export async function setBudget(db: Db, categoryId: string, limit: Cents): Promise<void> {
  if (!Number.isInteger(limit) || limit < 0) throw new Error('O limite não pode ser negativo');
  const row = db.select().from(budgets).where(and(eq(budgets.categoryId, categoryId), isNull(budgets.deletedAt))).get();
  if (row) db.update(budgets).set({ limitCents: limit }).where(eq(budgets.id, row.id)).run();
  else db.insert(budgets).values({ id: newId(), deviceId: ensureDeviceId(db), categoryId, limitCents: limit }).run();
}

export type BudgetItem = { categoryId: string; name: string; spent: Cents; limit: Cents; pct: number; level: BudgetLevel };

export async function listBudgetStatus(
  db: Db, month: string,
): Promise<{ items: BudgetItem[]; totalSpent: Cents; totalLimit: Cents }> {
  const rows = db.select().from(budgets).where(isNull(budgets.deletedAt)).all();
  const cats = db.select().from(categories).where(isNull(categories.deletedAt)).all();
  const txs = db.select().from(transactions).where(isNull(transactions.deletedAt)).all();
  const spentBy = new Map(categoryTotals(txs, month).map((t) => [t.categoryId, t.total]));
  const items = rows
    .map((b) => {
      const spent = spentBy.get(b.categoryId) ?? 0;
      const { pct, level } = budgetStatus(spent, b.limitCents);
      return { categoryId: b.categoryId, name: cats.find((c) => c.id === b.categoryId)?.name ?? 'Categoria', spent, limit: b.limitCents, pct, level };
    })
    .sort((a, b) => b.pct - a.pct);
  return {
    items,
    totalSpent: [...spentBy.values()].reduce((s, v) => s + v, 0),
    totalLimit: rows.reduce((s, b) => s + b.limitCents, 0),
  };
}
