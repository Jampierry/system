import { describe, it, expect } from 'vitest';
import { eq } from 'drizzle-orm';
import { createTestDb } from './db/test-db';
import { accounts, attachments, categories, settings, transactions, goals, goalContributions } from './db/schema';
import { ensureDeviceId } from './db/device';
import { applyImport, buildBackup, previewImport, upgradeBackup, BACKUP_VERSION } from './backup';
import { exportTransactionsCsv } from './csv';

function populate() {
  const db = createTestDb();
  const d = ensureDeviceId(db);
  db.insert(accounts).values({ id: 'a1', name: 'Nubank', type: 'corrente', initialBalance: 1000, deviceId: d, updatedAt: '2026-11-01T10:00:00.000Z' }).run();
  db.insert(categories).values({ id: 'c1', name: 'Mercado', icon: 'cart', color: '#1F4FD6', deviceId: d, updatedAt: '2026-11-01T10:00:00.000Z' }).run();
  db.insert(transactions).values({ id: 't1', kind: 'expense', amount: 4890, date: '2026-11-27', accountId: 'a1', categoryId: 'c1', description: 'Padaria', deviceId: d, updatedAt: '2026-11-27T10:00:00.000Z' }).run();
  db.insert(transactions).values({ id: 't2', kind: 'income', amount: 100, date: '2026-11-28', accountId: 'a1', deviceId: d, updatedAt: '2026-11-28T10:00:00.000Z', deletedAt: '2026-11-29T10:00:00.000Z' }).run();
  db.insert(attachments).values({ id: 'r1', transactionId: 't1', path: '/data/receipts/r1.jpg', deviceId: d, updatedAt: '2026-11-27T10:00:00.000Z' }).run();
  return db;
}
const rows = (db: ReturnType<typeof createTestDb>) => db.select().from(transactions).all().sort((a, b) => a.id.localeCompare(b.id));

describe('exportar e importar', () => {
  it('exportar e importar em um banco vazio devolve os mesmos dados, inclusive os excluídos', async () => {
    const src = populate();
    const { json } = await buildBackup(src);
    const dst = createTestDb();
    const report = await applyImport(dst, json);
    expect(rows(dst)).toEqual(rows(src));
    expect(dst.select().from(accounts).all()).toEqual(src.select().from(accounts).all());
    expect(report.added).toBeGreaterThanOrEqual(5);
  });
  it('lista os caminhos dos recibos', async () => {
    const { attachmentPaths } = await buildBackup(populate());
    expect(attachmentPaths).toEqual(['/data/receipts/r1.jpg']);
  });
  it('não leva o identificador do aparelho', async () => {
    const { json } = await buildBackup(populate());
    expect(JSON.parse(json).tables.settings.some((s: { id: string }) => s.id === 'device_id')).toBe(false);
  });
  it('importar duas vezes o mesmo arquivo não duplica nada', async () => {
    const { json } = await buildBackup(populate());
    const dst = createTestDb();
    await applyImport(dst, json);
    const again = await applyImport(dst, json);
    expect(again).toMatchObject({ added: 0, updated: 0 });
    expect(rows(dst)).toHaveLength(2);
  });
  it('um registro local mais novo não é sobrescrito; um mais antigo é atualizado', async () => {
    const { json } = await buildBackup(populate());
    const dst = createTestDb();
    const d = ensureDeviceId(dst);
    dst.insert(transactions).values({ id: 't1', kind: 'expense', amount: 9999, date: '2026-11-27', accountId: 'a1', deviceId: d, updatedAt: '2026-12-01T00:00:00.000Z' }).run();
    dst.insert(transactions).values({ id: 't2', kind: 'income', amount: 1, date: '2026-11-28', accountId: 'a1', deviceId: d, updatedAt: '2026-01-01T00:00:00.000Z' }).run();
    const report = await applyImport(dst, json);
    expect(dst.select().from(transactions).where(eq(transactions.id, 't1')).get()?.amount).toBe(9999);
    expect(dst.select().from(transactions).where(eq(transactions.id, 't2')).get()?.amount).toBe(100);
    expect(report.updated).toBe(1);
  });
  it('prévia conta o que mudaria sem gravar nada', async () => {
    const { json } = await buildBackup(populate());
    const dst = createTestDb();
    const p = await previewImport(dst, json);
    expect(p.added).toBeGreaterThan(0);
    expect(dst.select().from(accounts).all()).toHaveLength(0);
  });
  it('aplica o mapa de caminho dos recibos ao importar', async () => {
    const { json } = await buildBackup(populate());
    const dst = createTestDb();
    await applyImport(dst, json, { mapAttachmentPath: (p) => p.replace('/data/', '/novo/') });
    expect(dst.select().from(attachments).get()?.path).toBe('/novo/receipts/r1.jpg');
  });
});

describe('arquivo ruim não altera nada', () => {
  const cases: Array<[string, string]> = [
    ['texto que não é JSON', 'isto não é json'],
    ['sem schemaVersion', JSON.stringify({ tables: {} })],
    ['versão do futuro', JSON.stringify({ schemaVersion: BACKUP_VERSION + 5, tables: {} })],
    ['tabelas ausentes', JSON.stringify({ schemaVersion: 1 })],
  ];
  it.each(cases)('%s lança erro', async (_n, text) => {
    const db = populate();
    const before = rows(db).length;
    await expect(applyImport(db, text)).rejects.toThrow();
    expect(rows(db)).toHaveLength(before);
  });
  it('uma linha inválida no meio desfaz tudo (nada é gravado)', async () => {
    const { json } = await buildBackup(populate());
    const broken = JSON.parse(json);
    broken.tables.transactions[1].amount = 'abc';
    const dst = createTestDb();
    await expect(applyImport(dst, JSON.stringify(broken))).rejects.toThrow();
    expect(dst.select().from(accounts).all()).toHaveLength(0);
    expect(dst.select().from(transactions).all()).toHaveLength(0);
  });
});

describe('datas inválidas no arquivo', () => {
  const bad: Array<[string, (b: any) => void]> = [
    ['updatedAt que não é data', (b) => { b.tables.transactions[0].updatedAt = 'zzz'; }],
    ['data do lançamento fora do formato', (b) => { b.tables.transactions[0].date = '27/11/2026'; }],
    ['deletedAt que não é data', (b) => { b.tables.transactions[1].deletedAt = 'ontem'; }],
  ];
  it.each(bad)('%s lança erro e não altera nada', async (_n, mutate) => {
    const { json } = await buildBackup(populate());
    const broken = JSON.parse(json);
    mutate(broken);
    const dst = createTestDb();
    await expect(applyImport(dst, JSON.stringify(broken))).rejects.toThrow();
    expect(dst.select().from(accounts).all()).toHaveLength(0);
  });
});

describe('versões antigas', () => {
  it('um arquivo schemaVersion 1 continua importável', async () => {
    const { json } = await buildBackup(populate());
    const v1 = { ...JSON.parse(json), schemaVersion: 1 };
    const dst = createTestDb();
    await expect(applyImport(dst, JSON.stringify(v1))).resolves.toBeDefined();
  });
  it('a cadeia de atualização aplica os passos em ordem', () => {
    const steps = {
      1: (d: Record<string, unknown>) => ({ ...d, a: 1 }),
      2: (d: Record<string, unknown>) => ({ ...d, b: (d.a as number) + 1 }),
    };
    const out = upgradeBackup({ schemaVersion: 1, tables: {} }, steps, 3);
    expect(out).toMatchObject({ schemaVersion: 3, a: 1, b: 2 });
  });
});

describe('CSV', () => {
  it('exporta lançamentos com valores em reais e separador ponto e vírgula', async () => {
    const csv = await exportTransactionsCsv(populate());
    const lines = csv.trim().split('\n');
    expect(lines[0]).toBe('data;tipo;valor;conta;categoria;descricao;status');
    expect(lines[1]).toBe('2026-11-27;despesa;-48,90;Nubank;Mercado;Padaria;efetivado');
    expect(lines).toHaveLength(2);
  });
  it('neutraliza texto que o Excel leria como fórmula e escapa aspas e quebras', async () => {
    const db = populate();
    db.insert(transactions).values({ id: 't3', kind: 'expense', amount: 100, date: '2026-11-30', accountId: 'a1', description: '=HYPERLINK("x";"y")', deviceId: 'd' }).run();
    db.insert(transactions).values({ id: 't4', kind: 'expense', amount: 100, date: '2026-12-01', accountId: 'a1', description: 'linha\ncom "aspas"', deviceId: 'd' }).run();
    const csv = await exportTransactionsCsv(db);
    expect(csv).toContain(`"'=HYPERLINK(""x"";""y"")"`);
    expect(csv).toContain('"linha\ncom ""aspas"""');
  });
});
