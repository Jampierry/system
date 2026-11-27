import { describe, it, expect } from 'vitest';
import { createTestDb } from '@lastro/core/test-db';
import { categories } from '@lastro/core';
import { ICON_NAMES, categoryColors } from '@lastro/ui/catalog';
import { applyImport, buildBackup } from '@lastro/core';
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

describe('ids fixos das categorias padrão', () => {
  it('cada categoria padrão tem um id estável e único', () => {
    const ids = defaultCategories().map((c) => c.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(ids).toContain('cat-default-mercado');
  });
  it('restaurar um backup em um aparelho que já rodou o seed não duplica categorias', async () => {
    const src = createTestDb();
    const dst = createTestDb();
    await seedCategories(src);
    await seedCategories(dst);
    await applyImport(dst, (await buildBackup(src)).json);
    expect(dst.select().from(categories).all()).toHaveLength(defaultCategories().length);
  });
  it('categoria padrão excluída pelo usuário não volta no próximo seed', async () => {
    const db = createTestDb();
    await seedCategories(db);
    const { softDelete } = await import('@lastro/core');
    softDelete(db, categories, 'cat-default-mercado');
    await seedCategories(db);
    const mercado = db.select().from(categories).all().filter((c) => c.id === 'cat-default-mercado');
    expect(mercado).toHaveLength(1);
    expect(mercado[0]?.deletedAt).not.toBeNull();
  });
});
