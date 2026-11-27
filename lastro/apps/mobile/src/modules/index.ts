import { registerModules } from '@lastro/core';
import { inicioModule } from './inicio/module';
import { lancamentosModule } from './lancamentos/module';
import { cartoesModule } from './cartoes/module';
import { maisModule } from './mais/module';
import { novoModule } from './novo/module';
import { contasModule } from './contas/module';
import { orcamentoModule } from './orcamento/module';
import { relatoriosModule } from './relatorios/module';
import { metasModule } from './metas/module';
import { recorrentesModule } from './recorrentes/module';
import { categoriasModule } from './categorias/module';
import { configuracoesModule } from './configuracoes/module';
import { investimentosModule } from './investimentos/module';
import { notificacoesModule } from './notificacoes/module';

/** Todos os módulos do app. Para acrescentar um módulo, registre-o aqui. */
export const registry = registerModules([
  inicioModule, lancamentosModule, cartoesModule, maisModule,
  novoModule, contasModule, orcamentoModule, relatoriosModule, metasModule,
  recorrentesModule, categoriasModule, configuracoesModule, investimentosModule, notificacoesModule,
]);
