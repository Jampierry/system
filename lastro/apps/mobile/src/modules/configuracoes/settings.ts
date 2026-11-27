import { eq } from 'drizzle-orm';
import { ensureDeviceId, settings, type Db } from '@lastro/core';

export type Appearance = { mode: 'system' | 'light' | 'dark'; glass: boolean };
const MODES = ['system', 'light', 'dark'] as const;

function read(db: Db, key: string): string | undefined {
  return db.select().from(settings).where(eq(settings.id, key)).get()?.value;
}

function write(db: Db, key: string, value: string) {
  if (read(db, key) === undefined) db.insert(settings).values({ id: key, value, deviceId: ensureDeviceId(db) }).run();
  else db.update(settings).set({ value }).where(eq(settings.id, key)).run();
}

export async function getAppearance(db: Db): Promise<Appearance> {
  const mode = read(db, 'appearance_mode');
  return {
    mode: (MODES as readonly string[]).includes(mode ?? '') ? (mode as Appearance['mode']) : 'system',
    glass: read(db, 'appearance_glass') === '1',
  };
}

export async function setAppearance(db: Db, patch: Partial<Appearance>): Promise<void> {
  if (patch.mode !== undefined) {
    if (!(MODES as readonly string[]).includes(patch.mode)) throw new Error('Tema inválido');
    write(db, 'appearance_mode', patch.mode);
  }
  if (patch.glass !== undefined) write(db, 'appearance_glass', patch.glass ? '1' : '0');
}

export async function getBackupReminder(db: Db): Promise<boolean> {
  return read(db, 'backup_reminder') === '1';
}

export async function setBackupReminder(db: Db, on: boolean): Promise<void> {
  write(db, 'backup_reminder', on ? '1' : '0');
}
