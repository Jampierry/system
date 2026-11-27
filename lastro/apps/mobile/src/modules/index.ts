import { registerModules } from '@lastro/core';
import { inicioModule } from './inicio/module';
import { lancamentosModule } from './lancamentos/module';
import { novoModule } from './novo/module';

/** Todos os módulos do app. Para acrescentar um módulo, registre-o aqui. */
export const registry = registerModules([inicioModule, lancamentosModule, novoModule]);
