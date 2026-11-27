import { sql } from 'drizzle-orm';
import type { Db, Migration } from './types';

/** Aplica, em ordem, as migrações que ainda não rodaram. Seguro de repetir. */
export function runMigrations(db: Db, migrations: Migration[]): void {
  db.run(sql`CREATE TABLE IF NOT EXISTS _migrations (id TEXT PRIMARY KEY NOT NULL, applied_at TEXT NOT NULL)`);
  const done = new Set(db.all<{ id: string }>(sql`SELECT id FROM _migrations`).map((r) => r.id));
  for (const m of migrations) {
    if (done.has(m.id)) continue;
    db.transaction((tx) => {
      for (const stmt of m.up) tx.run(sql.raw(stmt));
      tx.run(sql`INSERT INTO _migrations (id, applied_at) VALUES (${m.id}, ${new Date().toISOString()})`);
    });
  }
}
