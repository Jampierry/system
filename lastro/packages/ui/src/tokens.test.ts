import { describe, it, expect } from 'vitest';
import { contrast, tokens, radius, bar, layout, fonts } from './tokens';

describe('contrast', () => {
  it('preto sobre branco é 21 e igual sobre igual é 1', () => {
    expect(contrast('#000000', '#FFFFFF')).toBeCloseTo(21, 0);
    expect(contrast('#336699', '#336699')).toBeCloseTo(1, 5);
  });
});

describe.each([['light'], ['dark']] as const)('paleta %s', (mode) => {
  const p = tokens[mode];
  const pairs: Array<[string, string, string]> = [
    ['texto sobre o fundo', p.text, p.bg],
    ['texto sobre a superfície', p.text, p.surface],
    ['texto secundário sobre a superfície', p.textSecondary, p.surface],
    ['texto secundário sobre o fundo', p.textSecondary, p.bg],
    ['texto do cartão de saldo sobre o cartão', p.heroOn, p.hero],
    ['texto apagado do cartão de saldo sobre o cartão', p.heroMuted, p.hero],
    ['receita do cartão de saldo sobre o cartão', p.heroIncome, p.hero],
    ['despesa do cartão de saldo sobre o cartão', p.heroExpense, p.hero],
    ['texto do botão sobre o destaque', p.accentOn, p.accent],
    ['destaque como texto sobre a superfície', p.accent, p.surface],
    ['receita sobre a superfície', p.income, p.surface],
    ['despesa sobre a superfície', p.expense, p.surface],
    ['receita sobre o fundo', p.income, p.bg],
    ['despesa sobre o fundo', p.expense, p.bg],
  ];
  it.each(pairs)('%s tem contraste de pelo menos 4,5', (_name, fg, bg) => {
    expect(contrast(fg, bg)).toBeGreaterThanOrEqual(4.5);
  });
});

describe('valores da especificação', () => {
  it('usa as cores exatas do Cobalto', () => {
    expect(tokens.light).toMatchObject({
      bg: '#F1F4FA', surface: '#FFFFFF', line: '#DCE3F0', text: '#121A2B',
      textSecondary: '#505C75', accent: '#1F4FD6', hero: '#1B3FA8', income: '#0B6B57', expense: '#B3402A',
    });
    expect(tokens.dark).toMatchObject({
      bg: '#0B101B', surface: '#131A2A', line: '#222B42', text: '#E6EBF7',
      textSecondary: '#97A2BC', accent: '#86A6FF', hero: '#1A2D6B', income: '#6FD3B1', expense: '#F0917C',
    });
  });
  it('cantos de 16, barra de 8, alvo de toque de 44 e fonte Manrope', () => {
    expect(radius.card).toBe(16);
    expect(bar.height).toBe(8);
    expect(layout.minTouch).toBe(44);
    expect(fonts.regular).toMatch(/Manrope/);
  });
});
