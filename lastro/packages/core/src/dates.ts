/** Data local no formato YYYY-MM-DD, sem hora e sem fuso. */
export type ISODate = string;

const pad = (n: number) => String(n).padStart(2, '0');

export function daysInMonth(ym: string): number {
  const [y, m] = ym.split('-').map(Number) as [number, number];
  return new Date(Date.UTC(y, m, 0)).getUTCDate();
}

export function addMonthsClamped(d: ISODate, n: number): ISODate {
  const [y, m, day] = d.split('-').map(Number) as [number, number, number];
  const total = y * 12 + (m - 1) + n;
  const ny = Math.floor(total / 12);
  const nm = total - ny * 12 + 1;
  const ym = `${ny}-${pad(nm)}`;
  return `${ym}-${pad(Math.min(day, daysInMonth(ym)))}`;
}

export function todayLocal(now: Date): ISODate {
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}
