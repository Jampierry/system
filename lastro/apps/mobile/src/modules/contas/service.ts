import { isNull } from 'drizzle-orm';
import {
  accountBalance, accounts, cards, ensureDeviceId, newId, transactions,
  type Account, type Card, type Cents, type Db,
} from '@lastro/core';

export async function createAccount(
  db: Db,
  input: { name: string; type: 'corrente' | 'carteira' | 'poupanca'; initialBalance: Cents },
): Promise<string> {
  if (!input.name.trim()) throw new Error('Dê um nome à conta');
  const id = newId();
  db.insert(accounts).values({ id, deviceId: ensureDeviceId(db), ...input, name: input.name.trim() }).run();
  return id;
}

export type AccountWithBalance = Account & { balance: Cents };

export async function listAccountsWithBalance(db: Db): Promise<AccountWithBalance[]> {
  const accs = db.select().from(accounts).where(isNull(accounts.deletedAt)).all();
  const txs = db.select().from(transactions).where(isNull(transactions.deletedAt)).all();
  return accs.map((a) => ({ ...a, balance: accountBalance(a.initialBalance, txs, a.id) }));
}

export async function createCard(
  db: Db,
  input: { name: string; closingDay: number; dueDay: number; limit: Cents },
): Promise<string> {
  if (!input.name.trim()) throw new Error('Dê um nome ao cartão');
  for (const d of [input.closingDay, input.dueDay]) {
    if (!Number.isInteger(d) || d < 1 || d > 31) throw new Error('Os dias devem ficar entre 1 e 31');
  }
  if (input.limit < 0) throw new Error('O limite não pode ser negativo');
  const id = newId();
  db.insert(cards)
    .values({ id, deviceId: ensureDeviceId(db), name: input.name.trim(), closingDay: input.closingDay, dueDay: input.dueDay, limitCents: input.limit })
    .run();
  return id;
}

export async function listCards(db: Db): Promise<Card[]> {
  return db.select().from(cards).where(isNull(cards.deletedAt)).all();
}
