import type { Cents } from './money';
import type { Tx } from './db/schema';

/**
 * Saldo atual de uma conta: saldo inicial mais os lançamentos efetivados.
 * Compra no cartão não sai da conta; pagar a fatura (transferência para o cartão) sai.
 */
export function accountBalance(initial: Cents, txs: Tx[], accountId: string): Cents {
  let balance = initial;
  for (const t of txs) {
    if (t.deletedAt || t.status !== 'effective') continue;
    if (t.kind === 'income' && t.accountId === accountId) balance += t.amount;
    else if (t.kind === 'expense' && t.accountId === accountId && !t.cardId) balance -= t.amount;
    else if (t.kind === 'transfer') {
      if (t.accountId === accountId) balance -= t.amount;
      if (t.toAccountId === accountId) balance += t.amount;
    }
  }
  return balance;
}
