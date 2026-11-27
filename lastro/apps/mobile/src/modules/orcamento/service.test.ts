import { describe, it, expect } from 'vitest';
import { createTestDb } from '@lastro/core/test-db';
import { budgets, categories, newId } from '@lastro/core';
import { createAccount } from '../contas/service';
import { createTransaction } from '../lancamentos/service';
import { listBudgetStatus, setBudget } from './service';

async function setup() {
  const db = createTestDb();
  const accountId = await createAccount(db, { name: 'Itaú', type: 'corrente', initialBalance: 0 });
  const moradia = newId();
  const mercado = newId();
  db.insert(categories).values({ id: moradia, name: 'Moradia', icon: 'home', color: '#1F4FD6', deviceId: 'd' }).run();
  db.insert(categories).values({ id: mercado, name: 'Mercado', icon: 'cart', color: '#6F8FEA', deviceId: 'd' }).run();
  return { db, accountId, moradia, mercado };
}

describe('orçamento', () => {
  it('define limite por categoria e atualiza o mesmo limite sem duplicar', async () => {
    const { db, moradia } = await setup();
    await setBudget(db, moradia, 150000);
    await setBudget(db, moradia, 160000);
    const rows = db.select().from(budgets).all();
    expect(rows).toHaveLength(1);
    expect(rows[0]?.limitCents).toBe(160000);
  });
  it('mostra gasto, percentual e alerta por categoria no mês', async () => {
    const { db, accountId, moradia, mercado } = await setup();
    await setBudget(db, moradia, 150000);
    await setBudget(db, mercado, 100000);
    await createTransaction(db, { kind: 'expense', amount: 145000, date: '2026-11-05', accountId, categoryId: moradia });
    await createTransaction(db, { kind: 'expense', amount: 82000, date: '2026-11-10', accountId, categoryId: mercado });
    await createTransaction(db, { kind: 'expense', amount: 99999, date: '2026-10-10', accountId, categoryId: mercado });
    const out = await listBudgetStatus(db, '2026-11');
    expect(out.items.find((i) => i.categoryId === moradia)).toMatchObject({ name: 'Moradia', spent: 145000, limit: 150000, pct: 96, level: 'near' });
    expect(out.items.find((i) => i.categoryId === mercado)).toMatchObject({ spent: 82000, pct: 82, level: 'ok' });
    expect(out.totalLimit).toBe(250000);
    expect(out.totalSpent).toBe(227000);
  });
  it('rejeita limite negativo', async () => {
    const { db, moradia } = await setup();
    await expect(setBudget(db, moradia, -1)).rejects.toThrow();
  });
});
