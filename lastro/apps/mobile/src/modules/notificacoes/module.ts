import type { ModuleDefinition } from '@lastro/core';
import { notificacoesMigrations } from './schema';

export const notificacoesModule: ModuleDefinition = {
  id: 'notificacoes', title: 'Caixa de entrada', routeDir: 'notificacoes', migrations: notificacoesMigrations,
};
