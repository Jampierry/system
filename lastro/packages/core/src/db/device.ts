import { eq } from 'drizzle-orm';
import { newId } from './ids';
import { settings } from './schema';
import type { Db } from './types';

const KEY = 'device_id';

/** Identificador deste aparelho, usado em `deviceId` de toda linha. Criado uma vez. */
export function ensureDeviceId(db: Db): string {
  const row = db.select().from(settings).where(eq(settings.id, KEY)).get();
  if (row) return row.value;
  const value = newId();
  db.insert(settings).values({ id: KEY, value, deviceId: value }).run();
  return value;
}
