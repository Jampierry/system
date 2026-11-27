import Database from 'better-sqlite3';
import { drizzle } from 'drizzle-orm/better-sqlite3';
import { coreMigrations } from './migrations';
import { runMigrations } from './migrate';
import type { Db, Migration } from './types';

/** Banco em memória, já migrado. Só para testes. */
export function createTestDb(extraMigrations: Migration[] = []): Db {
  const db = drizzle(new Database(':memory:'));
  runMigrations(db, [...coreMigrations, ...extraMigrations]);
  return db;
}
