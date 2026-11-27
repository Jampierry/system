import { and, asc, desc, eq, gte, isNull, lt } from 'drizzle-orm';
import {
  addMonthsClamped, ensureDeviceId, newId, softDelete, transactions,
  type Cents, type Db, type ISODate, type Tx,
} from '@lastro/core';

export type NewTransaction = {
  kind: 'expense' | 'income' | 'transfer';
  status?: 'effective' | 'pending';
  amount: Cents;
  date: ISODate;
  accountId: string;
  toAccountId?: string;
  cardId?: string;
  invoiceRef?: string;
  categoryId?: string;
  description?: string;
  groupId?: string;
  recurrenceId?: string;
};

export type DayGroup = { date: ISODate; items: Tx[] };

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

function validate(input: Pick<NewTransaction, 'amount' | 'date'>) {
  if (!Number.isInteger(input.amount) || input.amount <= 0) throw new Error('Valor deve ser maior que zero');
  if (!ISO_DATE.test(input.date)) throw new Error('Data inválida');
}

export async function createTransaction(db: Db, input: NewTransaction): Promise<string> {
  validate(input);
  const id = newId();
  db.insert(transactions)
    .values({ id, deviceId: ensureDeviceId(db), ...input, status: input.status ?? 'effective' })
    .run();
  return id;
}

export async function updateTransaction(
  db: Db,
  id: string,
  patch: Partial<Omit<NewTransaction, 'kind'>>,
): Promise<void> {
  if (patch.amount !== undefined || patch.date !== undefined) {
    validate({ amount: patch.amount ?? 1, date: patch.date ?? '2000-01-01' });
  }
  db.update(transactions).set(patch).where(eq(transactions.id, id)).run();
}

export async function deleteTransaction(db: Db, id: string): Promise<void> {
  softDelete(db, transactions, id);
}

/** Lançamentos do mês agrupados por dia, do mais recente para o mais antigo. */
export async function listByDay(
  db: Db,
  filter: { month: string; kind?: 'expense' | 'income' | 'transfer' },
): Promise<DayGroup[]> {
  const from = `${filter.month}-01`;
  const to = addMonthsClamped(from, 1);
  const where = and(
    isNull(transactions.deletedAt),
    gte(transactions.date, from),
    lt(transactions.date, to),
    filter.kind ? eq(transactions.kind, filter.kind) : undefined,
  );
  const rows = db.select().from(transactions).where(where).orderBy(desc(transactions.date), asc(transactions.id)).all();
  const groups: DayGroup[] = [];
  for (const row of rows) {
    const last = groups[groups.length - 1];
    if (last && last.date === row.date) last.items.push(row);
    else groups.push({ date: row.date, items: [row] });
  }
  return groups;
}

export async function getTransaction(db: Db, id: string): Promise<Tx | undefined> {
  return db.select().from(transactions).where(and(eq(transactions.id, id), isNull(transactions.deletedAt))).get();
}
