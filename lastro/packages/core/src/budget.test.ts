import { describe, it, expect } from 'vitest';
import { budgetStatus, goalProgress } from './budget';

describe('budgetStatus', () => {
  it('abaixo de 90% é ok', () => {
    expect(budgetStatus(8900, 10000)).toEqual({ pct: 89, level: 'ok' });
  });
  it('a partir de 90% é near', () => {
    expect(budgetStatus(9000, 10000).level).toBe('near');
    expect(budgetStatus(10000, 10000).level).toBe('near');
  });
  it('acima do limite é over', () => {
    expect(budgetStatus(10001, 10000).level).toBe('over');
  });
  it('limite zero: sem gasto é ok, com gasto é over', () => {
    expect(budgetStatus(0, 0).level).toBe('ok');
    expect(budgetStatus(100, 0).level).toBe('over');
  });
});

describe('goalProgress', () => {
  it('soma os aportes e calcula o percentual', () => {
    expect(goalProgress(100000, [20000, 30000])).toEqual({ saved: 50000, pct: 50 });
  });
  it('meta sem valor-alvo tem 0%', () => {
    expect(goalProgress(0, [100])).toEqual({ saved: 100, pct: 0 });
  });
});
