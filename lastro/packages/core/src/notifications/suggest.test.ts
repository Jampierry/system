import { describe, it, expect } from 'vitest';
import { suggestCategory } from './suggest';

const history = [
  { merchant: 'PADARIA CENTRAL CENTRO', categoryId: 'restaurantes' },
  { merchant: 'Padaria Central', categoryId: 'restaurantes' },
  { merchant: 'MERCADO EXTRA 0432', categoryId: 'mercado' },
  { merchant: 'UBER *TRIP', categoryId: 'transporte' },
];

describe('suggestCategory', () => {
  it('sugere a categoria mais usada para estabelecimentos parecidos', () => {
    expect(suggestCategory('PADARIA CENTRAL', history)).toBe('restaurantes');
    expect(suggestCategory('Mercado Extra 0099', history)).toBe('mercado');
  });
  it('ignora acentos, maiúsculas, números e pontuação', () => {
    expect(suggestCategory('uber trip', history)).toBe('transporte');
  });
  it('devolve null sem histórico ou sem semelhança', () => {
    expect(suggestCategory('LOJA NOVA', history)).toBeNull();
    expect(suggestCategory('PADARIA CENTRAL', [])).toBeNull();
    expect(suggestCategory('', history)).toBeNull();
  });
  it('em caso de empate vence a categoria com mais compras parecidas', () => {
    const h = [
      { merchant: 'Posto Shell', categoryId: 'transporte' },
      { merchant: 'Posto Shell Centro', categoryId: 'transporte' },
      { merchant: 'Posto Shell', categoryId: 'mercado' },
    ];
    expect(suggestCategory('Posto Shell', h)).toBe('transporte');
  });
});
