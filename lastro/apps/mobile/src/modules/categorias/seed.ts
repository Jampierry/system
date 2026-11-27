import { categories, ensureDeviceId, newId, type Db } from '@lastro/core';
import type { IconName } from '@lastro/ui/catalog';

export type DefaultCategory = { name: string; icon: IconName; color: string; kind: 'expense' | 'income' };

/** Categorias de partida. Ícones de linha e cores da paleta Cobalto; sem subcategorias. */
export function defaultCategories(): DefaultCategory[] {
  return [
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
}

/** Cria as categorias padrão só quando a tabela nunca teve nenhuma. */
export async function seedCategories(db: Db): Promise<void> {
  if (db.select().from(categories).limit(1).all().length > 0) return;
  const deviceId = ensureDeviceId(db);
  for (const c of defaultCategories()) db.insert(categories).values({ id: newId(), deviceId, ...c }).run();
}
