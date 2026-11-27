import { describe, it, expect } from 'vitest';
import { createTestDb } from '@lastro/core/test-db';
import { transactions } from '@lastro/core';
import { createAccount } from '../contas/service';
import { createRecurrence, deleteOccurrence, endRecurrence, materializeDue } from './service';

async function setup() {
  const db = createTestDb();
  const accountId = await createAccount(db, { name: 'Itaú', type: 'corrente', initialBalance: 0 });
  const recurrenceId = await createRecurrence(db, {
    kind: 'expense', amount: 145000, description: 'Aluguel', accountId, every: 'month', start: '2026-01-31',
  });
  const rows = () => db.select().from(transactions).all().sort((a, b) => a.date.localeCompare(b.date));
  return { db, accountId, recurrenceId, rows };
}

describe('recorrência', () => {
  it('gera os lançamentos que já venceram e os do mês seguinte', async () => {
    const { db, recurrenceId, rows } = await setup();
    const n = await materializeDue(db, '2026-02-10');
    expect(n).toBe(3);
    expect(rows().map((r) => r.date)).toEqual(['2026-01-31', '2026-02-28', '2026-03-31']);
    expect(rows().every((r) => r.recurrenceId === recurrenceId && r.amount === 145000)).toBe(true);
  });
  it('só o que já venceu (até hoje) fica efetivado; o resto fica pendente', async () => {
    const { db, rows } = await setup();
    await materializeDue(db, '2026-02-10');
    expect(rows().map((r) => r.status)).toEqual(['effective', 'pending', 'pending']);
  });
  it('rodar de novo não duplica', async () => {
    const { db, rows } = await setup();
    await materializeDue(db, '2026-02-10');
    expect(await materializeDue(db, '2026-02-10')).toBe(0);
    expect(rows()).toHaveLength(3);
  });
  it('excluir só uma ocorrência não faz ela voltar', async () => {
    const { db, rows } = await setup();
    await materializeDue(db, '2026-02-10');
    const feb = rows().find((r) => r.date === '2026-02-28')!;
    await deleteOccurrence(db, feb.id, 'this');
    await materializeDue(db, '2026-02-11');
    expect(rows().filter((r) => !r.deletedAt).map((r) => r.date)).toEqual(['2026-01-31', '2026-03-31']);
  });
  it('excluir esta e as seguintes encerra a regra', async () => {
    const { db, rows } = await setup();
    await materializeDue(db, '2026-02-10');
    const feb = rows().find((r) => r.date === '2026-02-28')!;
    await deleteOccurrence(db, feb.id, 'following');
    await materializeDue(db, '2026-06-10');
    expect(rows().filter((r) => !r.deletedAt).map((r) => r.date)).toEqual(['2026-01-31']);
  });
  it('quando a data chega, a ocorrência pendente vira efetivada e entra no saldo', async () => {
    const { db, rows } = await setup();
    await materializeDue(db, '2026-02-10');
    expect(rows().find((r) => r.date === '2026-02-28')?.status).toBe('pending');
    await materializeDue(db, '2026-03-01');
    const byDate = Object.fromEntries(rows().map((r) => [r.date, r.status]));
    expect(byDate['2026-02-28']).toBe('effective');
    expect(byDate['2026-03-31']).toBe('pending');
  });
  it('encerrar a regra remove as ocorrências futuras pendentes e não gera mais nada', async () => {
    const { db, recurrenceId, rows } = await setup();
    await materializeDue(db, '2026-02-10');
    await endRecurrence(db, recurrenceId, '2026-02-10');
    await materializeDue(db, '2026-08-01');
    expect(rows().filter((r) => !r.deletedAt).map((r) => r.date)).toEqual(['2026-01-31']);
  });
});
