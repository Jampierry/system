import { eq, getTableColumns } from 'drizzle-orm';
import type { AnySQLiteTable } from 'drizzle-orm/sqlite-core';
import {
  accounts, attachments, budgets, cards, categories, goalContributions, goals, recurrences, settings, transactions,
} from './db/schema';
import type { Db } from './db/types';

/** Versão do formato do arquivo de backup. Suba ao mudar o formato e acrescente um passo em UPGRADE_STEPS. */
export const BACKUP_VERSION = 1;

const TABLES = { accounts, cards, categories, transactions, recurrences, budgets, goals, goalContributions, attachments, settings } as const;
type TableName = keyof typeof TABLES;
const NAMES = Object.keys(TABLES) as TableName[];

type Raw = Record<string, unknown>;
type BackupFile = { schemaVersion: number; tables: Record<string, Raw[]> } & Raw;
export type UpgradeSteps = Record<number, (data: Raw) => Raw>;

/** Passos que levam um arquivo da versão N para a N+1. Vazio enquanto existe só a versão 1. */
const UPGRADE_STEPS: UpgradeSteps = {};

export type ImportReport = { added: number; updated: number; skipped: number };

/** O identificador do aparelho é de cada celular e não viaja no backup. */
const keep = (name: TableName, row: Raw) => !(name === 'settings' && row.id === 'device_id');

export async function buildBackup(db: Db): Promise<{ json: string; attachmentPaths: string[] }> {
  const out: Record<string, Raw[]> = {};
  for (const name of NAMES) {
    const rows = db.select().from(TABLES[name] as AnySQLiteTable).all() as Raw[];
    out[name] = rows.filter((r) => keep(name, r));
  }
  const json = JSON.stringify({ schemaVersion: BACKUP_VERSION, exportedAt: new Date().toISOString(), tables: out });
  const attachmentPaths = (out.attachments ?? []).filter((a) => !a.deletedAt).map((a) => String(a.path));
  return { json, attachmentPaths };
}

/** Leva um arquivo antigo até a versão atual, passo a passo. */
export function upgradeBackup(data: BackupFile, steps: UpgradeSteps = UPGRADE_STEPS, target = BACKUP_VERSION): BackupFile {
  let cur = data;
  while (cur.schemaVersion < target) {
    const step = steps[cur.schemaVersion];
    if (!step) throw new Error(`Backup da versão ${cur.schemaVersion} não pode ser atualizado`);
    cur = { ...(step(cur) as BackupFile), schemaVersion: cur.schemaVersion + 1 };
  }
  return cur;
}

function parse(json: string): BackupFile {
  let data: unknown;
  try {
    data = JSON.parse(json);
  } catch {
    throw new Error('O arquivo não é um backup válido');
  }
  const d = data as Partial<BackupFile> | null;
  if (!d || typeof d !== 'object' || !Number.isInteger(d.schemaVersion) || (d.schemaVersion ?? 0) < 1) {
    throw new Error('O arquivo não é um backup válido');
  }
  if (d.schemaVersion! > BACKUP_VERSION) throw new Error('Este backup é de uma versão mais nova do app. Atualize o app.');
  if (!d.tables || typeof d.tables !== 'object') throw new Error('O backup não tem dados');
  return upgradeBackup(d as BackupFile);
}

const ISO_STAMP = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d+)?Z$/;
const ISO_DAY = /^\d{4}-\d{2}-\d{2}$/;
/** Campos de data: um valor torto venceria a comparação de `updatedAt` ou sumiria das consultas por mês. */
const FORMATS: Record<string, RegExp> = {
  updatedAt: ISO_STAMP, deletedAt: ISO_STAMP, date: ISO_DAY, start: ISO_DAY, end: ISO_DAY, deadline: ISO_DAY,
};

/** Confere tipos e campos obrigatórios e devolve só as colunas conhecidas. */
function cleanRow(name: TableName, row: unknown): Raw {
  if (!row || typeof row !== 'object') throw new Error(`Linha inválida em ${name}`);
  const r = row as Raw;
  const clean: Raw = {};
  for (const [key, col] of Object.entries(getTableColumns(TABLES[name]))) {
    const v = r[key];
    const required = key === 'id' || key === 'updatedAt' || key === 'deviceId' || (col.notNull && !col.hasDefault);
    if (v === undefined || v === null) {
      if (required) throw new Error(`Campo ${key} ausente em ${name}`);
      if (v === null) clean[key] = null;
      continue;
    }
    if (typeof v === 'string' && FORMATS[key] && !FORMATS[key]!.test(v)) throw new Error(`Campo ${key} com formato inválido em ${name}`);
    const type = col.dataType;
    if (type === 'number' && !Number.isInteger(v)) throw new Error(`Campo ${key} inválido em ${name}`);
    if (type === 'string' && typeof v !== 'string') throw new Error(`Campo ${key} inválido em ${name}`);
    if (col.enumValues && !(col.enumValues as readonly string[]).includes(v as string)) throw new Error(`Campo ${key} inválido em ${name}`);
    clean[key] = v;
  }
  return clean;
}

function merge(db: Db, json: string, apply: boolean, mapPath?: (p: string) => string): ImportReport {
  const data = parse(json);
  const prepared = NAMES.map((name) => {
    const rows = data.tables[name];
    if (rows !== undefined && !Array.isArray(rows)) throw new Error(`Tabela ${name} inválida`);
    return { name, rows: (rows ?? []).filter((r) => keep(name, r)).map((r) => cleanRow(name, r)) };
  });
  const report: ImportReport = { added: 0, updated: 0, skipped: 0 };
  const run = (tx: Db) => {
    for (const { name, rows } of prepared) {
      const table = TABLES[name] as unknown as AnySQLiteTable & { id: never };
      for (const row of rows) {
        if (name === 'attachments' && mapPath) row.path = mapPath(String(row.path));
        const existing = tx.select().from(table).where(eq(table.id, row.id as never)).get() as Raw | undefined;
        if (!existing) {
          report.added += 1;
          if (apply) tx.insert(table).values(row as never).run();
        } else if (String(existing.updatedAt) < String(row.updatedAt)) {
          report.updated += 1;
          if (apply) tx.update(table).set(row as never).where(eq(table.id, row.id as never)).run();
        } else report.skipped += 1;
      }
    }
  };
  if (apply) db.transaction((tx) => run(tx as unknown as Db));
  else run(db);
  return report;
}

/** O que mudaria ao importar, sem gravar. Valida o arquivo inteiro. */
export async function previewImport(db: Db, json: string): Promise<ImportReport> {
  return merge(db, json, false);
}

/** Mescla por id: o `updatedAt` mais recente vence. Tudo ou nada. */
export async function applyImport(db: Db, json: string, opts: { mapAttachmentPath?: (p: string) => string } = {}): Promise<ImportReport> {
  return merge(db, json, true, opts.mapAttachmentPath);
}
