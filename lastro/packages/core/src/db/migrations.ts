import type { Migration } from './types';

const SYNC = `id TEXT PRIMARY KEY NOT NULL,
  updated_at TEXT NOT NULL,
  deleted_at TEXT,
  device_id TEXT NOT NULL`;

/** Tabelas do núcleo. Cada módulo acrescenta as suas próprias migrações. */
export const coreMigrations: Migration[] = [
  {
    id: 'core-0001-base',
    up: [
      `CREATE TABLE accounts (${SYNC}, name TEXT NOT NULL, type TEXT NOT NULL, initial_balance INTEGER NOT NULL DEFAULT 0)`,
      `CREATE TABLE cards (${SYNC}, name TEXT NOT NULL, closing_day INTEGER NOT NULL, due_day INTEGER NOT NULL, limit_cents INTEGER NOT NULL DEFAULT 0)`,
      `CREATE TABLE categories (${SYNC}, name TEXT NOT NULL, icon TEXT NOT NULL, color TEXT NOT NULL, kind TEXT NOT NULL DEFAULT 'both')`,
      `CREATE TABLE transactions (${SYNC}, kind TEXT NOT NULL, status TEXT NOT NULL DEFAULT 'effective', amount INTEGER NOT NULL, date TEXT NOT NULL, account_id TEXT NOT NULL, to_account_id TEXT, card_id TEXT, invoice_ref TEXT, category_id TEXT, description TEXT, group_id TEXT, recurrence_id TEXT)`,
      `CREATE INDEX transactions_date_idx ON transactions (date)`,
      `CREATE INDEX transactions_account_idx ON transactions (account_id)`,
      `CREATE TABLE recurrences (${SYNC}, kind TEXT NOT NULL, amount INTEGER NOT NULL, description TEXT, account_id TEXT NOT NULL, category_id TEXT, every TEXT NOT NULL, start TEXT NOT NULL, "end" TEXT)`,
      `CREATE TABLE budgets (${SYNC}, category_id TEXT NOT NULL, limit_cents INTEGER NOT NULL)`,
      `CREATE TABLE goals (${SYNC}, name TEXT NOT NULL, target_cents INTEGER NOT NULL, deadline TEXT)`,
      `CREATE TABLE goal_contributions (${SYNC}, goal_id TEXT NOT NULL, amount INTEGER NOT NULL, date TEXT NOT NULL)`,
      `CREATE TABLE attachments (${SYNC}, transaction_id TEXT NOT NULL, path TEXT NOT NULL)`,
      `CREATE TABLE settings (${SYNC}, value TEXT NOT NULL)`,
    ],
  },
];
