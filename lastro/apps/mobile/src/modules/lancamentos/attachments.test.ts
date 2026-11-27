import { describe, it, expect } from 'vitest';
import { createTestDb } from '@lastro/core/test-db';
import { createAccount } from '../contas/service';
import { createTransaction } from './service';
import { addAttachment, listAttachments } from './attachments';

describe('recibos', () => {
  it('guarda só o caminho do recibo ligado ao lançamento', async () => {
    const db = createTestDb();
    const accountId = await createAccount(db, { name: 'Nubank', type: 'corrente', initialBalance: 0 });
    const txId = await createTransaction(db, { kind: 'expense', amount: 4890, date: '2026-11-27', accountId });
    await addAttachment(db, txId, 'file:///docs/receipts/abc.jpg');
    expect((await listAttachments(db, txId)).map((a) => a.path)).toEqual(['file:///docs/receipts/abc.jpg']);
    expect(await listAttachments(db, 'outro')).toEqual([]);
  });
});
