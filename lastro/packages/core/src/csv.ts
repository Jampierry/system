import { and, asc, isNull } from 'drizzle-orm';
import { accounts, categories, transactions } from './db/schema';
import type { Db } from './db/types';

const KIND = { expense: 'despesa', income: 'receita', transfer: 'transferencia' } as const;
const STATUS = { effective: 'efetivado', pending: 'pendente' } as const;

/** Texto livre: neutraliza o que o Excel leria como fórmula e escapa ; " e quebras de linha. */
function text(v: string | null | undefined): string {
  let s = v ?? '';
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  return /[;"\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

function reais(cents: number): string {
  const abs = Math.abs(cents);
  return `${cents < 0 ? '-' : ''}${Math.floor(abs / 100)},${String(abs % 100).padStart(2, '0')}`;
}

/** Lançamentos em CSV para planilha brasileira: separador ';' e vírgula decimal. */
export async function exportTransactionsCsv(db: Db): Promise<string> {
  const rows = db.select().from(transactions).where(and(isNull(transactions.deletedAt))).orderBy(asc(transactions.date), asc(transactions.id)).all();
  const accs = new Map(db.select().from(accounts).all().map((a) => [a.id, a.name]));
  const cats = new Map(db.select().from(categories).all().map((c) => [c.id, c.name]));
  const lines = ['data;tipo;valor;conta;categoria;descricao;status'];
  for (const t of rows) {
    const signed = t.kind === 'expense' ? -t.amount : t.amount;
    lines.push(
      [t.date, KIND[t.kind], reais(signed), text(accs.get(t.accountId)), text(t.categoryId ? cats.get(t.categoryId) : ''), text(t.description), STATUS[t.status]].join(';'),
    );
  }
  return `${lines.join('\n')}\n`;
}
