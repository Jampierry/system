import { describe, it, expect } from 'vitest';
import { createTestDb } from '@lastro/core/test-db';
import { transactions, type RawNotification } from '@lastro/core';
import { accountBalance } from '@lastro/core';
import { createAccount, createCard } from '../contas/service';
import { createTransaction } from '../lancamentos/service';
import { notificacoesMigrations } from './schema';
import { acceptInboxItem, ignoreInboxItem, importFromQueue, importFromText, listInbox } from './service';

const at = (d: number, hh = 9, mm = 0) => new Date(2026, 10, d, hh, mm).getTime();
const NU = 'com.nu.production';
const compra = (over: Partial<RawNotification> = {}): RawNotification => ({
  packageName: NU, title: 'Compra aprovada', text: 'Compra de R$ 48,90 APROVADA em PADARIA CENTRAL no cartão de crédito.', postedAt: at(27), ...over,
});

async function setup() {
  const db = createTestDb(notificacoesMigrations);
  const accountId = await createAccount(db, { name: 'Nubank', type: 'corrente', initialBalance: 0 });
  return { db, accountId };
}

describe('importar da fila', () => {
  it('cria uma sugestão por notificação de transação e ignora o resto', async () => {
    const { db } = await setup();
    const n = await importFromQueue(db, [
      compra(),
      { packageName: NU, title: 'Oferta', text: 'Ganhe R$ 50 de cashback', postedAt: at(27) },
      { packageName: 'com.exemplo.jogo', title: 'Compra', text: 'Compra de R$ 9,90 em LOJA', postedAt: at(27) },
    ]);
    expect(n).toBe(1);
    const [item] = await listInbox(db);
    expect(item).toMatchObject({ bankId: 'nubank', kind: 'expense', amount: 4890, merchant: 'PADARIA CENTRAL', date: '2026-11-27', possibleDuplicate: false });
  });
  it('a mesma notificação duas vezes cria uma só sugestão', async () => {
    const { db } = await setup();
    expect(await importFromQueue(db, [compra(), compra()])).toBe(1);
    expect(await importFromQueue(db, [compra()])).toBe(0);
    expect(await listInbox(db)).toHaveLength(1);
  });
  it('marca possível duplicata quando já existe lançamento com mesmo valor e dia', async () => {
    const { db, accountId } = await setup();
    await createTransaction(db, { kind: 'expense', amount: 4890, date: '2026-11-27', accountId, description: 'Padaria' });
    await importFromQueue(db, [compra()]);
    expect((await listInbox(db))[0]?.possibleDuplicate).toBe(true);
  });
  it('valor igual em outro dia não é duplicata', async () => {
    const { db, accountId } = await setup();
    await createTransaction(db, { kind: 'expense', amount: 4890, date: '2026-11-20', accountId });
    await importFromQueue(db, [compra()]);
    expect((await listInbox(db))[0]?.possibleDuplicate).toBe(false);
  });
});

describe('aceitar e ignorar', () => {
  it('aceitar cria o lançamento efetivado, liga a sugestão e apaga o texto original', async () => {
    const { db, accountId } = await setup();
    await importFromQueue(db, [compra({ title: 'Compra no débito', text: 'Compra no débito de R$ 48,90 em PADARIA CENTRAL.' })]);
    const [item] = await listInbox(db);
    const txId = await acceptInboxItem(db, item!.id, { accountId });
    const tx = db.select().from(transactions).get();
    expect(tx).toMatchObject({ id: txId, kind: 'expense', status: 'effective', amount: 4890, date: '2026-11-27', accountId, description: 'PADARIA CENTRAL' });
    expect(await listInbox(db)).toEqual([]);
    await expect(acceptInboxItem(db, item!.id, { accountId })).rejects.toThrow();
  });
  it('ignorar não cria lançamento', async () => {
    const { db } = await setup();
    await importFromQueue(db, [compra()]);
    const [item] = await listInbox(db);
    await ignoreInboxItem(db, item!.id);
    expect(db.select().from(transactions).all()).toHaveLength(0);
    expect(await listInbox(db)).toEqual([]);
  });
  it('uma sugestão ignorada não volta quando a mesma notificação chega de novo', async () => {
    const { db } = await setup();
    await importFromQueue(db, [compra()]);
    await ignoreInboxItem(db, (await listInbox(db))[0]!.id);
    expect(await importFromQueue(db, [compra()])).toBe(0);
  });
  it('sugere a categoria pelo histórico de lançamentos aceitos', async () => {
    const { db, accountId } = await setup();
    const { categories } = await import('@lastro/core');
    db.insert(categories).values({ id: 'cat-rest', name: 'Restaurantes', icon: 'utensils', color: '#1F4FD6', deviceId: 'd' }).run();
    await createTransaction(db, { kind: 'expense', amount: 3000, date: '2026-11-10', accountId, categoryId: 'cat-rest', description: 'PADARIA CENTRAL' });
    await importFromQueue(db, [compra()]);
    expect((await listInbox(db))[0]?.suggestedCategoryId).toBe('cat-rest');
  });
});

describe('compra no crédito vem pelo cartão, não pela conta', () => {
  it('aceitar compra no crédito sem escolher o cartão é recusado', async () => {
    const { db, accountId } = await setup();
    await importFromQueue(db, [compra()]);
    const [item] = await listInbox(db);
    expect(item?.method).toBe('credit');
    await expect(acceptInboxItem(db, item!.id, { accountId })).rejects.toThrow(/cart[aã]o/i);
    expect(db.select().from(transactions).all()).toHaveLength(0);
  });
  it('com o cartão, cria a compra na fatura certa e o saldo da conta não muda', async () => {
    const { db, accountId } = await setup();
    const cardId = await createCard(db, { name: 'Nubank', closingDay: 3, dueDay: 10, limit: 600000 });
    await importFromQueue(db, [compra()]);
    const [item] = await listInbox(db);
    await acceptInboxItem(db, item!.id, { accountId, cardId });
    const tx = db.select().from(transactions).get();
    expect(tx).toMatchObject({ cardId, invoiceRef: '2026-12', amount: 4890, kind: 'expense' });
    expect(accountBalance(0, db.select().from(transactions).all(), accountId)).toBe(0);
  });
});

describe('texto colado (iOS e quando a captura está desligada)', () => {
  it('Pix recebido colado vira uma sugestão de receita', async () => {
    const { db } = await setup();
    const n = await importFromText(db, 'Você recebeu um Pix de R$ 150,00 de ANA LIMA.', undefined, at(27, 10));
    expect(n).toBe(1);
    expect((await listInbox(db))[0]).toMatchObject({ kind: 'income', amount: 15000, merchant: 'ANA LIMA', date: '2026-11-27' });
  });
  it('texto que não é transação não cria nada', async () => {
    const { db } = await setup();
    expect(await importFromText(db, 'Ganhe R$ 50 de cashback', 'nubank', at(27))).toBe(0);
    expect(await importFromText(db, '', undefined, at(27))).toBe(0);
  });
});
