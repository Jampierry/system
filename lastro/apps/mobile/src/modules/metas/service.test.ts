import { describe, it, expect } from 'vitest';
import { createTestDb } from '@lastro/core/test-db';
import { addContribution, createGoal, listGoals } from './service';

describe('metas', () => {
  it('soma os aportes manuais e calcula o percentual', async () => {
    const db = createTestDb();
    const id = await createGoal(db, { name: 'Reserva de emergência', target: 1000000, deadline: '2027-06-30' });
    await addContribution(db, id, 200000, '2026-11-01');
    await addContribution(db, id, 300000, '2026-11-20');
    const [g] = await listGoals(db);
    expect(g).toMatchObject({ name: 'Reserva de emergência', saved: 500000, pct: 50, targetCents: 1000000 });
  });
  it('rejeita meta sem valor-alvo e aporte zero', async () => {
    const db = createTestDb();
    await expect(createGoal(db, { name: 'X', target: 0 })).rejects.toThrow();
    const id = await createGoal(db, { name: 'Viagem', target: 500000 });
    await expect(addContribution(db, id, 0, '2026-11-01')).rejects.toThrow();
  });
});
