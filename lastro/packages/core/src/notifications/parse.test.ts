import { describe, it, expect } from 'vitest';
import { parseNotification } from './parse';
import { BANKS } from './banks';
import { accepted, rejected, at } from './fixtures';

describe('parseNotification', () => {
  it.each(accepted.map((c) => [c.name, c] as const))('lê: %s', (_n, c) => {
    expect(parseNotification(c.raw)).toMatchObject(c.expected);
  });
  it.each(rejected.map((c) => [c.name, c] as const))('ignora: %s', (_n, c) => {
    expect(parseNotification(c.raw)).toBeNull();
  });
  it('a data vem do horário local do aparelho (23:30 ainda é o mesmo dia)', () => {
    const raw = { ...accepted[0]!.raw, postedAt: at(2026, 11, 27, 23, 30) };
    expect(parseNotification(raw)?.date).toBe('2026-11-27');
  });
});

describe('fingerprint', () => {
  const base = accepted[0]!.raw;
  it('a mesma notificação duas vezes gera o mesmo fingerprint', () => {
    expect(parseNotification(base)?.fingerprint).toBe(parseNotification({ ...base })?.fingerprint);
  });
  it('mesmo valor em dias diferentes gera fingerprint diferente', () => {
    const next = { ...base, postedAt: base.postedAt + 24 * 3600 * 1000 };
    expect(parseNotification(next)?.fingerprint).not.toBe(parseNotification(base)?.fingerprint);
  });
  it('mesmo valor e lugar em minutos diferentes são compras diferentes', () => {
    const later = { ...base, postedAt: base.postedAt + 5 * 60 * 1000 };
    expect(parseNotification(later)?.fingerprint).not.toBe(parseNotification(base)?.fingerprint);
  });
});

describe('BANKS', () => {
  it('lista os bancos iniciais, com os de desenvolvimento primeiro', () => {
    expect(Object.keys(BANKS).slice(0, 4)).toEqual(['inter', 'caixa', 'nubank', 'c6']);
    expect(Object.keys(BANKS)).toHaveLength(10);
  });
  it('todo banco tem nome e ao menos um pacote, ainda por confirmar na Play Store', () => {
    for (const b of Object.values(BANKS)) {
      expect(b.name.length).toBeGreaterThan(0);
      expect(b.packageNames.length).toBeGreaterThan(0);
      expect(b.verified).toBe(false);
    }
  });
});
