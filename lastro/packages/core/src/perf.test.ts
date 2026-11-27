import { describe, it, expect } from 'vitest';
import { and, gte, isNull, lt } from 'drizzle-orm';
import { createTestDb } from './db/test-db';
import { accounts, transactions } from './db/schema';
import { accountBalance } from './balance';
import { categoryTotals, monthlySeries } from './reports';
import { addMonthsClamped } from './dates';

const N = 20_000;
const LIMIT_MS = 300;

function seed() {
  const db = createTestDb();
  db.insert(accounts).values({ id: 'a1', name: 'Itaú', type: 'corrente', initialBalance: 0, deviceId: 'd' }).run();
  db.transaction((tx) => {
    for (let i = 0; i < N; i++) {
      const month = addMonthsClamped('2025-01-15', i % 24);
      tx.insert(transactions)
        .values({
          id: `t${i}`, deviceId: 'd', kind: i % 5 === 0 ? 'income' : 'expense', status: 'effective',
          amount: 1000 + (i % 977), date: `${month.slice(0, 7)}-${String((i % 28) + 1).padStart(2, '0')}`,
          accountId: 'a1', categoryId: `c${i % 12}`,
        })
        .run();
    }
  });
  return db;
}

const time = <T>(fn: () => T): { ms: number; out: T } => {
  const t0 = performance.now();
  const out = fn();
  return { ms: performance.now() - t0, out };
};

describe(`desempenho com ${N} lançamentos`, () => {
  const db = seed();
  const all = db.select().from(transactions).where(isNull(transactions.deletedAt)).all();

  it('o banco guarda os 20 mil lançamentos', () => {
    expect(all).toHaveLength(N);
  });
  it(`saldo da conta em menos de ${LIMIT_MS} ms`, () => {
    const { ms, out } = time(() => accountBalance(0, all, 'a1'));
    const expected = all.reduce((sum, t) => sum + (t.kind === 'income' ? t.amount : -t.amount), 0);
    expect(out).toBe(expected);
    expect(ms).toBeLessThan(LIMIT_MS);
  });
  it(`totais por categoria em menos de ${LIMIT_MS} ms`, () => {
    const { ms, out } = time(() => categoryTotals(all, '2025-06'));
    expect(out.length).toBeGreaterThan(0);
    expect(ms).toBeLessThan(LIMIT_MS);
  });
  it(`série de 6 meses em menos de ${LIMIT_MS} ms`, () => {
    const { ms, out } = time(() => monthlySeries(all, '2026-12', 6));
    expect(out).toHaveLength(6);
    expect(ms).toBeLessThan(LIMIT_MS);
  });
  it(`consulta de um mês pelo índice de data em menos de ${LIMIT_MS} ms`, () => {
    const { ms, out } = time(() =>
      db.select().from(transactions).where(and(isNull(transactions.deletedAt), gte(transactions.date, '2025-06-01'), lt(transactions.date, '2025-07-01'))).all(),
    );
    expect(out.length).toBeGreaterThan(0);
    expect(ms).toBeLessThan(LIMIT_MS);
  });
});
