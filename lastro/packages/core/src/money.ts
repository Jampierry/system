/** Dinheiro sempre em centavos inteiros. */
export type Cents = number;

export function formatBRL(c: Cents): string {
  const abs = Math.abs(c);
  const reais = String(Math.floor(abs / 100)).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  const centavos = String(abs % 100).padStart(2, '0');
  return `${c < 0 ? '-' : ''}R$ ${reais},${centavos}`;
}

const BRL_PATTERN = /^(-?)(\d{1,3}(?:\.\d{3})+|\d+)(?:,(\d{1,2}))?$/;

export function parseBRL(text: string): Cents {
  const cleaned = text.trim().replace(/^(-?)\s*R\$\s*/, '$1').replace(/\s+/g, '');
  const m = BRL_PATTERN.exec(cleaned);
  if (!m) throw new Error(`Valor inválido: "${text}"`);
  const [, sign, intPart, frac = ''] = m;
  const reais = Number((intPart ?? '').replace(/\./g, ''));
  const centavos = Number(frac.padEnd(2, '0'));
  const total = reais * 100 + centavos;
  return sign === '-' ? -total : total;
}

/** Divide em n parcelas; o resto de centavos vai para a última. */
export function splitInstallments(total: Cents, n: number): Cents[] {
  if (!Number.isInteger(n) || n < 1) throw new Error('Número de parcelas inválido');
  const base = Math.floor(total / n);
  const parts = Array<Cents>(n).fill(base);
  parts[n - 1] = base + (total - base * n);
  return parts;
}
