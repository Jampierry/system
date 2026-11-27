import { and, desc, eq, isNull } from 'drizzle-orm';
import {
  BANKS, cards, ensureDeviceId, invoiceFor, newId, parseNotification, suggestCategory, transactions,
  type BankId, type Cents, type Db, type ISODate, type ParsedNotification, type RawNotification,
} from '@lastro/core';
import { notificationInbox } from './schema';

export type InboxItem = {
  id: string;
  bankId: BankId | 'manual';
  kind: ParsedNotification['kind'];
  amount: Cents;
  merchant?: string;
  date: ISODate;
  method?: ParsedNotification['method'];
  possibleDuplicate: boolean;
  suggestedCategoryId: string | null;
};

/** Cria sugestões a partir de notificações brutas. Devolve quantas são novas. */
export async function importFromQueue(db: Db, raws: RawNotification[], bankLabel?: BankId | 'manual'): Promise<number> {
  let created = 0;
  const deviceId = ensureDeviceId(db);
  for (const raw of raws) {
    const parsed = parseNotification(raw);
    if (!parsed) continue;
    const seen = db.select({ id: notificationInbox.id }).from(notificationInbox).where(eq(notificationInbox.fingerprint, parsed.fingerprint)).get();
    if (seen) continue;
    const dup = db
      .select({ id: transactions.id })
      .from(transactions)
      .where(and(isNull(transactions.deletedAt), eq(transactions.amount, parsed.amount), eq(transactions.date, parsed.date), eq(transactions.kind, parsed.kind)))
      .get();
    db.insert(notificationInbox)
      .values({
        id: newId(), deviceId, fingerprint: parsed.fingerprint, bankId: bankLabel ?? parsed.bankId,
        parsed: JSON.stringify(parsed), rawText: `${raw.title}. ${raw.text}`, possibleDuplicate: dup ? 1 : 0,
      })
      .run();
    created += 1;
  }
  return created;
}

/** Texto colado ou compartilhado. Sem banco escolhido, tenta ler com as regras de todos. */
export async function importFromText(db: Db, text: string, bankId?: BankId, now: number = Date.now()): Promise<number> {
  if (!text.trim()) return 0;
  const candidates = bankId ? [bankId] : (Object.keys(BANKS) as BankId[]);
  for (const id of candidates) {
    const raw: RawNotification = { packageName: BANKS[id].packageNames[0]!, title: '', text, postedAt: now };
    if (parseNotification(raw)) return importFromQueue(db, [raw], bankId ?? 'manual');
  }
  return 0;
}

function categoryHistory(db: Db) {
  return db
    .select({ description: transactions.description, categoryId: transactions.categoryId })
    .from(transactions)
    .where(isNull(transactions.deletedAt))
    .all()
    .flatMap((t) => (t.description && t.categoryId ? [{ merchant: t.description, categoryId: t.categoryId }] : []));
}

export async function listInbox(db: Db): Promise<InboxItem[]> {
  const rows = db
    .select()
    .from(notificationInbox)
    .where(and(eq(notificationInbox.status, 'new'), isNull(notificationInbox.deletedAt)))
    .orderBy(desc(notificationInbox.updatedAt))
    .all();
  const history = categoryHistory(db);
  return rows.map((r) => {
    const p = JSON.parse(r.parsed) as ParsedNotification;
    return {
      id: r.id, bankId: r.bankId as InboxItem['bankId'], kind: p.kind, amount: p.amount, date: p.date,
      possibleDuplicate: r.possibleDuplicate === 1,
      suggestedCategoryId: p.merchant ? suggestCategory(p.merchant, history) : null,
      ...(p.merchant ? { merchant: p.merchant } : {}),
      ...(p.method ? { method: p.method } : {}),
    };
  });
}

/** Cria o lançamento efetivado e liga a sugestão a ele. Apaga o texto original. */
export async function acceptInboxItem(
  db: Db, id: string, input: { accountId: string; categoryId?: string; cardId?: string },
): Promise<string> {
  const row = db.select().from(notificationInbox).where(eq(notificationInbox.id, id)).get();
  if (!row || row.status !== 'new') throw new Error('Esta sugestão já foi tratada');
  const p = JSON.parse(row.parsed) as ParsedNotification;
  // Compra no crédito entra pelo cartão (fatura certa) e não sai da conta antes de pagar a fatura.
  let cardFields: { cardId: string; invoiceRef: string } | undefined;
  if (p.kind === 'expense' && p.method === 'credit') {
    if (!input.cardId) throw new Error('Escolha o cartão desta compra no crédito');
    const card = db.select().from(cards).where(eq(cards.id, input.cardId)).get();
    if (!card) throw new Error('Cartão não encontrado');
    cardFields = {
      cardId: card.id,
      invoiceRef: invoiceFor(p.date, { closingDay: card.closingDay, dueDay: card.dueDay, limit: card.limitCents }).ref,
    };
  }
  const categoryId = input.categoryId ?? (p.merchant ? suggestCategory(p.merchant, categoryHistory(db)) : null) ?? undefined;
  const txId = newId();
  db.transaction((tx) => {
    tx.insert(transactions)
      .values({
        id: txId, deviceId: ensureDeviceId(db), kind: p.kind, status: 'effective', amount: p.amount, date: p.date,
        accountId: input.accountId, categoryId: categoryId ?? null, description: p.merchant ?? null, ...cardFields,
      })
      .run();
    tx.update(notificationInbox).set({ status: 'accepted', transactionId: txId, rawText: '' }).where(eq(notificationInbox.id, id)).run();
  });
  return txId;
}

export async function ignoreInboxItem(db: Db, id: string): Promise<void> {
  db.update(notificationInbox).set({ status: 'ignored', rawText: '' }).where(eq(notificationInbox.id, id)).run();
}

export async function inboxCount(db: Db): Promise<number> {
  return (await listInbox(db)).length;
}
