import { todayLocal, type ISODate } from '../dates';
import { parseBRL, type Cents } from '../money';
import { bankForPackage, type BankId } from './banks';

export type RawNotification = { packageName: string; title: string; text: string; postedAt: number };

export type ParsedNotification = {
  bankId: BankId;
  kind: 'expense' | 'income' | 'transfer';
  amount: Cents;
  merchant?: string;
  date: ISODate;
  method?: 'pix' | 'debit' | 'credit' | 'ted' | 'cash';
  /** Identifica a mesma notificação recebida duas vezes. */
  fingerprint: string;
};

/**
 * Notificações que não são transações: promoção, segurança, acesso, fatura e compra que não aconteceu.
 * Padrões específicos de propósito: "limite disponível", "cashback" e "código da transação" aparecem
 * dentro de notificações de compra de verdade e não podem descartá-las.
 */
const NOT_A_TRANSACTION = new RegExp(
  [
    'ganhe', 'oferta', 'aproveite', 'desconto', 'promo[cç][aã]o',
    'c[oó]digo de seguran[cç]a', 'seu c[oó]digo', 'c[oó]digo de verifica', 'token', 'senha',
    'novo acesso', 'acesso [àa] sua conta', 'login',
    'sua fatura (fechou|vence|est[aá])', 'fatura (fechou|fechada|dispon|vence|atrasad|paga)',
    'pagamento.{0,40}fatura', 'fatura.{0,40}pagamento',
    'negad[oa]', 'recusad[oa]', 'n[aã]o aprovad[oa]', 'cancelad[oa]',
  ].join('|'),
  'i',
);

// Número inteiro, com milhar (1.234,56), com vírgula (12,50) ou com ponto decimal (12.50). Nunca corta no meio.
const AMOUNT = /R\$\s*(\d{1,3}(?:\.\d{3})+(?:,\d{1,2})?|\d+,\d{1,2}|\d+\.\d{1,2}|\d+)(?![.,]?\d)/;
const INCOME = /voc[eê] recebeu|pix recebido|transfer[eê]ncia recebida|ted recebida|dep[oó]sito recebido|estorno|reembolso/i;
const EXPENSE = /pix enviado|voc[eê] enviou|transfer[eê]ncia enviada|ted enviada|compra|pagamento|saque|d[eé]bito em conta|boleto pago/i;

const clean = (s: string) => s.replace(/^[\s:,-]+|[\s.,]+$/g, '').trim();

function methodOf(t: string): ParsedNotification['method'] {
  if (/pix/i.test(t)) return 'pix';
  if (/saque/i.test(t)) return 'cash';
  if (/\bted\b/i.test(t)) return 'ted';
  if (/cr[eé]dito/i.test(t)) return 'credit';
  if (/d[eé]bito/i.test(t)) return 'debit';
  return undefined;
}

function merchantOf(rest: string, kind: 'expense' | 'income', method: ParsedNotification['method']): string | undefined {
  if (method === 'cash') return undefined;
  let m: RegExpExecArray | null;
  if (kind === 'income') m = /\bde\s+(.+)$/i.exec(rest);
  else if (method === 'pix' || method === 'ted') m = /\bpara\s+(.+)$/i.exec(rest);
  else m = /\b(?:em|no|na)\s+(.+?)(?=\s+(?:no|na)\s+cart[aã]o|\s+com final|\s+[àa]s\s+\d|[.]|$)/i.exec(rest);
  const value = m?.[1] ? clean(m[1]) : '';
  return value || undefined;
}

/** Interpreta uma notificação de banco. Devolve `null` quando não é uma transação. */
export function parseNotification(raw: RawNotification): ParsedNotification | null {
  const bankId = bankForPackage(raw.packageName);
  if (!bankId) return null;
  const text = `${raw.title}. ${raw.text}`;
  if (NOT_A_TRANSACTION.test(text)) return null;
  const found = AMOUNT.exec(text);
  if (!found?.[1]) return null;
  const digits = /^\d+\.\d{1,2}$/.test(found[1]) ? found[1].replace('.', ',') : found[1];
  const amount = parseBRL(digits);
  if (amount <= 0) return null;

  const kind = INCOME.test(text) ? 'income' : EXPENSE.test(text) ? 'expense' : null;
  if (!kind) return null;

  const method = methodOf(text);
  const rest = text.slice((found.index ?? 0) + found[0].length);
  const merchant = merchantOf(rest, kind, method);
  const date = todayLocal(new Date(raw.postedAt));
  const fingerprint = [bankId, kind, amount, Math.floor(raw.postedAt / 60000), (merchant ?? '').toLowerCase()].join('|');
  return { bankId, kind, amount, date, fingerprint, ...(merchant ? { merchant } : {}), ...(method ? { method } : {}) };
}
