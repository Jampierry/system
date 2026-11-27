import { addMonthsClamped, daysInMonth, type ISODate } from './dates';

export type RecurrenceRule = { start: ISODate; every: 'month' | 'week'; end?: ISODate };

function addDays(d: ISODate, n: number): ISODate {
  const [y, m, day] = d.split('-').map(Number) as [number, number, number];
  return new Date(Date.UTC(y, m - 1, day + n)).toISOString().slice(0, 10);
}

/**
 * Datas que já deviam ter virado lançamento: da data inicial até o fim do mês seguinte
 * a `today`, sem repetir as que já existem. Mensal ancora no dia inicial (31/jan, 28/fev, 31/mar).
 */
export function dueOccurrences(rule: RecurrenceRule, today: ISODate, existing: ISODate[]): ISODate[] {
  const nextYm = addMonthsClamped(`${today.slice(0, 7)}-01`, 1).slice(0, 7);
  const limit: ISODate = `${nextYm}-${String(daysInMonth(nextYm)).padStart(2, '0')}`;
  const have = new Set(existing);
  const out: ISODate[] = [];
  for (let k = 0; ; k++) {
    const d = rule.every === 'month' ? addMonthsClamped(rule.start, k) : addDays(rule.start, 7 * k);
    if (d > limit || (rule.end && d > rule.end)) break;
    if (!have.has(d)) out.push(d);
  }
  return out;
}

/** Quais ocorrências uma edição ou exclusão atinge: só a escolhida, ou ela e as seguintes. */
export function scopeTargets(all: ISODate[], chosen: ISODate, scope: 'this' | 'following'): ISODate[] {
  const sorted = [...all].sort();
  return scope === 'this' ? sorted.filter((d) => d === chosen) : sorted.filter((d) => d >= chosen);
}
