import { and, eq, gt, isNotNull, isNull, lte } from 'drizzle-orm';
import {
  dueOccurrences, ensureDeviceId, newId, recurrences, scopeTargets, softDelete, transactions,
  type Cents, type Db, type ISODate, type Recurrence,
} from '@lastro/core';

export type NewRecurrence = {
  kind: 'expense' | 'income';
  amount: Cents;
  description?: string;
  accountId: string;
  categoryId?: string;
  every: 'month' | 'week';
  start: ISODate;
  end?: ISODate;
};

export async function createRecurrence(db: Db, input: NewRecurrence): Promise<string> {
  if (!Number.isInteger(input.amount) || input.amount <= 0) throw new Error('O valor deve ser maior que zero');
  const id = newId();
  db.insert(recurrences).values({ id, deviceId: ensureDeviceId(db), ...input }).run();
  return id;
}

export async function listRecurrences(db: Db): Promise<Recurrence[]> {
  return db.select().from(recurrences).where(isNull(recurrences.deletedAt)).all();
}

/**
 * Cria os lançamentos que já venceram e os do mês seguinte, sem repetir nenhum.
 * Datas já excluídas contam como existentes, para não voltarem.
 */
export async function materializeDue(db: Db, today: ISODate): Promise<number> {
  let created = 0;
  const deviceId = ensureDeviceId(db);
  for (const r of await listRecurrences(db)) {
    const existing = db.select().from(transactions).where(eq(transactions.recurrenceId, r.id)).all().map((t) => t.date);
    const due = dueOccurrences({ start: r.start, every: r.every, ...(r.end ? { end: r.end } : {}) }, today, existing);
    for (const date of due) {
      db.insert(transactions)
        .values({
          id: newId(), deviceId, kind: r.kind, status: date <= today ? 'effective' : 'pending', amount: r.amount, date,
          accountId: r.accountId, categoryId: r.categoryId, description: r.description, recurrenceId: r.id,
        })
        .run();
      created += 1;
    }
  }
  // Quando a data chega, a ocorrência pendente vira efetivada e passa a valer no saldo.
  db.update(transactions)
    .set({ status: 'effective' })
    .where(and(isNotNull(transactions.recurrenceId), eq(transactions.status, 'pending'), lte(transactions.date, today), isNull(transactions.deletedAt)))
    .run();
  return created;
}

/** Encerra a regra hoje: nada novo é gerado e as ocorrências futuras ainda pendentes são excluídas. */
export async function endRecurrence(db: Db, recurrenceId: string, today: ISODate): Promise<void> {
  db.update(recurrences).set({ end: today }).where(eq(recurrences.id, recurrenceId)).run();
  const future = db
    .select().from(transactions)
    .where(and(eq(transactions.recurrenceId, recurrenceId), eq(transactions.status, 'pending'), gt(transactions.date, today), isNull(transactions.deletedAt)))
    .all();
  for (const t of future) softDelete(db, transactions, t.id);
}

function dayBefore(d: ISODate): ISODate {
  const [y, m, day] = d.split('-').map(Number) as [number, number, number];
  return new Date(Date.UTC(y, m - 1, day - 1)).toISOString().slice(0, 10);
}

/** Exclui só esta ocorrência ou esta e as seguintes (e então encerra a regra). */
export async function deleteOccurrence(db: Db, txId: string, scope: 'this' | 'following'): Promise<void> {
  const tx = db.select().from(transactions).where(eq(transactions.id, txId)).get();
  if (!tx?.recurrenceId) throw new Error('Este lançamento não vem de uma recorrência');
  const live = db
    .select().from(transactions)
    .where(and(eq(transactions.recurrenceId, tx.recurrenceId), isNull(transactions.deletedAt))).all();
  const dates = new Set(scopeTargets(live.map((t) => t.date), tx.date, scope));
  for (const t of live) if (dates.has(t.date)) softDelete(db, transactions, t.id);
  if (scope === 'following') {
    db.update(recurrences).set({ end: dayBefore(tx.date) }).where(eq(recurrences.id, tx.recurrenceId)).run();
  }
}
