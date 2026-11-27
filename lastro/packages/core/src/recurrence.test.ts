import { describe, it, expect } from 'vitest';
import { dueOccurrences, scopeTargets, type RecurrenceRule } from './recurrence';

const monthly = (start: string, end?: string): RecurrenceRule => ({ start, every: 'month', ...(end ? { end } : {}) });

describe('dueOccurrences', () => {
  it('regra mensal no dia 31 gera 28/fev e volta para 31/mar', () => {
    const out = dueOccurrences(monthly('2026-01-31'), '2026-02-10', ['2026-01-31']);
    expect(out).toEqual(['2026-02-28', '2026-03-31']);
  });
  it('chamar de novo com o resultado em existing não cria duplicatas', () => {
    const first = dueOccurrences(monthly('2026-01-15'), '2026-02-10', []);
    const second = dueOccurrences(monthly('2026-01-15'), '2026-02-10', first);
    expect(first).toEqual(['2026-01-15', '2026-02-15', '2026-03-15']);
    expect(second).toEqual([]);
  });
  it('respeita a data final da regra', () => {
    expect(dueOccurrences(monthly('2026-01-10', '2026-02-28'), '2026-02-01', [])).toEqual(['2026-01-10', '2026-02-10']);
  });
  it('não gera nada quando a regra começa depois do fim do mês seguinte', () => {
    expect(dueOccurrences(monthly('2027-01-10'), '2026-11-27', [])).toEqual([]);
  });
  it('regra semanal avança de 7 em 7 dias e para no fim do mês seguinte', () => {
    const out = dueOccurrences({ start: '2026-11-02', every: 'week' }, '2026-11-10', []);
    expect(out.slice(0, 3)).toEqual(['2026-11-02', '2026-11-09', '2026-11-16']);
    expect(out.every((d) => d <= '2026-12-31')).toBe(true);
    expect(out.at(-1)).toBe('2026-12-28');
  });
  it('virada de ano', () => {
    expect(dueOccurrences(monthly('2026-11-30'), '2026-12-15', ['2026-11-30'])).toEqual(['2026-12-30', '2027-01-30']);
  });
});

describe('scopeTargets', () => {
  const all = ['2026-01-10', '2026-02-10', '2026-03-10'];
  it('"this" devolve só a data escolhida', () => {
    expect(scopeTargets(all, '2026-02-10', 'this')).toEqual(['2026-02-10']);
  });
  it('"following" inclui a escolhida e as posteriores', () => {
    expect(scopeTargets(all, '2026-02-10', 'following')).toEqual(['2026-02-10', '2026-03-10']);
  });
});
