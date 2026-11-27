import { describe, it, expect } from 'vitest';
import { categoryTotals, monthlySeries } from './reports';
import { tx } from './testing';

describe('categoryTotals', () => {
  it('soma despesas do mês por categoria, da maior para a menor', () => {
    const txs = [
      tx({ amount: 150000, categoryId: 'moradia', date: '2026-11-05' }),
      tx({ amount: 50000, categoryId: 'mercado', date: '2026-11-10' }),
      tx({ amount: 50000, categoryId: 'mercado', date: '2026-11-20' }),
      tx({ amount: 99999, categoryId: 'mercado', date: '2026-10-31' }),
    ];
    expect(categoryTotals(txs, '2026-11')).toEqual([
      { categoryId: 'moradia', total: 150000, pct: 60 },
      { categoryId: 'mercado', total: 100000, pct: 40 },
    ]);
  });
  it('ignora receitas, transferências e excluídos', () => {
    const txs = [
      tx({ amount: 1000, categoryId: 'a' }),
      tx({ kind: 'income', amount: 9999, categoryId: 'a' }),
      tx({ kind: 'transfer', amount: 124000, cardId: 'c1' }),
      tx({ amount: 5000, categoryId: 'a', deletedAt: '2026-11-02T00:00:00.000Z' }),
    ];
    expect(categoryTotals(txs, '2026-11')).toEqual([{ categoryId: 'a', total: 1000, pct: 100 }]);
  });
  it('pagar a fatura não aumenta as despesas', () => {
    const purchase = tx({ amount: 124000, categoryId: 'a', cardId: 'c1', date: '2026-11-20' });
    const payment = tx({ kind: 'transfer', amount: 124000, accountId: 'a1', cardId: 'c1', date: '2026-12-10' });
    expect(categoryTotals([purchase, payment], '2026-11')).toEqual([{ categoryId: 'a', total: 124000, pct: 100 }]);
    expect(categoryTotals([purchase, payment], '2026-12')).toEqual([]);
  });
  it('compra de cartão em 30/11 conta em novembro mesmo com a fatura fechando em dezembro', () => {
    const t = tx({ amount: 8000, categoryId: 'a', cardId: 'c1', invoiceRef: '2026-12', date: '2026-11-30' });
    expect(categoryTotals([t], '2026-11')).toHaveLength(1);
    expect(categoryTotals([t], '2026-12')).toHaveLength(0);
  });
  it('despesa sem categoria vira categoryId null', () => {
    expect(categoryTotals([tx({ amount: 500 })], '2026-11')).toEqual([{ categoryId: null, total: 500, pct: 100 }]);
  });
});

describe('monthlySeries', () => {
  it('devolve 6 meses em ordem, do mais antigo ao mais novo', () => {
    const s = monthlySeries([], '2026-11');
    expect(s.map((m) => m.month)).toEqual(['2026-06', '2026-07', '2026-08', '2026-09', '2026-10', '2026-11']);
  });
  it('soma receitas e despesas por mês e ignora transferências', () => {
    const txs = [
      tx({ kind: 'income', amount: 620000, date: '2026-11-05' }),
      tx({ amount: 385000, date: '2026-11-20' }),
      tx({ kind: 'transfer', amount: 100000, date: '2026-11-21' }),
      tx({ amount: 1000, date: '2026-10-01' }),
    ];
    const s = monthlySeries(txs, '2026-11', 2);
    expect(s).toEqual([
      { month: '2026-10', income: 0, expense: 1000 },
      { month: '2026-11', income: 620000, expense: 385000 },
    ]);
  });
});
