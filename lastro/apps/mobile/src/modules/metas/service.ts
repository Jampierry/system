import { isNull } from 'drizzle-orm';
import { ensureDeviceId, goalContributions, goalProgress, goals, newId, type Cents, type Db, type Goal, type ISODate } from '@lastro/core';

export async function createGoal(db: Db, input: { name: string; target: Cents; deadline?: ISODate }): Promise<string> {
  if (!input.name.trim()) throw new Error('Dê um nome à meta');
  if (!Number.isInteger(input.target) || input.target <= 0) throw new Error('O valor-alvo deve ser maior que zero');
  const id = newId();
  db.insert(goals).values({ id, deviceId: ensureDeviceId(db), name: input.name.trim(), targetCents: input.target, deadline: input.deadline ?? null }).run();
  return id;
}

export async function addContribution(db: Db, goalId: string, amount: Cents, date: ISODate): Promise<void> {
  if (!Number.isInteger(amount) || amount <= 0) throw new Error('O aporte deve ser maior que zero');
  db.insert(goalContributions).values({ id: newId(), deviceId: ensureDeviceId(db), goalId, amount, date }).run();
}

export type GoalWithProgress = Goal & { saved: Cents; pct: number };

export async function listGoals(db: Db): Promise<GoalWithProgress[]> {
  const rows = db.select().from(goals).where(isNull(goals.deletedAt)).all();
  const contribs = db.select().from(goalContributions).where(isNull(goalContributions.deletedAt)).all();
  return rows.map((g) => ({
    ...g,
    ...goalProgress(g.targetCents, contribs.filter((c) => c.goalId === g.id).map((c) => c.amount)),
  }));
}
