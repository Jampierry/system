import { describe, it, expect } from 'vitest';
import { accountBalance } from './balance';
import { tx } from './testing';

describe('accountBalance', () => {
  it('soma o saldo inicial, receitas e despesas efetivadas', () => {
    const txs = [tx({ kind: 'income', amount: 620000 }), tx({ kind: 'expense', amount: 18240 })];
    expect(accountBalance(100000, txs, 'a1')).toBe(100000 + 620000 - 18240);
  });
  it('ignora lançamento pendente e excluído', () => {
    const txs = [
      tx({ kind: 'expense', amount: 5000, status: 'pending' }),
      tx({ kind: 'expense', amount: 7000, deletedAt: '2026-11-02T00:00:00.000Z' }),
    ];
    expect(accountBalance(10000, txs, 'a1')).toBe(10000);
  });
  it('ignora lançamentos de outra conta', () => {
    expect(accountBalance(0, [tx({ kind: 'income', amount: 100, accountId: 'a2' })], 'a1')).toBe(0);
  });
  it('transferência entre contas não muda a soma dos saldos', () => {
    const t = tx({ kind: 'transfer', amount: 25000, accountId: 'a1', toAccountId: 'a2' });
    const a1 = accountBalance(100000, [t], 'a1');
    const a2 = accountBalance(0, [t], 'a2');
    expect(a1).toBe(75000);
    expect(a2).toBe(25000);
    expect(a1 + a2).toBe(100000);
  });
  it('compra no cartão não sai da conta; pagar a fatura sai', () => {
    const purchase = tx({ kind: 'expense', amount: 12000, cardId: 'c1' });
    const payment = tx({ kind: 'transfer', amount: 12000, accountId: 'a1', cardId: 'c1' });
    expect(accountBalance(50000, [purchase], 'a1')).toBe(50000);
    expect(accountBalance(50000, [purchase, payment], 'a1')).toBe(38000);
  });
});
