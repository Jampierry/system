import { index, integer, sqliteTable, text } from 'drizzle-orm/sqlite-core';

const now = () => new Date().toISOString();

/** Campos que toda tabela tem, para a sincronização futura. */
export const syncColumns = () => ({
  id: text('id').primaryKey(),
  updatedAt: text('updated_at').notNull().$defaultFn(now).$onUpdateFn(now),
  deletedAt: text('deleted_at'),
  deviceId: text('device_id').notNull(),
});

export const accounts = sqliteTable('accounts', {
  ...syncColumns(),
  name: text('name').notNull(),
  type: text('type', { enum: ['corrente', 'carteira', 'poupanca'] }).notNull(),
  initialBalance: integer('initial_balance').notNull().default(0),
});

export const cards = sqliteTable('cards', {
  ...syncColumns(),
  name: text('name').notNull(),
  closingDay: integer('closing_day').notNull(),
  dueDay: integer('due_day').notNull(),
  limitCents: integer('limit_cents').notNull().default(0),
});

export const categories = sqliteTable('categories', {
  ...syncColumns(),
  name: text('name').notNull(),
  icon: text('icon').notNull(),
  color: text('color').notNull(),
  kind: text('kind', { enum: ['expense', 'income', 'both'] }).notNull().default('both'),
});

export const transactions = sqliteTable(
  'transactions',
  {
    ...syncColumns(),
    kind: text('kind', { enum: ['expense', 'income', 'transfer'] }).notNull(),
    status: text('status', { enum: ['effective', 'pending'] }).notNull().default('effective'),
    amount: integer('amount').notNull(),
    date: text('date').notNull(),
    accountId: text('account_id').notNull(),
    /** Destino de uma transferência: outra conta. Pagar fatura usa `cardId`. */
    toAccountId: text('to_account_id'),
    cardId: text('card_id'),
    invoiceRef: text('invoice_ref'),
    categoryId: text('category_id'),
    description: text('description'),
    /** Liga as parcelas de uma mesma compra. */
    groupId: text('group_id'),
    recurrenceId: text('recurrence_id'),
  },
  (t) => [index('transactions_date_idx').on(t.date), index('transactions_account_idx').on(t.accountId)],
);

export const recurrences = sqliteTable('recurrences', {
  ...syncColumns(),
  kind: text('kind', { enum: ['expense', 'income'] }).notNull(),
  amount: integer('amount').notNull(),
  description: text('description'),
  accountId: text('account_id').notNull(),
  categoryId: text('category_id'),
  every: text('every', { enum: ['month', 'week'] }).notNull(),
  start: text('start').notNull(),
  end: text('end'),
});

export const budgets = sqliteTable('budgets', {
  ...syncColumns(),
  categoryId: text('category_id').notNull(),
  limitCents: integer('limit_cents').notNull(),
});

export const goals = sqliteTable('goals', {
  ...syncColumns(),
  name: text('name').notNull(),
  targetCents: integer('target_cents').notNull(),
  deadline: text('deadline'),
});

export const goalContributions = sqliteTable('goal_contributions', {
  ...syncColumns(),
  goalId: text('goal_id').notNull(),
  amount: integer('amount').notNull(),
  date: text('date').notNull(),
});

export const attachments = sqliteTable('attachments', {
  ...syncColumns(),
  transactionId: text('transaction_id').notNull(),
  path: text('path').notNull(),
});

export const settings = sqliteTable('settings', {
  ...syncColumns(),
  value: text('value').notNull(),
});

export type Account = typeof accounts.$inferSelect;
export type Card = typeof cards.$inferSelect;
export type Category = typeof categories.$inferSelect;
export type Tx = typeof transactions.$inferSelect;
export type NewTx = typeof transactions.$inferInsert;
export type Recurrence = typeof recurrences.$inferSelect;
export type Budget = typeof budgets.$inferSelect;
export type Goal = typeof goals.$inferSelect;
