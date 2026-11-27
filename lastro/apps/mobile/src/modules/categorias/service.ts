import { isNull } from 'drizzle-orm';
import { categories, ensureDeviceId, newId, type Category, type Db } from '@lastro/core';
import { ICON_NAMES, categoryColors, type IconName } from '@lastro/ui/catalog';

export async function listCategories(db: Db): Promise<Category[]> {
  return db.select().from(categories).where(isNull(categories.deletedAt)).all();
}

export async function createCategory(
  db: Db,
  input: { name: string; icon: IconName; color: string; kind: 'expense' | 'income' | 'both' },
): Promise<string> {
  const name = input.name.trim();
  if (!name) throw new Error('Dê um nome à categoria');
  if (!(ICON_NAMES as readonly string[]).includes(input.icon)) throw new Error('Ícone inválido');
  if (!(categoryColors as readonly string[]).includes(input.color)) throw new Error('Cor fora da paleta');
  if ((await listCategories(db)).some((c) => c.name.toLowerCase() === name.toLowerCase())) throw new Error('Já existe uma categoria com esse nome');
  const id = newId();
  db.insert(categories).values({ id, deviceId: ensureDeviceId(db), name, icon: input.icon, color: input.color, kind: input.kind }).run();
  return id;
}
