import { integer, sqliteTable, text } from 'drizzle-orm/sqlite-core';
import { syncColumns, type Migration } from '@lastro/core';

/** Sugestões de lançamento vindas de notificações de bancos, esperando aceitar ou ignorar. */
export const notificationInbox = sqliteTable('notification_inbox', {
  ...syncColumns(),
  fingerprint: text('fingerprint').notNull(),
  /** Banco, ou 'manual' quando o texto foi colado sem escolher banco. */
  bankId: text('bank_id').notNull(),
  /** ParsedNotification em JSON. */
  parsed: text('parsed').notNull(),
  /** Texto original. Apagado quando a sugestão é aceita ou ignorada. */
  rawText: text('raw_text').notNull(),
  status: text('status', { enum: ['new', 'accepted', 'ignored'] }).notNull().default('new'),
  transactionId: text('transaction_id'),
  possibleDuplicate: integer('possible_duplicate').notNull().default(0),
});

export const notificacoesMigrations: Migration[] = [
  {
    id: 'notificacoes-0001-inbox',
    up: [
      `CREATE TABLE notification_inbox (
        id TEXT PRIMARY KEY NOT NULL, updated_at TEXT NOT NULL, deleted_at TEXT, device_id TEXT NOT NULL,
        fingerprint TEXT NOT NULL, bank_id TEXT NOT NULL, parsed TEXT NOT NULL, raw_text TEXT NOT NULL,
        status TEXT NOT NULL DEFAULT 'new', transaction_id TEXT, possible_duplicate INTEGER NOT NULL DEFAULT 0)`,
      `CREATE UNIQUE INDEX notification_inbox_fingerprint_idx ON notification_inbox (fingerprint)`,
    ],
  },
];
