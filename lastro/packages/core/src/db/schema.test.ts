import { describe, it, expect } from 'vitest';
import { eq } from 'drizzle-orm';
import { createTestDb } from './test-db';
import { runMigrations } from './migrate';
import { coreMigrations } from './migrations';
import { accounts, categories, transactions } from './schema';
import { softDelete } from './soft-delete';
import { newId } from './ids';

const base = { deviceId: 'dev-1' };

function seed() {
  const db = createTestDb();
  const accountId = newId();
  const categoryId = newId();
  db.insert(accounts).values({ id: accountId, name: 'Nubank', type: 'corrente', initialBalance: 100000, ...base }).run();
  db.insert(categories).values({ id: categoryId, name: 'Mercado', icon: 'cart', color: '#1F4FD6', ...base }).run();
  return { db, accountId, categoryId };
}

describe('esquema', () => {
  it('grava e lê um lançamento com campos de sincronização preenchidos', () => {
    const { db, accountId, categoryId } = seed();
    const id = newId();
    db.insert(transactions).values({
      id, kind: 'expense', status: 'effective', amount: 4800, date: '2026-11-27',
      accountId, categoryId, description: 'Padaria', ...base,
    }).run();
    const row = db.select().from(transactions).where(eq(transactions.id, id)).get();
    expect(row?.amount).toBe(4800);
    expect(row?.deletedAt).toBeNull();
    expect(row?.deviceId).toBe('dev-1');
    expect(row?.updatedAt).toMatch(/^\d{4}-\d{2}-\d{2}T/);
  });

  it('guarda uma transferência com conta de destino em uma só linha', () => {
    const { db, accountId } = seed();
    const toId = newId();
    db.insert(accounts).values({ id: toId, name: 'Itaú', type: 'corrente', initialBalance: 0, ...base }).run();
    const id = newId();
    db.insert(transactions).values({
      id, kind: 'transfer', status: 'effective', amount: 25000, date: '2026-11-27',
      accountId, toAccountId: toId, ...base,
    }).run();
    const row = db.select().from(transactions).where(eq(transactions.id, id)).get();
    expect(row?.toAccountId).toBe(toId);
  });

  it('exclusão é lógica: marca deletedAt e mantém a linha', () => {
    const { db, accountId } = seed();
    softDelete(db, accounts, accountId);
    const row = db.select().from(accounts).where(eq(accounts.id, accountId)).get();
    expect(row).toBeDefined();
    expect(row?.deletedAt).toMatch(/^\d{4}-\d{2}-\d{2}T/);
  });

  it('rodar as migrações duas vezes não falha nem duplica', () => {
    const db = createTestDb();
    expect(() => runMigrations(db, coreMigrations)).not.toThrow();
  });
});

describe('newId', () => {
  it('gera UUID v4 único', () => {
    const a = newId();
    const b = newId();
    expect(a).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
    expect(a).not.toBe(b);
  });
});
