import { describe, it, expect } from 'vitest';
import { addMonthsClamped, daysInMonth, todayLocal } from './dates';

describe('addMonthsClamped', () => {
  it('limita o dia ao fim de fevereiro', () => {
    expect(addMonthsClamped('2026-01-31', 1)).toBe('2026-02-28');
  });
  it('respeita ano bissexto', () => {
    expect(addMonthsClamped('2028-01-31', 1)).toBe('2028-02-29');
  });
  it('vira o ano', () => {
    expect(addMonthsClamped('2026-11-15', 3)).toBe('2027-02-15');
  });
  it('aceita meses negativos', () => {
    expect(addMonthsClamped('2026-03-31', -1)).toBe('2026-02-28');
  });
});

describe('daysInMonth', () => {
  it('conta dias do mês', () => {
    expect(daysInMonth('2026-02')).toBe(28);
    expect(daysInMonth('2028-02')).toBe(29);
    expect(daysInMonth('2026-11')).toBe(30);
  });
});

describe('todayLocal', () => {
  it('usa a data local do aparelho, sem converter para UTC', () => {
    // 23:30 local: em UTC já seria outro dia em fusos a oeste de Greenwich
    expect(todayLocal(new Date(2026, 10, 27, 23, 30))).toBe('2026-11-27');
    expect(todayLocal(new Date(2026, 10, 28, 0, 15))).toBe('2026-11-28');
  });
});
