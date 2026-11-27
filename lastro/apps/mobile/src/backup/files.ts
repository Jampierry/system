import { Directory, File, Paths } from 'expo-file-system';
import * as DocumentPicker from 'expo-document-picker';
import * as Sharing from 'expo-sharing';
import {
  applyImport, buildBackup, exportTransactionsCsv, newId, previewImport, todayLocal,
  type Db, type ImportReport,
} from '@lastro/core';
import { makeBackupZip, readBackupZip } from './archive';

const receiptsDir = () => new Directory(Paths.document, 'receipts');

function ensureReceiptsDir(): Directory {
  const dir = receiptsDir();
  if (!dir.exists) dir.create();
  return dir;
}

/** Copia a foto escolhida para a pasta do app e devolve o caminho final. */
export function saveReceipt(sourceUri: string): string {
  const dest = new File(ensureReceiptsDir(), `${newId()}.jpg`);
  new File(sourceUri).copy(dest);
  return dest.uri;
}

async function share(file: File, mimeType: string, dialogTitle: string) {
  await Sharing.shareAsync(file.uri, { mimeType, dialogTitle });
}

/** Gera o .zip (JSON + recibos) e abre o menu de compartilhar do sistema. */
export async function exportBackup(db: Db): Promise<void> {
  const { json, attachmentPaths } = await buildBackup(db);
  const receipts: Record<string, Uint8Array> = {};
  for (const p of attachmentPaths) {
    const f = new File(p);
    if (f.exists) receipts[f.name] = new Uint8Array(await f.arrayBuffer());
  }
  const out = new File(Paths.cache, `backup-${todayLocal(new Date())}.zip`);
  out.create({ overwrite: true });
  out.write(makeBackupZip(json, receipts));
  await share(out, 'application/zip', 'Salvar backup');
}

export async function exportCsv(db: Db): Promise<void> {
  const csv = await exportTransactionsCsv(db);
  const out = new File(Paths.cache, `lancamentos-${todayLocal(new Date())}.csv`);
  out.create({ overwrite: true });
  out.write(`﻿${csv}`);
  await share(out, 'text/csv', 'Salvar lançamentos');
}

export type PickedBackup = { report: ImportReport; apply: () => Promise<ImportReport> };

/** Escolhe um backup, valida o arquivo inteiro e devolve a prévia. Só grava quando `apply()` é chamado. */
export async function pickBackup(db: Db): Promise<PickedBackup | null> {
  const res = await DocumentPicker.getDocumentAsync({ type: '*/*', copyToCacheDirectory: true });
  const asset = res.canceled ? undefined : res.assets[0];
  if (!asset) return null;
  const { json, receipts } = readBackupZip(new Uint8Array(await new File(asset.uri).arrayBuffer()));
  const report = await previewImport(db, json);
  return {
    report,
    apply: async () => {
      const dir = ensureReceiptsDir();
      for (const [name, bytes] of Object.entries(receipts)) {
        const f = new File(dir, name);
        f.create({ overwrite: true });
        f.write(bytes);
      }
      return applyImport(db, json, { mapAttachmentPath: (p) => new File(dir, p.split('/').pop() ?? p).uri });
    },
  };
}
