import { describe, it, expect } from 'vitest';
import { createTestDb } from '@lastro/core/test-db';
import { accounts, categories, newId } from '@lastro/core';
import { createTransaction, deleteTransaction, getTransaction, listByDay, updateTransaction } from './service';

async function setup() {
  const db = createTestDb();
  const accountId = newId();
  const categoryId = newId();
  db.insert(accounts).values({ id: accountId, name: 'Nubank', type: 'corrente', initialBalance: 0, deviceId: 'd' }).run();
  db.insert(categories).values({ id: categoryId, name: 'Mercado', icon: 'tag', color: '#1F4FD6', deviceId: 'd' }).run();
  return { db, accountId, categoryId };
}

describe('lançamentos', () => {
  it('cria despesa e receita e lista o mês agrupado por dia, do mais recente ao mais antigo', async () => {
    const { db, accountId, categoryId } = await setup();
    await createTransaction(db, { kind: 'expense', amount: 4800, date: '2026-11-27', accountId, categoryId, description: 'Padaria' });
    await createTransaction(db, { kind: 'expense', amount: 6320, date: '2026-11-24', accountId });
    await createTransaction(db, { kind: 'income', amount: 180000, date: '2026-11-25', accountId });
    await createTransaction(db, { kind: 'expense', amount: 999, date: '2026-10-31', accountId });

    const groups = await listByDay(db, { month: '2026-11' });
    expect(groups.map((g) => g.date)).toEqual(['2026-11-27', '2026-11-25', '2026-11-24']);
    expect(groups[0]?.items[0]).toMatchObject({ amount: 4800, kind: 'expense', status: 'effective', description: 'Padaria' });
  });

  it('filtra por tipo', async () => {
    const { db, accountId } = await setup();
    await createTransaction(db, { kind: 'expense', amount: 100, date: '2026-11-02', accountId });
    await createTransaction(db, { kind: 'income', amount: 200, date: '2026-11-03', accountId });
    const out = await listByDay(db, { month: '2026-11', kind: 'income' });
    expect(out.flatMap((g) => g.items).map((t) => t.amount)).toEqual([200]);
  });

  it('grava o aparelho e o estado efetivado por padrão', async () => {
    const { db, accountId } = await setup();
    const id = await createTransaction(db, { kind: 'expense', amount: 100, date: '2026-11-02', accountId });
    const [g] = await listByDay(db, { month: '2026-11' });
    const t = g?.items.find((x) => x.id === id);
    expect(t?.deviceId).toMatch(/^[0-9a-f-]{36}$/);
    expect(t?.status).toBe('effective');
  });

  it('edita e exclui (exclusão lógica some da lista)', async () => {
    const { db, accountId } = await setup();
    const id = await createTransaction(db, { kind: 'expense', amount: 100, date: '2026-11-02', accountId });
    await updateTransaction(db, id, { amount: 250, status: 'pending' });
    let items = (await listByDay(db, { month: '2026-11' })).flatMap((g) => g.items);
    expect(items[0]).toMatchObject({ amount: 250, status: 'pending' });
    await deleteTransaction(db, id);
    items = (await listByDay(db, { month: '2026-11' })).flatMap((g) => g.items);
    expect(items).toEqual([]);
  });

  it('rejeita valor zero ou negativo e data inválida', async () => {
    const { db, accountId } = await setup();
    await expect(createTransaction(db, { kind: 'expense', amount: 0, date: '2026-11-02', accountId })).rejects.toThrow();
    await expect(createTransaction(db, { kind: 'expense', amount: -5, date: '2026-11-02', accountId })).rejects.toThrow();
    await expect(createTransaction(db, { kind: 'expense', amount: 5, date: '27/11/2026', accountId })).rejects.toThrow();
  });

  it('lê um lançamento pelo id e devolve undefined para excluído ou inexistente', async () => {
    const { db, accountId } = await setup();
    const id = await createTransaction(db, { kind: 'expense', amount: 4890, date: '2026-11-27', accountId, description: 'Padaria' });
    expect(await getTransaction(db, id)).toMatchObject({ id, amount: 4890, description: 'Padaria' });
    await deleteTransaction(db, id);
    expect(await getTransaction(db, id)).toBeUndefined();
    expect(await getTransaction(db, 'nao-existe')).toBeUndefined();
  });
});
