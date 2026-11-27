import type { ModuleDefinition } from '@lastro/core';

/** Tela aberta pelo botão + da barra de abas; não tem aba própria. */
export const novoModule: ModuleDefinition = {
  id: 'novo',
  title: 'Novo lançamento',
  routeDir: 'novo',
  migrations: [],
};
