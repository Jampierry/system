import type { ModuleDefinition } from '@lastro/core';
import { seedCategories } from './seed';

export const categoriasModule: ModuleDefinition = {
  id: 'categorias', title: 'Categorias', routeDir: 'categorias', migrations: [], seed: seedCategories,
};
