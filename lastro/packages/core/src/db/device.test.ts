import { describe, it, expect } from 'vitest';
import { createTestDb } from './test-db';
import { ensureDeviceId } from './device';

describe('ensureDeviceId', () => {
  it('cria o identificador do aparelho na primeira chamada e reaproveita nas seguintes', () => {
    const db = createTestDb();
    const a = ensureDeviceId(db);
    const b = ensureDeviceId(db);
    expect(a).toMatch(/^[0-9a-f-]{36}$/);
    expect(b).toBe(a);
  });
  it('cada banco tem o seu', () => {
    expect(ensureDeviceId(createTestDb())).not.toBe(ensureDeviceId(createTestDb()));
  });
});
