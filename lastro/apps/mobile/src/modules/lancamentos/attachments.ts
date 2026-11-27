import { and, eq, isNull } from 'drizzle-orm';
import { attachments, ensureDeviceId, newId, type Db } from '@lastro/core';

export async function addAttachment(db: Db, transactionId: string, path: string): Promise<string> {
  const id = newId();
  db.insert(attachments).values({ id, deviceId: ensureDeviceId(db), transactionId, path }).run();
  return id;
}

export async function listAttachments(db: Db, transactionId: string) {
  return db.select().from(attachments).where(and(eq(attachments.transactionId, transactionId), isNull(attachments.deletedAt))).all();
}
