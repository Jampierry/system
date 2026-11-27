import { describe, it, expect } from 'vitest';
import { createTestDb } from '@lastro/core/test-db';
import { getAppearance, setAppearance } from './settings';

describe('aparência', () => {
  it('padrão é tema do sistema e vidro desligado', async () => {
    expect(await getAppearance(createTestDb())).toEqual({ mode: 'system', glass: false });
  });
  it('grava e lê o tema e o interruptor de vidro', async () => {
    const db = createTestDb();
    await setAppearance(db, { mode: 'dark' });
    await setAppearance(db, { glass: true });
    expect(await getAppearance(db)).toEqual({ mode: 'dark', glass: true });
  });
  it('valor inválido salvo volta ao padrão', async () => {
    const db = createTestDb();
    await setAppearance(db, { mode: 'dark' });
    await expect(setAppearance(db, { mode: 'neon' as never })).rejects.toThrow();
    expect((await getAppearance(db)).mode).toBe('dark');
  });
});

describe('lembrete de backup', () => {
  it('começa desligado e guarda a escolha', async () => {
    const { getBackupReminder, setBackupReminder } = await import('./settings');
    const db = createTestDb();
    expect(await getBackupReminder(db)).toBe(false);
    await setBackupReminder(db, true);
    expect(await getBackupReminder(db)).toBe(true);
  });
});
