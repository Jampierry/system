# App de finanças pessoais modular: plano de implementação

> **Para quem for executar:** SUB-SKILL OBRIGATÓRIA: use superpowers:subagent-driven-development (recomendado) ou superpowers:executing-plans para implementar este plano tarefa por tarefa. Os passos usam caixas de seleção (`- [ ]`) para acompanhamento.

**Objetivo:** construir a primeira versão do app mobile de finanças pessoais, offline, em módulos, na direção visual Cobalto.

**Arquitetura:** monorepo com um pacote de regras (`packages/core`, TypeScript puro, sem React), um pacote de interface (`packages/ui`) e o app Expo (`apps/mobile`). Cada tela é um módulo que se registra em um registro central e traz as próprias migrações. Os dados ficam em SQLite no aparelho, com colunas preparadas para sincronizar depois.

**Stack:** Expo (dev build), Expo Router, TypeScript, `expo-sqlite`, Drizzle ORM, `react-native-svg`, `expo-blur`, `expo-notifications`, Vitest, `better-sqlite3` (só nos testes), pnpm.

**Spec:** `docs/superpowers/specs/2026-11-27-app-financas-design.md`. Prévia de layout das telas: https://claude.ai/artifact/7Eu2z6gHw76cHQRi89BXKc (direções) e https://claude.ai/artifact/XuCSJXQBz48DQHrDJzfeNY (8 telas clicáveis, ainda no verde antigo; só o layout vale, as cores são as do Cobalto).

O app ganha repositório próprio. Os caminhos abaixo partem da raiz desse repositório. O nome do app é provisório: **Lastro**. O dono quer um nome mais criativo e sugestivo depois, então mantenha o nome em um só lugar de configuração (`apps/mobile/app.config.ts` e `packages/ui/src/brand.ts`). A marca visual aprovada continua sendo o conceito Bloco. Bancos de desenvolvimento das notificações, nesta ordem: Inter, Caixa, Nubank e C6; os demais da lista entram depois.

## Restrições globais

- Expo e TypeScript, uma base para iOS e Android. iOS 16 ou superior, Android 8 ou superior, dev build (não Expo Go).
- 100% offline. Nenhum dado sai do aparelho. Banco `expo-sqlite` com Drizzle ORM.
- Dinheiro em centavos (inteiro), moeda BRL, formatação `pt-BR`. Datas em ISO `YYYY-MM-DD`, sem hora.
- Toda tabela tem UUID, `updated_at`, `deleted_at` (exclusão lógica) e `device_id`.
- Fonte Manrope, algarismos tabulares. Cantos de 16px nos cartões, barras de progresso de 8px. Português do Brasil.
- Sem degradê entre cores, sem brilho e sem emoji. Um só conjunto de ícones de linha. Contraste de texto de pelo menos 4,5 para 1. Alvos de toque de pelo menos 44px.
- Tema claro: fundo `#F1F4FA`, superfície `#FFFFFF`, linha `#DCE3F0`, texto `#121A2B`, texto secundário `#505C75`, destaque `#1F4FD6`, cartão de saldo `#1B3FA8`, receita `#0B6B57`, despesa `#B3402A`.
- Tema escuro: fundo `#0B101B`, superfície `#131A2A`, linha `#222B42`, texto `#E6EBF7`, texto secundário `#97A2BC`, destaque `#86A6FF`, cartão de saldo `#1A2D6B`, receita `#6FD3B1`, despesa `#F0917C`.
- Compra de cartão conta nos relatórios e no orçamento na data da compra. Pagar a fatura é uma transferência, nunca uma despesa.
- Testes unitários obrigatórios em `packages/core`. Listas devem rodar bem com 20 mil lançamentos.
- Liquid Glass é um interruptor nas configurações, padrão Sólido, disponível em qualquer celular.
- Notificações de bancos: captura automática só no Android; no iOS, colar ou compartilhar o texto. Nunca vira lançamento sozinha, passa pela caixa de entrada. Interpretação só no aparelho, texto original apagado depois da decisão.

## Pontos de revisão

Entradas e falhas que o documento não detalha e que mais podem prejudicar o usuário. Cada uma tem teste na tarefa dona.

1. Compra no dia exato do fechamento, fechamento no dia 31 em mês de 30 dias e em fevereiro (Tarefa 5).
2. Parcelas que não dividem em centavos exatos: R$ 100,00 em 3 vezes soma R$ 100,00 (Tarefa 2 e 5).
3. Transferência entre contas e pagamento de fatura contados como despesa nos relatórios (Tarefa 6).
4. Troca de fuso horário ou horário de verão mudando a data de um lançamento (Tarefa 2).
5. Importar backup corrompido, de versão antiga ou com lançamentos repetidos: nada pode apagar dados existentes (Tarefa 13).
6. Notificação de promoção, código de segurança ou aviso de fatura virando lançamento (Tarefa 14).
7. A mesma notificação chegando duas vezes, ou uma compra já lançada à mão (Tarefa 14 e 15).
8. Valor em formatos diferentes (`R$ 1.234,56`, `R$1234,56`, `R$ 0,99`) lido errado, trocando centavos por reais (Tarefa 14).
9. Permissão de acesso a notificações revogada, ou app fechado quando a notificação chega: nada pode travar ou perder sugestões (Tarefa 15).

---

### Task 1: Monorepo e esqueleto do app

**Arquivos:**
- Criar: `package.json`, `pnpm-workspace.yaml`, `tsconfig.base.json`
- Criar: `packages/core/`, `packages/ui/`, `apps/mobile/` (app Expo com Expo Router e dev build)
- Teste: `packages/core/src/smoke.test.ts`

**Interfaces:**
- Produz: scripts `pnpm test` (Vitest em `packages/core`), `pnpm typecheck` e `pnpm mobile` (inicia o app).

- [ ] **Passo 1: escrever o teste de fumaça** `smoke.test.ts` com `expect(1 + 1).toBe(2)`.
- [ ] **Passo 2: rodar `pnpm test` e confirmar que falha** (Vitest ainda não configurado).
- [ ] **Passo 3: configurar o monorepo**, Vitest no `core`, TypeScript estrito e o app Expo com uma tela em branco.
- [ ] **Passo 4: rodar `pnpm test` e `pnpm typecheck`**. Esperado: passam.
- [ ] **Passo 5: confirmar que o dev build abre no simulador** com `pnpm mobile`.
- [ ] **Passo 6: commit** `chore: monorepo e esqueleto do app`.

### Task 2: Dinheiro e datas

**Arquivos:**
- Criar: `packages/core/src/money.ts`, `packages/core/src/dates.ts`
- Teste: `packages/core/src/money.test.ts`, `packages/core/src/dates.test.ts`

**Interfaces:**
- Produz: `type Cents = number`, `type ISODate = string`
- Produz: `parseBRL(text: string): Cents` (lança erro se inválido), `formatBRL(c: Cents): string`
- Produz: `splitInstallments(total: Cents, n: number): Cents[]`
- Produz: `addMonthsClamped(d: ISODate, n: number): ISODate`, `daysInMonth(ym: string): number`, `todayLocal(now: Date): ISODate`

- [ ] **Passo 1: escrever os testes com os valores exatos**
  - `formatBRL(1248000)` é `'R$ 12.480,00'` (espaço comum, não o espaço sem quebra do `Intl`) e `formatBRL(-18240)` é `'-R$ 182,40'`.
  - `parseBRL('1.234,56')` é `123456`; `parseBRL('abc')` lança erro.
  - `splitInstallments(10000, 3)` é `[3333, 3333, 3334]` e a soma sempre é o total.
  - `addMonthsClamped('2026-01-31', 1)` é `'2026-02-28'`; `addMonthsClamped('2028-01-31', 1)` é `'2028-02-29'`.
  - `todayLocal` com `new Date('2026-11-27T23:30:00-03:00')` em qualquer fuso do processo de teste devolve `'2026-11-27'` (rodar com `TZ=Asia/Tokyo` e `TZ=America/Sao_Paulo`).
- [ ] **Passo 2: rodar e confirmar que falha.**
- [ ] **Passo 3: implementar** as funções acima. Usa só inteiros, sem ponto flutuante, e data local do aparelho, sem conversão para UTC.
- [ ] **Passo 4: rodar e confirmar que passa.**
- [ ] **Passo 5: commit** `feat(core): dinheiro e datas`.

### Task 3: Banco de dados e esquema

**Arquivos:**
- Criar: `packages/core/src/db/schema.ts`, `packages/core/src/db/types.ts`, `packages/core/src/db/test-db.ts`
- Teste: `packages/core/src/db/schema.test.ts`

**Interfaces:**
- Consome: `Cents`, `ISODate` da Tarefa 2.
- Produz: tabelas Drizzle `accounts`, `cards`, `categories`, `transactions`, `recurrences`, `budgets`, `goals`, `attachments`, `settings`. Toda tabela tem `id` (UUID texto), `updatedAt`, `deletedAt`, `deviceId`.
- Produz: `transactions.kind: 'expense' | 'income' | 'transfer'`, `transactions.status: 'effective' | 'pending'`, `transactions.cardId` e `transactions.invoiceRef` opcionais, `transactions.groupId` opcional (liga parcelas e as duas pontas de uma transferência).
- Produz: `type Db` (interface Drizzle usada pelos repositórios) e `createTestDb(): Db` (`better-sqlite3` em memória, migrado).

- [ ] **Passo 1: escrever o teste** que cria o banco de teste, insere uma conta, uma categoria e um lançamento, lê de volta e confirma que `deletedAt` nulo e `updatedAt` preenchido. Outro teste confirma que excluir marca `deletedAt` em vez de apagar a linha (`softDelete(db, table, id)`).
- [ ] **Passo 2: rodar e confirmar que falha.**
- [ ] **Passo 3: implementar** o esquema e `softDelete`. Valores em centavos como inteiro.
- [ ] **Passo 4: rodar e confirmar que passa.**
- [ ] **Passo 5: commit** `feat(core): esquema do banco`.

### Task 4: Registro de módulos

**Arquivos:**
- Criar: `packages/core/src/modules/registry.ts`
- Teste: `packages/core/src/modules/registry.test.ts`

**Interfaces:**
- Produz: `type ModuleDefinition = { id: string; title: string; tab?: { icon: IconName; order: number }; routeDir: string; migrations: Migration[]; seed?: (db: Db) => Promise<void>; comingSoon?: boolean }`
- Produz: `registerModules(defs: ModuleDefinition[]): Registry`; `Registry.migrations(): Migration[]`, `Registry.tabs(): ModuleDefinition[]` (ordenados por `tab.order`).

- [ ] **Passo 1: escrever os testes.** Registrar dois módulos devolve as abas ordenadas. Registrar dois com o mesmo `id` lança erro. Um módulo com `comingSoon: true` não aparece em `tabs()` mas aparece em `all()`.
- [ ] **Passo 2: rodar e confirmar que falha.**
- [ ] **Passo 3: implementar** `registerModules`.
- [ ] **Passo 4: rodar e confirmar que passa.**
- [ ] **Passo 5: commit** `feat(core): registro de módulos`.

### Task 5: Cartão de crédito, fatura e parcelas

**Arquivos:**
- Criar: `packages/core/src/cards.ts`
- Teste: `packages/core/src/cards.test.ts`

**Interfaces:**
- Consome: `ISODate`, `Cents`, `addMonthsClamped`, `splitInstallments`.
- Produz: `type CardConfig = { closingDay: number; dueDay: number; limit: Cents }`
- Produz: `invoiceFor(purchase: ISODate, card: CardConfig): { ref: string; closesOn: ISODate; dueOn: ISODate }` (`ref` é `'YYYY-MM'` do mês em que a fatura fecha)
- Produz: `buildInstallments(input: { total: Cents; n: number; purchase: ISODate; card: CardConfig }): Array<{ index: number; amount: Cents; date: ISODate; invoiceRef: string }>`
- Produz: `limitUsed(invoiceTotals: Cents[]): Cents` e `planInvoicePayment(total: Cents, fromAccountId: string, cardId: string, paidOn: ISODate): TransferDraft`

- [ ] **Passo 1: escrever os testes com os valores exatos.**
  - Fechamento dia 3: compra em `2026-11-03` tem `ref '2026-11'`; compra em `2026-11-04` tem `ref '2026-12'`.
  - Fechamento dia 31 em fevereiro de 2026 fecha em `2026-02-28`; em fevereiro de 2028 fecha em `2028-02-29`.
  - Vencimento dia 10 com fechamento dia 3 vence no mesmo mês do fechamento; vencimento dia 5 com fechamento dia 25 vence no mês seguinte.
  - `buildInstallments` de R$ 100,00 em 3 vezes soma R$ 100,00 e cada parcela tem data e `invoiceRef` próprios (compra em 2026-11-28 com fechamento dia 3: refs `2026-12`, `2027-01`, `2027-02`).
  - `planInvoicePayment` devolve `kind: 'transfer'` com origem na conta e destino no cartão, nunca `expense`.
- [ ] **Passo 2: rodar e confirmar que falha.**
- [ ] **Passo 3: implementar** as funções, com o dia de fechamento e o de vencimento limitados ao tamanho do mês.
- [ ] **Passo 4: rodar e confirmar que passa.**
- [ ] **Passo 5: commit** `feat(core): fatura, parcelas e pagamento do cartão`.

### Task 6: Saldos, orçamento, metas e relatórios

**Arquivos:**
- Criar: `packages/core/src/balance.ts`, `packages/core/src/budget.ts`, `packages/core/src/reports.ts`
- Teste: os três `*.test.ts` correspondentes

**Interfaces:**
- Consome: o tipo `Tx` derivado de `transactions` (Tarefa 3).
- Produz: `accountBalance(initial: Cents, txs: Tx[], accountId: string): Cents` (só lançamentos `effective`; transferência de saída subtrai, de entrada soma)
- Produz: `budgetStatus(spent: Cents, limit: Cents): { pct: number; level: 'ok' | 'near' | 'over' }` (`near` a partir de 90%, `over` acima de 100%)
- Produz: `goalProgress(target: Cents, contributions: Cents[]): { saved: Cents; pct: number }`
- Produz: `categoryTotals(txs: Tx[], month: string): Array<{ categoryId: string; total: Cents; pct: number }>`
- Produz: `monthlySeries(txs: Tx[], endMonth: string, months?: number): Array<{ month: string; income: Cents; expense: Cents }>` (6 meses por padrão)

- [ ] **Passo 1: escrever os testes.**
  - `accountBalance` ignora lançamento `pending`; transferência entre duas contas não muda a soma dos saldos.
  - `budgetStatus(8900, 10000)` é `ok`; `(9000, 10000)` é `near`; `(10001, 10000)` é `over`.
  - `categoryTotals` e `monthlySeries` ignoram `kind: 'transfer'`, então pagar uma fatura de R$ 1.240,00 não aumenta as despesas.
  - Compra de cartão em 2026-11-30 aparece em novembro, mesmo que a fatura feche em dezembro.
- [ ] **Passo 2: rodar e confirmar que falha.**
- [ ] **Passo 3: implementar.**
- [ ] **Passo 4: rodar e confirmar que passa.**
- [ ] **Passo 5: commit** `feat(core): saldos, orçamento e relatórios`.

### Task 7: Recorrência

**Arquivos:**
- Criar: `packages/core/src/recurrence.ts`
- Teste: `packages/core/src/recurrence.test.ts`

**Interfaces:**
- Produz: `type RecurrenceRule = { start: ISODate; every: 'month' | 'week'; end?: ISODate }`
- Produz: `dueOccurrences(rule: RecurrenceRule, today: ISODate, existing: ISODate[]): ISODate[]` (datas até o fim do mês seguinte a `today` que ainda não existem)
- Produz: `scopeTargets(all: ISODate[], chosen: ISODate, scope: 'this' | 'following'): ISODate[]`

- [ ] **Passo 1: escrever os testes.** Regra mensal começando em `2026-01-31` gera `2026-02-28` em fevereiro. Chamar duas vezes com o resultado em `existing` não cria duplicatas. `scopeTargets` com `'following'` inclui a data escolhida e as posteriores, e com `'this'` só a escolhida.
- [ ] **Passo 2: rodar e confirmar que falha.**
- [ ] **Passo 3: implementar.**
- [ ] **Passo 4: rodar e confirmar que passa.**
- [ ] **Passo 5: commit** `feat(core): recorrência`.

### Task 8: Tokens, tema e componentes base

**Arquivos:**
- Criar: `packages/ui/src/tokens.ts`, `packages/ui/src/ThemeProvider.tsx`, `packages/ui/src/components/` (`Card`, `HeroCard`, `ProgressBar`, `Money`, `ListRow`, `Button`, `TabBar`)
- Teste: `packages/ui/src/tokens.test.ts`

**Interfaces:**
- Produz: `tokens: { light: Palette; dark: Palette }` com as cores das Restrições globais, `radius.card = 16`, `bar.height = 8`.
- Produz: `ThemeProvider` com `useTheme(): { palette: Palette; mode: 'system' | 'light' | 'dark'; glass: boolean }`.
- Produz: `contrast(fg: string, bg: string): number`.

- [ ] **Passo 1: escrever o teste.** Para os dois temas, texto sobre fundo e sobre superfície, texto secundário sobre superfície e branco sobre o cartão de saldo têm `contrast >= 4.5`. Receita e despesa sobre a superfície também.
- [ ] **Passo 2: rodar e confirmar que falha.**
- [ ] **Passo 3: implementar** tokens, `contrast` e `ThemeProvider` (modo Sistema, Claro ou Escuro). `HeroCard` desenha o chip no canto. Carregar a fonte Manrope.
- [ ] **Passo 4: rodar e confirmar que passa.**
- [ ] **Passo 5: commit** `feat(ui): tokens Cobalto, tema e componentes base`.

### Task 9: Liquid Glass

**Arquivos:**
- Criar: `packages/ui/src/glass.ts`, `packages/ui/src/components/GlassSurface.tsx`
- Teste: `packages/ui/src/glass.test.ts`

**Interfaces:**
- Produz: `glassMode(platform: 'ios' | 'android', osVersion: number, enabled: boolean): 'off' | 'native' | 'blur'`
- Produz: `GlassSurface` (usa o vidro nativo quando `'native'`, `expo-blur` com translucidez quando `'blur'`, fundo sólido quando `'off'`).

- [ ] **Passo 1: escrever o teste.** `enabled: false` devolve `'off'` em qualquer plataforma. iOS 26 ou superior ligado devolve `'native'`. iOS 25 e Android ligados devolvem `'blur'`.
- [ ] **Passo 2: rodar e confirmar que falha.**
- [ ] **Passo 3: implementar** `glassMode` e `GlassSurface`. Aplicar `GlassSurface` no cartão, no cartão de saldo e na barra de abas.
- [ ] **Passo 4: rodar e confirmar que passa.**
- [ ] **Passo 5: medir a fluidez em um Android modesto** com a lista de lançamentos rolando e o vidro ligado. Se cair abaixo de 50 quadros por segundo, reduzir a intensidade do desfoque e anotar no README.
- [ ] **Passo 6: commit** `feat(ui): Liquid Glass opcional`.

### Task 10: Casca do app e módulos Início, Lançamentos e Novo lançamento

**Arquivos:**
- Criar: `apps/mobile/app/_layout.tsx`, `apps/mobile/src/modules/index.ts` (registro), `apps/mobile/src/modules/inicio/`, `apps/mobile/src/modules/lancamentos/`, `apps/mobile/src/modules/novo/`
- Teste: `apps/mobile/src/modules/lancamentos/service.test.ts`

**Interfaces:**
- Consome: `registerModules`, `ThemeProvider`, `accountBalance`, `categoryTotals`, `parseBRL`, `formatBRL`.
- Produz: `lancamentos/service.ts` com `createTransaction(db: Db, input: NewTransaction): Promise<string>`, `listByDay(db: Db, filter: { kind?: Kind; month: string }): Promise<DayGroup[]>`, `updateTransaction`, `deleteTransaction`.
- Produz: o botão **+** da barra de abas abre a tela Novo lançamento. A barra segue o layout da prévia.

- [ ] **Passo 1: escrever o teste do serviço** com `createTestDb()`: criar uma despesa de R$ 48,00 e uma receita, listar o mês agrupado por dia (mais recente primeiro) e filtrar por tipo.
- [ ] **Passo 2: rodar e confirmar que falha.**
- [ ] **Passo 3: implementar** o serviço e as três telas conforme a prévia. Valor digitado com `parseBRL`, tipo de lançamento (despesa, receita ou transferência) e estado efetivado ou pendente.
- [ ] **Passo 4: rodar e confirmar que passa**, e abrir no dev build para conferir as telas nos dois temas.
- [ ] **Passo 5: commit** `feat(mobile): casca do app, início, lançamentos e novo lançamento`.

### Task 11: Contas e Cartões

**Arquivos:**
- Criar: `apps/mobile/src/modules/contas/`, `apps/mobile/src/modules/cartoes/`
- Teste: `apps/mobile/src/modules/cartoes/service.test.ts`

**Interfaces:**
- Consome: `invoiceFor`, `buildInstallments`, `planInvoicePayment`, `limitUsed`, `accountBalance`.
- Produz: `cartoes/service.ts` com `addCardPurchase(db: Db, input: CardPurchase): Promise<string[]>` (um lançamento por parcela), `invoiceSummary(db: Db, cardId: string, ref: string): Promise<InvoiceSummary>`, `payInvoice(db: Db, cardId: string, ref: string, fromAccountId: string, paidOn: ISODate): Promise<void>`.

- [ ] **Passo 1: escrever o teste.** Compra de R$ 300,00 em 3 vezes cria 3 lançamentos com faturas diferentes. Pagar a fatura cria uma transferência e a despesa do mês não muda.
- [ ] **Passo 2: rodar e confirmar que falha.**
- [ ] **Passo 3: implementar** o serviço e as duas telas, com cartão de crédito como entidade própria, limite por cartão e histórico de meses.
- [ ] **Passo 4: rodar e confirmar que passa.**
- [ ] **Passo 5: commit** `feat(mobile): contas, cartões e faturas`.

### Task 12: Orçamento, Relatórios, Metas, Recorrentes, Categorias, Configurações e Investimentos (em breve)

**Arquivos:**
- Criar: `apps/mobile/src/modules/orcamento/`, `relatorios/`, `metas/`, `recorrentes/`, `categorias/`, `configuracoes/`, `investimentos/`, `mais/`
- Teste: `apps/mobile/src/modules/categorias/seed.test.ts`

**Interfaces:**
- Consome: `budgetStatus`, `goalProgress`, `categoryTotals`, `monthlySeries`, `dueOccurrences`, `scopeTargets`, `glassMode`.
- Produz: `categorias/seed.ts` com `defaultCategories(): Array<{ name: string; icon: IconName; color: string }>` (cores só da paleta Cobalto, sem subcategorias).
- Produz: o módulo `investimentos` registrado com `comingSoon: true`, sem abas, que só aparece na tela Mais com o aviso "Em breve".
- Produz: ao abrir o app, um passo gera as recorrências vencidas com `dueOccurrences`.

- [ ] **Passo 1: escrever o teste.** `defaultCategories()` não repete nomes, todo ícone existe no conjunto de ícones e toda cor está na paleta.
- [ ] **Passo 2: rodar e confirmar que falha.**
- [ ] **Passo 3: implementar** as telas conforme a prévia. Gráficos com `react-native-svg` (rosca e barras de 6 meses). Configurações com tema (Sistema, Claro, Escuro) e o interruptor de Liquid Glass.
- [ ] **Passo 4: rodar e confirmar que passa**, e conferir as telas nos dois temas.
- [ ] **Passo 5: commit** `feat(mobile): orçamento, relatórios, metas, recorrentes, categorias e configurações`.

### Task 13: Backup, CSV e recibos

**Arquivos:**
- Criar: `packages/core/src/backup.ts`, `apps/mobile/src/backup/files.ts`, `apps/mobile/src/modules/configuracoes/backup.tsx`
- Teste: `packages/core/src/backup.test.ts`

**Interfaces:**
- Consome: `Db`, o esquema da Tarefa 3.
- Produz: `buildBackup(db: Db): Promise<{ json: string; attachmentPaths: string[] }>` (JSON com `schemaVersion`)
- Produz: `previewImport(db: Db, json: string): Promise<ImportReport>` e `applyImport(db: Db, json: string): Promise<ImportReport>` (mescla por UUID, o `updatedAt` mais recente vence, tudo em uma transação)
- Produz: `exportTransactionsCsv(db: Db): Promise<string>`
- Produz no app: o `.zip` com o JSON e as fotos, exportado pelo menu de compartilhar, e um lembrete local mensal.

- [ ] **Passo 1: escrever os testes.**
  - Exportar e importar em um banco vazio devolve os mesmos dados.
  - Importar duas vezes o mesmo arquivo não duplica nada.
  - Um registro mais novo no banco local não é sobrescrito pelo do arquivo.
  - JSON corrompido ou sem `schemaVersion` lança erro e não altera nenhuma linha.
  - Um backup `schemaVersion: 1` continua importável depois de a versão do esquema subir (migração de arquivo antigo).
- [ ] **Passo 2: rodar e confirmar que falha.**
- [ ] **Passo 3: implementar** o núcleo e a parte do app. Recibos no sistema de arquivos do app, com só o caminho no banco.
- [ ] **Passo 4: rodar e confirmar que passa.**
- [ ] **Passo 5: commit** `feat: backup, CSV e recibos`.

### Task 14: Interpretação de notificações de bancos (núcleo)

**Arquivos:**
- Criar: `packages/core/src/notifications/parse.ts`, `packages/core/src/notifications/banks.ts`, `packages/core/src/notifications/suggest.ts`
- Teste: `packages/core/src/notifications/parse.test.ts`, `packages/core/src/notifications/suggest.test.ts`, fixtures em `packages/core/src/notifications/fixtures/`

**Interfaces:**
- Consome: `Cents`, `ISODate`, `parseBRL`, `todayLocal`.
- Produz: `type BankId = 'nubank' | 'itau' | 'bradesco' | 'bb' | 'inter' | 'c6' | 'santander' | 'caixa' | 'picpay' | 'mercadopago'`
- Produz: `BANKS: Record<BankId, { name: string; packageNames: string[] }>` (confirmar o `packageName` real de cada app, instalando-o ou pela Play Store; não inventar)
- Produz: `type RawNotification = { packageName: string; title: string; text: string; postedAt: number }` (`postedAt` em milissegundos desde 1970)
- Produz: `type ParsedNotification = { bankId: BankId; kind: 'expense' | 'income' | 'transfer'; amount: Cents; merchant?: string; date: ISODate; method?: 'pix' | 'debit' | 'credit' | 'ted' | 'cash'; fingerprint: string }`
- Produz: `parseNotification(raw: RawNotification): ParsedNotification | null` (`null` quando não é uma transação)
- Produz: `suggestCategory(merchant: string, history: Array<{ merchant: string; categoryId: string }>): string | null`

- [ ] **Passo 1: escrever os testes com fixtures.** As fixtures são **exemplos inventados**, marcados no cabeçalho do arquivo como "substituir por notificações reais do dono". Cobrir:
  - Compra no cartão de R$ 48,90 num estabelecimento vira `kind: 'expense'`, `amount: 4890`, `method: 'credit'`.
  - Pix recebido de R$ 1.234,56 vira `income` com `amount: 123456`. `R$1234,56` e `R$ 0,99` (`amount: 99`) também são lidos certo.
  - Pix enviado vira `expense` com `method: 'pix'`.
  - Promoção ("Ganhe R$ 50 de cashback"), código de segurança, aviso de login e "Sua fatura fechou" devolvem `null`.
  - Pacote que não é de banco devolve `null`.
  - A mesma notificação duas vezes gera o mesmo `fingerprint`; mesmo valor em dias diferentes gera `fingerprint` diferente.
  - A `date` vem do `postedAt` no horário local do aparelho (testar com `TZ=Asia/Tokyo` e `TZ=America/Sao_Paulo`).
  - `suggestCategory('PADARIA CENTRAL', histórico)` devolve a categoria mais usada para estabelecimentos parecidos e `null` quando não há histórico.
- [ ] **Passo 2: rodar e confirmar que falha.**
- [ ] **Passo 3: implementar** `parseNotification` com um conjunto de regras por banco (padrões de texto), sem ponto flutuante nos valores, e `suggestCategory` por semelhança simples do nome do estabelecimento.
- [ ] **Passo 4: rodar e confirmar que passa.**
- [ ] **Passo 5: commit** `feat(core): interpretar notificações de bancos`.

### Task 15: Captura no Android, caixa de entrada e texto colado

**Arquivos:**
- Criar: `apps/mobile/modules/notification-listener/` (módulo nativo Expo em Kotlin com `NotificationListenerService`)
- Criar: `apps/mobile/src/modules/notificacoes/` (definição do módulo, migração da tabela `notification_inbox`, serviço, telas)
- Modificar: `apps/mobile/src/modules/mais/` (entrada "Caixa de entrada" com contador)
- Teste: `apps/mobile/src/modules/notificacoes/service.test.ts`

**Interfaces:**
- Consome: `parseNotification`, `suggestCategory`, `createTransaction` (Tarefa 10), `registerModules`.
- Produz no módulo nativo: `NotificationListener.isEnabled(): Promise<boolean>`, `NotificationListener.openSettings(): Promise<void>`, `NotificationListener.drainQueue(): Promise<RawNotification[]>`. O serviço nativo descarta, antes de guardar, toda notificação cujo pacote não esteja em `BANKS`, e guarda a fila em armazenamento próprio para não perder nada com o app fechado.
- Produz: tabela `notification_inbox` (`id`, `bankId`, `parsed` em JSON, `rawText`, `status: 'new' | 'accepted' | 'ignored'`, `transactionId`, `possibleDuplicate`) com os campos de sincronização das Restrições globais.
- Produz: `importFromQueue(db: Db, raws: RawNotification[]): Promise<number>` (devolve quantas sugestões novas), `importFromText(db: Db, text: string, bankId?: BankId): Promise<number>`, `acceptInboxItem(db: Db, id: string, input: { accountId: string; categoryId: string }): Promise<string>`, `ignoreInboxItem(db: Db, id: string): Promise<void>`.

- [ ] **Passo 1: escrever os testes do serviço** com `createTestDb()`.
  - Importar a mesma notificação duas vezes cria uma só sugestão.
  - Uma sugestão com mesmo valor, conta e dia de um lançamento já existente fica com `possibleDuplicate: true`.
  - `acceptInboxItem` cria um lançamento efetivado com o valor e a data da notificação, liga `transactionId` e apaga `rawText`.
  - `ignoreInboxItem` não cria lançamento e apaga `rawText`.
  - Uma notificação que `parseNotification` rejeita não cria sugestão.
  - `importFromText` com texto colado de Pix recebido cria uma sugestão `income`.
- [ ] **Passo 2: rodar e confirmar que falha.**
- [ ] **Passo 3: implementar** o serviço e a migração do módulo. Ao abrir o app e ao voltar para o primeiro plano, esvaziar a fila nativa com `drainQueue` e chamar `importFromQueue`. Se a permissão tiver sido revogada, mostrar um aviso na caixa de entrada com o botão que chama `openSettings`, sem erro.
- [ ] **Passo 4: implementar o módulo nativo Android** e a tela explicativa que aparece antes de pedir a permissão (o que é lido, que fica só no aparelho, como desligar), exigida pela Google Play.
- [ ] **Passo 5: implementar as telas.** Caixa de entrada com os itens novos, cada um com valor, estabelecimento, banco, conta e categoria sugeridas, e os botões Aceitar e Ignorar. No iOS, a mesma tela oferece "Colar texto" e o compartilhamento de texto para o app, sem a captura automática.
- [ ] **Passo 6: rodar e confirmar que passa**, e testar em um Android real: ligar o acesso, receber uma notificação do banco com o app fechado e ver a sugestão ao abrir.
- [ ] **Passo 7: commit** `feat(mobile): caixa de entrada de notificações de bancos`.

### Task 16: Desempenho e publicação

**Arquivos:**
- Criar: `packages/core/src/perf.test.ts`, `apps/mobile/eas.json`, `README.md`

**Interfaces:**
- Consome: todos os serviços anteriores.

- [ ] **Passo 1: escrever o teste de desempenho** que insere 20 mil lançamentos em `createTestDb()` e confirma `accountBalance`, `categoryTotals` e `monthlySeries` em menos de 300 ms cada.
- [ ] **Passo 2: rodar e confirmar o resultado.** Se passar de 300 ms, criar índices em `transactions(date)` e `transactions(accountId)` e rodar de novo.
- [ ] **Passo 3: conferir a lista de lançamentos no dev build** com os 20 mil registros, usando lista virtualizada, e anotar a fluidez no README.
- [ ] **Passo 4: configurar o EAS** para os builds de desenvolvimento e de teste interno, e documentar no README.
- [ ] **Passo 5: preparar a declaração do acesso a notificações** para a Google Play (finalidade, que os dados ficam só no aparelho e o texto da tela explicativa) e guardá-la em `docs/play-notificacoes.md`.
- [ ] **Passo 6: rodar `pnpm test` e `pnpm typecheck`. Esperado: tudo passa.**
- [ ] **Passo 7: commit** `chore: desempenho e publicação`.

---

## Revisão do plano

- **Cobertura da especificação:** objetivos (Tarefas 1 a 3), módulos (4, 10 a 12), cartão e parcelas (5, 11), recorrência (7), orçamento e metas (6, 12), backup e recibos (13), tema claro e escuro e Liquid Glass (8, 9), testes e desempenho (14).
- **Notificações de bancos:** interpretação (14), captura no Android, caixa de entrada e texto colado no iOS (15), mais a declaração da permissão para a Google Play na publicação (16).
- **Pendência:** a prévia das 8 telas ainda usa o verde antigo e o rótulo "Fatura de novembro" para a fatura que fecha em dezembro. Pela regra do plano, a fatura se chama pelo mês em que fecha. Atualizar a prévia com as cores do Cobalto antes das Tarefas 10 a 12.
