import type { Tx } from './db/schema';

let n = 0;
/** Fábrica de lançamentos para testes. */
export function tx(over: Partial<Tx> = {}): Tx {
  n += 1;
  return {
    id: `tx-${n}`, updatedAt: '2026-11-27T00:00:00.000Z', deletedAt: null, deviceId: 'dev',
    kind: 'expense', status: 'effective', amount: 0, date: '2026-11-01', accountId: 'a1',
    toAccountId: null, cardId: null, invoiceRef: null, categoryId: null,
    description: null, groupId: null, recurrenceId: null, ...over,
  };
}
