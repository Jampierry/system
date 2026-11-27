import { describe, it, expect } from 'vitest';
import { buildInstallments, invoiceFor, limitUsed, planInvoicePayment, type CardConfig } from './cards';

const card = (closingDay: number, dueDay: number, limit = 600000): CardConfig => ({ closingDay, dueDay, limit });

describe('invoiceFor', () => {
  it('compra até o dia do fechamento fica na fatura do mês', () => {
    expect(invoiceFor('2026-11-03', card(3, 10)).ref).toBe('2026-11');
  });
  it('compra depois do fechamento vai para a fatura seguinte', () => {
    expect(invoiceFor('2026-11-04', card(3, 10)).ref).toBe('2026-12');
  });
  it('fechamento dia 31 vira o último dia de meses curtos', () => {
    expect(invoiceFor('2026-02-28', card(31, 10)).closesOn).toBe('2026-02-28');
    expect(invoiceFor('2028-02-29', card(31, 10)).closesOn).toBe('2028-02-29');
    expect(invoiceFor('2026-04-30', card(31, 10)).ref).toBe('2026-04');
    expect(invoiceFor('2026-03-01', card(31, 10)).ref).toBe('2026-03');
  });
  it('vence no mesmo mês do fechamento quando o vencimento é depois', () => {
    expect(invoiceFor('2026-11-02', card(3, 10)).dueOn).toBe('2026-11-10');
  });
  it('vence no mês seguinte quando o vencimento é antes do fechamento', () => {
    const inv = invoiceFor('2026-11-20', card(25, 5));
    expect(inv.ref).toBe('2026-11');
    expect(inv.dueOn).toBe('2026-12-05');
  });
  it('compra no último dia do ano cai na fatura de janeiro', () => {
    expect(invoiceFor('2026-12-31', card(3, 10)).ref).toBe('2027-01');
  });
});

describe('buildInstallments', () => {
  const parts = buildInstallments({ total: 10000, n: 3, purchase: '2026-11-28', card: card(3, 10) });
  it('a soma das parcelas é o total, com o resto na última', () => {
    expect(parts.map((p) => p.amount)).toEqual([3333, 3333, 3334]);
  });
  it('cada parcela tem data e fatura próprias', () => {
    expect(parts.map((p) => p.invoiceRef)).toEqual(['2026-12', '2027-01', '2027-02']);
    expect(parts.map((p) => p.date)).toEqual(['2026-11-28', '2026-12-28', '2027-01-28']);
    expect(parts.map((p) => p.index)).toEqual([1, 2, 3]);
  });
  it('parcela que cai no dia 31 usa o último dia de meses curtos', () => {
    const p = buildInstallments({ total: 3000, n: 3, purchase: '2026-01-31', card: card(3, 10) });
    expect(p.map((x) => x.date)).toEqual(['2026-01-31', '2026-02-28', '2026-03-31']);
  });
});

describe('parcelas e faturas em meses curtos', () => {
  it('fechamento 30, compra em 31/03 em 3x: uma parcela por fatura, sem pular maio', () => {
    const parts = buildInstallments({ total: 30000, n: 3, purchase: '2027-03-31', card: card(30, 10) });
    expect(parts.map((p) => p.invoiceRef)).toEqual(['2027-04', '2027-05', '2027-06']);
  });
  it('fechamento 29, compra em 31/01 em 3x: faturas consecutivas', () => {
    const parts = buildInstallments({ total: 30000, n: 3, purchase: '2027-01-31', card: card(29, 10) });
    expect(parts.map((p) => p.invoiceRef)).toEqual(['2027-02', '2027-03', '2027-04']);
  });
});

describe('limitUsed', () => {
  it('soma as faturas em aberto', () => {
    expect(limitUsed([124000, 50000])).toBe(174000);
  });
});

describe('planInvoicePayment', () => {
  it('é uma transferência da conta para o cartão, nunca uma despesa', () => {
    const draft = planInvoicePayment(124000, 'acc-1', 'card-1', '2026-12-10');
    expect(draft).toEqual({
      kind: 'transfer', amount: 124000, accountId: 'acc-1', cardId: 'card-1', date: '2026-12-10',
    });
  });
});
