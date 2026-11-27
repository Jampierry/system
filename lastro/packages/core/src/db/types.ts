import type { BaseSQLiteDatabase } from 'drizzle-orm/sqlite-core';

/** Banco síncrono do Drizzle: serve para expo-sqlite (app) e better-sqlite3 (testes). */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type Db = BaseSQLiteDatabase<'sync', any, any>;

/** Migração em SQL puro, aplicada uma vez por `id`. Cada módulo traz as suas. */
export type Migration = { id: string; up: string[] };
