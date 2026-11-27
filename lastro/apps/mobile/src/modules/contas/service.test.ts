import { describe, it, expect } from 'vitest';
import { createTestDb } from '@lastro/core/test-db';
import { createAccount, createCard, listAccountsWithBalance, listCards } from './service';
import { createTransaction } from '../lancamentos/service';

describe('contas', () => {
  it('cria conta com saldo inicial e calcula o saldo pelos lançamentos', async () => {
    const db = createTestDb();
    const id = await createAccount(db, { name: 'Nubank', type: 'corrente', initialBalance: 100000 });
    await createTransaction(db, { kind: 'income', amount: 50000, date: '2026-11-05', accountId: id });
    await createTransaction(db, { kind: 'expense', amount: 18240, date: '2026-11-06', accountId: id });
    await createTransaction(db, { kind: 'expense', amount: 9999, date: '2026-11-07', accountId: id, status: 'pending' });
    const [acc] = await listAccountsWithBalance(db);
    expect(acc).toMatchObject({ name: 'Nubank', balance: 100000 + 50000 - 18240 });
  });
  it('rejeita nome vazio e dias de cartão fora de 1 a 31', async () => {
    const db = createTestDb();
    await expect(createAccount(db, { name: '  ', type: 'carteira', initialBalance: 0 })).rejects.toThrow();
    await expect(createCard(db, { name: 'Nu', closingDay: 0, dueDay: 10, limit: 100 })).rejects.toThrow();
    await expect(createCard(db, { name: 'Nu', closingDay: 3, dueDay: 32, limit: 100 })).rejects.toThrow();
  });
  it('cria e lista cartões', async () => {
    const db = createTestDb();
    await createCard(db, { name: 'Nubank', closingDay: 3, dueDay: 10, limit: 600000 });
    expect((await listCards(db)).map((c) => c.name)).toEqual(['Nubank']);
  });
});
