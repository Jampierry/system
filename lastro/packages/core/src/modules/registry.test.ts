import { describe, it, expect } from 'vitest';
import { registerModules, type ModuleDefinition } from './registry';

const mod = (over: Partial<ModuleDefinition> & { id: string }): ModuleDefinition => ({
  title: over.id,
  routeDir: over.id,
  migrations: [],
  ...over,
});

describe('registerModules', () => {
  it('devolve as abas ordenadas por order', () => {
    const r = registerModules([
      mod({ id: 'cartoes', tab: { icon: 'card', order: 4 } }),
      mod({ id: 'inicio', tab: { icon: 'home', order: 1 } }),
      mod({ id: 'lancamentos', tab: { icon: 'list', order: 2 } }),
    ]);
    expect(r.tabs().map((m) => m.id)).toEqual(['inicio', 'lancamentos', 'cartoes']);
  });

  it('lança erro se dois módulos têm o mesmo id', () => {
    expect(() => registerModules([mod({ id: 'a' }), mod({ id: 'a' })])).toThrow(/duplicado/i);
  });

  it('módulo "em breve" não aparece nas abas mas aparece em all()', () => {
    const r = registerModules([
      mod({ id: 'inicio', tab: { icon: 'home', order: 1 } }),
      mod({ id: 'investimentos', comingSoon: true, tab: { icon: 'chart', order: 9 } }),
    ]);
    expect(r.tabs().map((m) => m.id)).toEqual(['inicio']);
    expect(r.all().map((m) => m.id)).toEqual(['inicio', 'investimentos']);
  });

  it('junta as migrações na ordem de registro', () => {
    const r = registerModules([
      mod({ id: 'a', migrations: [{ id: 'a-1', up: ['SELECT 1'] }] }),
      mod({ id: 'b', migrations: [{ id: 'b-1', up: ['SELECT 1'] }, { id: 'b-2', up: ['SELECT 1'] }] }),
    ]);
    expect(r.migrations().map((m) => m.id)).toEqual(['a-1', 'b-1', 'b-2']);
  });
});
