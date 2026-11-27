import { addMonthsClamped, daysInMonth, type ISODate } from './dates';
import { splitInstallments, type Cents } from './money';

export type CardConfig = { closingDay: number; dueDay: number; limit: Cents };

export type Invoice = { ref: string; closesOn: ISODate; dueOn: ISODate };

const pad = (n: number) => String(n).padStart(2, '0');

function dayIn(ym: string, day: number): ISODate {
  return `${ym}-${pad(Math.min(day, daysInMonth(ym)))}`;
}

/**
 * Fatura de uma compra. `ref` é o mês (YYYY-MM) em que a fatura fecha.
 * Compra até o dia do fechamento entra na fatura do mês; depois, na seguinte.
 */
export function invoiceFor(purchase: ISODate, card: CardConfig): Invoice {
  const purchaseYm = purchase.slice(0, 7);
  const day = Number(purchase.slice(8, 10));
  const closesThisMonth = Math.min(card.closingDay, daysInMonth(purchaseYm));
  const ref = day <= closesThisMonth ? purchaseYm : addMonthsClamped(`${purchaseYm}-01`, 1).slice(0, 7);
  const dueYm = card.dueDay > card.closingDay ? ref : addMonthsClamped(`${ref}-01`, 1).slice(0, 7);
  return { ref, closesOn: dayIn(ref, card.closingDay), dueOn: dayIn(dueYm, card.dueDay) };
}

export type InstallmentInput = { total: Cents; n: number; purchase: ISODate; card: CardConfig };
export type Installment = { index: number; amount: Cents; date: ISODate; invoiceRef: string };

export function buildInstallments(input: InstallmentInput): Installment[] {
  const amounts = splitInstallments(input.total, input.n);
  // A fatura da primeira parcela define a sequência: uma parcela por fatura, mês a mês,
  // mesmo que a data da parcela seja ajustada ao fim de um mês curto.
  const first = invoiceFor(input.purchase, input.card).ref;
  return amounts.map((amount, i) => ({
    index: i + 1,
    amount,
    date: addMonthsClamped(input.purchase, i),
    invoiceRef: addMonthsClamped(`${first}-01`, i).slice(0, 7),
  }));
}

export function limitUsed(invoiceTotals: Cents[]): Cents {
  return invoiceTotals.reduce((sum, v) => sum + v, 0);
}

export type TransferDraft = {
  kind: 'transfer';
  amount: Cents;
  accountId: string;
  cardId: string;
  date: ISODate;
};

/** Pagar a fatura é uma transferência da conta para o cartão: não conta como despesa. */
export function planInvoicePayment(
  total: Cents,
  fromAccountId: string,
  cardId: string,
  paidOn: ISODate,
): TransferDraft {
  return { kind: 'transfer', amount: total, accountId: fromAccountId, cardId, date: paidOn };
}
