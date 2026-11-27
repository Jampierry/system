import { registerModules } from '@lastro/core';
import { inicioModule } from './inicio/module';
import { lancamentosModule } from './lancamentos/module';
import { novoModule } from './novo/module';
import { contasModule } from './contas/module';
import { cartoesModule } from './cartoes/module';

/** Todos os módulos do app. Para acrescentar um módulo, registre-o aqui. */
export const registry = registerModules([inicioModule, lancamentosModule, cartoesModule, contasModule, novoModule]);
