import { describe, it, expect } from 'vitest';
import { createTestDb } from '@lastro/core/test-db';
import { accountBalance, categoryTotals, transactions, newId } from '@lastro/core';
import { isNull } from 'drizzle-orm';
import { createAccount, createCard } from '../contas/service';
import { addCardPurchase, cardLimitUsed, invoiceHistory, invoiceSummary, payInvoice } from './service';

async function setup() {
  const db = createTestDb();
  const accountId = await createAccount(db, { name: 'Itaú', type: 'corrente', initialBalance: 500000 });
  const cardId = await createCard(db, { name: 'Nubank', closingDay: 3, dueDay: 10, limit: 600000 });
  const all = () => db.select().from(transactions).where(isNull(transactions.deletedAt)).all();
  return { db, accountId, cardId, all };
}

describe('compra no cartão', () => {
  it('R$ 300,00 em 3 vezes cria 3 lançamentos com faturas, datas e valores próprios', async () => {
    const { db, accountId, cardId, all } = await setup();
    const ids = await addCardPurchase(db, { cardId, accountId, total: 30000, installments: 3, purchase: '2026-11-28', description: 'Notebook' });
    expect(ids).toHaveLength(3);
    const rows = all().sort((a, b) => a.date.localeCompare(b.date));
    expect(rows.map((r) => r.invoiceRef)).toEqual(['2026-12', '2027-01', '2027-02']);
    expect(rows.map((r) => r.amount)).toEqual([10000, 10000, 10000]);
    expect(rows.map((r) => r.description)).toEqual(['Notebook 1/3', 'Notebook 2/3', 'Notebook 3/3']);
    expect(new Set(rows.map((r) => r.groupId)).size).toBe(1);
    expect(rows.every((r) => r.cardId === cardId && r.kind === 'expense')).toBe(true);
  });
  it('compra à vista não ganha sufixo de parcela e a soma das parcelas é o total', async () => {
    const { db, accountId, cardId, all } = await setup();
    await addCardPurchase(db, { cardId, accountId, total: 10000, installments: 3, purchase: '2026-11-02' });
    expect(all().reduce((s, r) => s + r.amount, 0)).toBe(10000);
    await addCardPurchase(db, { cardId, accountId, total: 5000, installments: 1, purchase: '2026-11-02', description: 'Café' });
    expect(all().find((r) => r.amount === 5000)?.description).toBe('Café');
  });
  it('não sai da conta enquanto a fatura não é paga', async () => {
    const { db, accountId, cardId, all } = await setup();
    await addCardPurchase(db, { cardId, accountId, total: 12400, installments: 1, purchase: '2026-11-02' });
    expect(accountBalance(500000, all(), accountId)).toBe(500000);
  });
});

describe('fatura', () => {
  it('resume a fatura com total, datas e situação', async () => {
    const { db, accountId, cardId } = await setup();
    await addCardPurchase(db, { cardId, accountId, total: 12400, installments: 1, purchase: '2026-11-02' });
    const open = await invoiceSummary(db, cardId, '2026-11', '2026-11-02');
    expect(open).toMatchObject({ total: 12400, paid: 0, remaining: 12400, status: 'open', closesOn: '2026-11-03', dueOn: '2026-11-10' });
    const closed = await invoiceSummary(db, cardId, '2026-11', '2026-11-05');
    expect(closed.status).toBe('closed');
  });
  it('pagar a fatura cria uma transferência e não aumenta a despesa do mês', async () => {
    const { db, accountId, cardId, all } = await setup();
    await addCardPurchase(db, { cardId, accountId, total: 124000, installments: 1, purchase: '2026-11-02' });
    const before = categoryTotals(all(), '2026-11').reduce((s, t) => s + t.total, 0);
    await payInvoice(db, cardId, '2026-11', accountId, '2026-11-10');
    const rows = all();
    const payment = rows.find((r) => r.kind === 'transfer');
    expect(payment).toMatchObject({ amount: 124000, accountId, cardId, invoiceRef: '2026-11' });
    expect(categoryTotals(rows, '2026-11').reduce((s, t) => s + t.total, 0)).toBe(before);
    expect(categoryTotals(rows, '2026-12')).toEqual([]);
    expect(accountBalance(500000, rows, accountId)).toBe(500000 - 124000);
    const done = await invoiceSummary(db, cardId, '2026-11', '2026-11-27');
    expect(done).toMatchObject({ remaining: 0, status: 'paid' });
  });
  it('não paga duas vezes a mesma fatura nem uma fatura vazia', async () => {
    const { db, accountId, cardId } = await setup();
    await expect(payInvoice(db, cardId, '2026-11', accountId, '2026-11-10')).rejects.toThrow();
    await addCardPurchase(db, { cardId, accountId, total: 1000, installments: 1, purchase: '2026-11-02' });
    await payInvoice(db, cardId, '2026-11', accountId, '2026-11-10');
    await expect(payInvoice(db, cardId, '2026-11', accountId, '2026-11-10')).rejects.toThrow();
  });
});

describe('limite e histórico', () => {
  it('limite usado é o que foi comprado menos o que foi pago', async () => {
    const { db, accountId, cardId } = await setup();
    await addCardPurchase(db, { cardId, accountId, total: 124000, installments: 1, purchase: '2026-11-02' });
    await addCardPurchase(db, { cardId, accountId, total: 50000, installments: 1, purchase: '2026-12-20' });
    expect(await cardLimitUsed(db, cardId)).toBe(174000);
    await payInvoice(db, cardId, '2026-11', accountId, '2026-11-10');
    expect(await cardLimitUsed(db, cardId)).toBe(50000);
  });
  it('histórico devolve os últimos meses em ordem com o total de cada fatura', async () => {
    const { db, accountId, cardId } = await setup();
    await addCardPurchase(db, { cardId, accountId, total: 1000, installments: 1, purchase: '2026-10-02' });
    await addCardPurchase(db, { cardId, accountId, total: 2000, installments: 1, purchase: '2026-11-02' });
    const h = await invoiceHistory(db, cardId, '2026-11', 3);
    expect(h).toEqual([
      { ref: '2026-09', total: 0 },
      { ref: '2026-10', total: 1000 },
      { ref: '2026-11', total: 2000 },
    ]);
  });
  it('compra em cartão que não existe é rejeitada', async () => {
    const { db, accountId } = await setup();
    await expect(addCardPurchase(db, { cardId: newId(), accountId, total: 100, installments: 1, purchase: '2026-11-02' })).rejects.toThrow();
  });
});
