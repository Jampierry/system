import { describe, it, expect } from 'vitest';
import { makeBackupZip, readBackupZip } from './archive';

describe('arquivo .zip do backup', () => {
  it('guarda o JSON e as fotos dos recibos e lê de volta', () => {
    const photo = new Uint8Array([1, 2, 3, 250]);
    const zip = makeBackupZip('{"schemaVersion":1}', { 'r1.jpg': photo });
    const out = readBackupZip(zip);
    expect(out.json).toBe('{"schemaVersion":1}');
    expect(Array.from(out.receipts['r1.jpg'] ?? [])).toEqual([1, 2, 3, 250]);
  });
  it('preserva acentos no JSON', () => {
    const out = readBackupZip(makeBackupZip('{"nome":"Salário à vista"}', {}));
    expect(out.json).toBe('{"nome":"Salário à vista"}');
  });
  it('rejeita arquivo que não é zip ou não tem backup.json', () => {
    expect(() => readBackupZip(new Uint8Array([1, 2, 3]))).toThrow();
    expect(() => readBackupZip(makeBackupZip('{}', {}).slice(0, 5))).toThrow();
  });
  it('ignora nomes de recibo com caminho perigoso ao ler', () => {
    const evil = makeBackupZip('{}', { '../../etc/passwd': new Uint8Array([9]), 'ok.jpg': new Uint8Array([1]) });
    expect(Object.keys(readBackupZip(evil).receipts)).toEqual(['ok.jpg']);
  });
});
