import type { ISODate } from '@lastro/core';

const MONTHS = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];

/** '2026-11' vira 'Nov 2026'. */
export function monthLabel(ym: string): string {
  const [y, m] = ym.split('-');
  return `${MONTHS[Number(m) - 1]} ${y}`;
}

/** '2026-11-27' vira '27 NOV'; o dia de hoje vira 'HOJE · 27 NOV'. */
export function dayLabel(d: ISODate, today: ISODate): string {
  const base = `${Number(d.slice(8, 10))} ${MONTHS[Number(d.slice(5, 7)) - 1]?.toUpperCase()}`;
  return d === today ? `HOJE · ${base}` : base;
}

export function shiftMonth(ym: string, delta: number): string {
  const [y, m] = ym.split('-').map(Number) as [number, number];
  const total = y * 12 + (m - 1) + delta;
  const ny = Math.floor(total / 12);
  return `${ny}-${String(total - ny * 12 + 1).padStart(2, '0')}`;
}
