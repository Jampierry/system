import type { Db, Migration } from '../db/types';

/** Nome do ícone de linha; a interface mapeia o nome para o desenho. */
export type IconName = string;

export type ModuleDefinition = {
  id: string;
  title: string;
  tab?: { icon: IconName; order: number };
  /** Pasta das rotas do módulo dentro do app. */
  routeDir: string;
  migrations: Migration[];
  seed?: (db: Db) => Promise<void>;
  /** Módulo reservado: aparece em "Mais" com aviso, sem aba. */
  comingSoon?: boolean;
};

export type Registry = {
  all(): ModuleDefinition[];
  tabs(): ModuleDefinition[];
  migrations(): Migration[];
  get(id: string): ModuleDefinition | undefined;
};

export function registerModules(defs: ModuleDefinition[]): Registry {
  const seen = new Set<string>();
  for (const d of defs) {
    if (seen.has(d.id)) throw new Error(`Módulo duplicado: ${d.id}`);
    seen.add(d.id);
  }
  const list = [...defs];
  return {
    all: () => [...list],
    tabs: () =>
      list
        .filter((m) => m.tab && !m.comingSoon)
        .sort((a, b) => (a.tab?.order ?? 0) - (b.tab?.order ?? 0)),
    migrations: () => list.flatMap((m) => m.migrations),
    get: (id) => list.find((m) => m.id === id),
  };
}
