import { describe, it, expect } from 'vitest';
import { createTestDb } from '@lastro/core/test-db';
import { createCategory, listCategories } from './service';

describe('categorias', () => {
  it('cria categoria com ícone e cor do catálogo', async () => {
    const db = createTestDb();
    await createCategory(db, { name: 'Pets', icon: 'heart', color: '#1F4FD6', kind: 'expense' });
    expect((await listCategories(db)).map((c) => c.name)).toEqual(['Pets']);
  });
  it('rejeita nome vazio, nome repetido, ícone e cor fora do catálogo', async () => {
    const db = createTestDb();
    await createCategory(db, { name: 'Pets', icon: 'heart', color: '#1F4FD6', kind: 'expense' });
    await expect(createCategory(db, { name: ' ', icon: 'heart', color: '#1F4FD6', kind: 'expense' })).rejects.toThrow();
    await expect(createCategory(db, { name: 'pets', icon: 'heart', color: '#1F4FD6', kind: 'expense' })).rejects.toThrow(/já existe/i);
    await expect(createCategory(db, { name: 'Outra', icon: 'rocket' as never, color: '#1F4FD6', kind: 'expense' })).rejects.toThrow();
    await expect(createCategory(db, { name: 'Outra', icon: 'heart', color: '#FF00FF', kind: 'expense' })).rejects.toThrow();
  });
});
