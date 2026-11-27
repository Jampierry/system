import { and, eq, isNull } from 'drizzle-orm';
import {
  addMonthsClamped, buildInstallments, cards, ensureDeviceId, invoiceFor, newId, planInvoicePayment, todayLocal,
  transactions, type Card, type Cents, type Db, type ISODate, type Tx,
} from '@lastro/core';

export type CardPurchase = {
  cardId: string;
  /** Conta que vai pagar a fatura. A compra não sai dela até a fatura ser paga. */
  accountId: string;
  total: Cents;
  installments: number;
  purchase: ISODate;
  categoryId?: string;
  description?: string;
};

function loadCard(db: Db, cardId: string): Card {
  const card = db.select().from(cards).where(and(eq(cards.id, cardId), isNull(cards.deletedAt))).get();
  if (!card) throw new Error('Cartão não encontrado');
  return card;
}

const cfg = (c: Card) => ({ closingDay: c.closingDay, dueDay: c.dueDay, limit: c.limitCents });

const cardRows = (db: Db, cardId: string): Tx[] =>
  db.select().from(transactions).where(and(eq(transactions.cardId, cardId), isNull(transactions.deletedAt))).all();

/** Cria um lançamento por parcela, cada um na própria data e fatura. Tudo ou nada. */
export async function addCardPurchase(db: Db, input: CardPurchase): Promise<string[]> {
  const card = loadCard(db, input.cardId);
  const parts = buildInstallments({ total: input.total, n: input.installments, purchase: input.purchase, card: cfg(card) });
  if (parts.some((p) => p.amount <= 0)) throw new Error('Valor pequeno demais para dividir em tantas parcelas');
  const groupId = newId();
  const deviceId = ensureDeviceId(db);
  const base = input.description?.trim() || (parts.length > 1 ? 'Compra' : undefined);
  const ids: string[] = [];
  db.transaction((tx) => {
    for (const p of parts) {
      const id = newId();
      ids.push(id);
      tx.insert(transactions)
        .values({
          id, deviceId, kind: 'expense', status: 'effective', amount: p.amount, date: p.date,
          accountId: input.accountId, cardId: input.cardId, invoiceRef: p.invoiceRef, groupId,
          categoryId: input.categoryId ?? null,
          description: parts.length > 1 ? `${base} ${p.index}/${parts.length}` : (base ?? null),
        })
        .run();
    }
  });
  return ids;
}

export type InvoiceSummary = {
  card: Card; ref: string; closesOn: ISODate; dueOn: ISODate;
  total: Cents; paid: Cents; remaining: Cents; status: 'open' | 'closed' | 'paid';
};

export async function invoiceSummary(
  db: Db, cardId: string, ref: string, today: ISODate = todayLocal(new Date()),
): Promise<InvoiceSummary> {
  const card = loadCard(db, cardId);
  const rows = cardRows(db, cardId).filter((r) => r.invoiceRef === ref);
  const total = rows.filter((r) => r.kind === 'expense').reduce((s, r) => s + r.amount, 0);
  const paid = rows.filter((r) => r.kind === 'transfer').reduce((s, r) => s + r.amount, 0);
  const remaining = Math.max(0, total - paid);
  const { closesOn, dueOn } = invoiceFor(`${ref}-01`, cfg(card));
  const status = total > 0 && remaining === 0 ? 'paid' : today > closesOn ? 'closed' : 'open';
  return { card, ref, closesOn, dueOn, total, paid, remaining, status };
}

export async function invoiceItems(db: Db, cardId: string, ref: string): Promise<Tx[]> {
  return cardRows(db, cardId)
    .filter((r) => r.invoiceRef === ref && r.kind === 'expense')
    .sort((a, b) => b.date.localeCompare(a.date));
}

/** Paga o que falta da fatura, como transferência da conta para o cartão (nunca despesa). */
export async function payInvoice(db: Db, cardId: string, ref: string, fromAccountId: string, paidOn: ISODate): Promise<void> {
  const s = await invoiceSummary(db, cardId, ref, paidOn);
  if (s.total === 0) throw new Error('Esta fatura não tem compras');
  if (s.remaining === 0) throw new Error('Esta fatura já foi paga');
  const draft = planInvoicePayment(s.remaining, fromAccountId, cardId, paidOn);
  db.insert(transactions)
    .values({ id: newId(), deviceId: ensureDeviceId(db), ...draft, status: 'effective', invoiceRef: ref })
    .run();
}

/** Limite em uso: tudo que foi comprado no cartão menos tudo que já foi pago. */
export async function cardLimitUsed(db: Db, cardId: string): Promise<Cents> {
  return cardRows(db, cardId).reduce((s, r) => s + (r.kind === 'expense' ? r.amount : r.kind === 'transfer' ? -r.amount : 0), 0);
}

export async function invoiceHistory(
  db: Db, cardId: string, endRef: string, months = 6,
): Promise<Array<{ ref: string; total: Cents }>> {
  const rows = cardRows(db, cardId).filter((r) => r.kind === 'expense');
  const out: Array<{ ref: string; total: Cents }> = [];
  for (let k = months - 1; k >= 0; k--) {
    const ref = addMonthsClamped(`${endRef}-01`, -k).slice(0, 7);
    out.push({ ref, total: rows.filter((r) => r.invoiceRef === ref).reduce((s, r) => s + r.amount, 0) });
  }
  return out;
}
