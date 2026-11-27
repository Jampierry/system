import { categories, ensureDeviceId, type Db } from '@lastro/core';
import type { IconName } from '@lastro/ui/catalog';

export type DefaultCategory = { id: string; name: string; icon: IconName; color: string; kind: 'expense' | 'income' };

/** Categorias de partida. Ícones de linha e cores da paleta Cobalto; sem subcategorias. */
const slug = (n: string) => n.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

/** Ids fixos: o mesmo em todo aparelho, para um backup restaurado não duplicar as categorias. */
export function defaultCategories(): DefaultCategory[] {
  return base.map((c) => ({ ...c, id: `cat-default-${slug(c.name)}` }));
}

const base: Array<Omit<DefaultCategory, 'id'>> = [
    { name: 'Moradia', icon: 'home', color: '#1F4FD6', kind: 'expense' },
    { name: 'Mercado', icon: 'cart', color: '#6F8FEA', kind: 'expense' },
    { name: 'Transporte', icon: 'car', color: '#3A55A8', kind: 'expense' },
    { name: 'Saúde', icon: 'heart', color: '#5C7FE0', kind: 'expense' },
    { name: 'Lazer', icon: 'play', color: '#86A6FF', kind: 'expense' },
    { name: 'Restaurantes', icon: 'utensils', color: '#A9B2C6', kind: 'expense' },
    { name: 'Educação', icon: 'book', color: '#4A5470', kind: 'expense' },
    { name: 'Assinaturas', icon: 'repeat', color: '#B7C8F5', kind: 'expense' },
    { name: 'Presentes', icon: 'gift', color: '#6F8FEA', kind: 'expense' },
    { name: 'Salário', icon: 'briefcase', color: '#1F4FD6', kind: 'income' },
    { name: 'Rendimentos', icon: 'chart', color: '#5C7FE0', kind: 'income' },
];

/** Cria as categorias padrão que ainda não existem (por id). Uma excluída pelo usuário não volta. */
export async function seedCategories(db: Db): Promise<void> {
  const deviceId = ensureDeviceId(db);
  const have = new Set(db.select({ id: categories.id }).from(categories).all().map((r) => r.id));
  for (const c of defaultCategories()) if (!have.has(c.id)) db.insert(categories).values({ deviceId, ...c }).run();
}
