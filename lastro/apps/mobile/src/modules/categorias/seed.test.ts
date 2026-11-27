import { describe, it, expect } from 'vitest';
import { createTestDb } from '@lastro/core/test-db';
import { categories } from '@lastro/core';
import { ICON_NAMES, categoryColors } from '@lastro/ui/catalog';
import { defaultCategories, seedCategories } from './seed';

describe('defaultCategories', () => {
  const list = defaultCategories();
  it('não repete nomes', () => {
    expect(new Set(list.map((c) => c.name)).size).toBe(list.length);
  });
  it('todo ícone existe no conjunto de ícones do app', () => {
    for (const c of list) expect(ICON_NAMES).toContain(c.icon);
  });
  it('toda cor está na paleta Cobalto', () => {
    for (const c of list) expect(categoryColors).toContain(c.color);
  });
  it('tem categorias de despesa e de receita', () => {
    expect(list.some((c) => c.kind === 'expense')).toBe(true);
    expect(list.some((c) => c.kind === 'income')).toBe(true);
  });
});

describe('seedCategories', () => {
  it('cria as categorias padrão uma vez só', async () => {
    const db = createTestDb();
    await seedCategories(db);
    await seedCategories(db);
    expect(db.select().from(categories).all()).toHaveLength(defaultCategories().length);
  });
});
