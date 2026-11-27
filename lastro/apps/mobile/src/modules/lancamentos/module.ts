import type { ModuleDefinition } from '@lastro/core';

export const lancamentosModule: ModuleDefinition = {
  id: 'lancamentos',
  title: 'Lançam.',
  tab: { icon: 'list', order: 2 },
  routeDir: 'lancamentos',
  migrations: [],
};
