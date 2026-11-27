import { eq } from 'drizzle-orm';
import type { AnySQLiteTable } from 'drizzle-orm/sqlite-core';
import type { Db } from './types';

type SyncTable = AnySQLiteTable & {
  id: unknown;
  deletedAt: unknown;
  updatedAt: unknown;
};

/** Marca a linha como excluída em vez de apagar (necessário para sincronizar). */
export function softDelete(db: Db, table: SyncTable, id: string): void {
  const t = table as unknown as { id: never; deletedAt: never; updatedAt: never };
  const stamp = new Date().toISOString();
  db.update(table)
    .set({ deletedAt: stamp, updatedAt: stamp } as never)
    .where(eq(t.id, id))
    .run();
}
