import { describe, it, expect } from 'vitest';
import { formatBRL, parseBRL, splitInstallments } from './money';

describe('formatBRL', () => {
  it('formata centavos em reais com espaço comum', () => {
    expect(formatBRL(1248000)).toBe('R$ 12.480,00');
  });
  it('formata valor negativo com sinal na frente', () => {
    expect(formatBRL(-18240)).toBe('-R$ 182,40');
  });
  it('formata menos de um real', () => {
    expect(formatBRL(99)).toBe('R$ 0,99');
  });
});

describe('parseBRL', () => {
  it('lê milhar e centavos', () => {
    expect(parseBRL('1.234,56')).toBe(123456);
  });
  it('lê com prefixo R$ sem espaço', () => {
    expect(parseBRL('R$1234,56')).toBe(123456);
  });
  it('lê menos de um real', () => {
    expect(parseBRL('R$ 0,99')).toBe(99);
  });
  it('lê reais inteiros', () => {
    expect(parseBRL('48')).toBe(4800);
  });
  it('lança erro em texto inválido', () => {
    expect(() => parseBRL('abc')).toThrow();
  });
});

describe('splitInstallments', () => {
  it('divide 100,00 em 3 com o resto na última parcela', () => {
    expect(splitInstallments(10000, 3)).toEqual([3333, 3333, 3334]);
  });
  it('a soma sempre é o total', () => {
    for (const [total, n] of [[10000, 3], [1, 3], [99999, 7], [12000, 12]] as const) {
      const parts = splitInstallments(total, n);
      expect(parts).toHaveLength(n);
      expect(parts.reduce((a, b) => a + b, 0)).toBe(total);
    }
  });
});
