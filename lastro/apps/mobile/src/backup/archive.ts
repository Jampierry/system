import { strFromU8, strToU8, unzipSync, zipSync } from 'fflate';

const JSON_NAME = 'backup.json';
const DIR = 'receipts/';

/** Monta o .zip do backup: o JSON e, em receipts/, as fotos dos recibos. */
export function makeBackupZip(json: string, receipts: Record<string, Uint8Array>): Uint8Array {
  const files: Record<string, Uint8Array> = { [JSON_NAME]: strToU8(json) };
  for (const [name, bytes] of Object.entries(receipts)) files[`${DIR}${name}`] = bytes;
  return zipSync(files, { level: 0 });
}

/** Nome de arquivo simples: sem pastas e sem "..", para nunca escrever fora da pasta de recibos. */
const safeName = (n: string) => n.length > 0 && !n.includes('/') && !n.includes('\\') && n !== '..' && n !== '.';

export function readBackupZip(zip: Uint8Array): { json: string; receipts: Record<string, Uint8Array> } {
  let files: Record<string, Uint8Array>;
  try {
    files = unzipSync(zip);
  } catch {
    throw new Error('O arquivo não é um backup válido');
  }
  const jsonBytes = files[JSON_NAME];
  if (!jsonBytes) throw new Error('O arquivo não tem o backup.json');
  const receipts: Record<string, Uint8Array> = {};
  for (const [path, bytes] of Object.entries(files)) {
    if (!path.startsWith(DIR)) continue;
    const name = path.slice(DIR.length);
    if (safeName(name)) receipts[name] = bytes;
  }
  return { json: strFromU8(jsonBytes), receipts };
}
