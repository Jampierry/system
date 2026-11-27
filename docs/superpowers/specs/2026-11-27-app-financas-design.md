# App de finanças pessoais modular: design

Data: 2026-11-27. Status: aprovado pelo dono em 2026-11-27. Nome provisório do app: Lastro (o dono quer um nome mais criativo depois). Notificações sempre pela caixa de entrada. Execução nativa, nesta sessão.

Este app é novo e independente. Não usa o SGFP que está neste repositório. Quando a construção começar, ele ganha o próprio repositório.

## Intenção

Um app de finanças pessoais para celular, no estilo do Mobills e do Minhas Finanças, que funciona sem internet, guarda os dados no aparelho e passa a ter versão web e sincronização online mais tarde. Cada tela é um módulo, para que o módulo de gestão de carteira de investimentos entre depois sem mexer nos outros.

O motivo exato por trás do projeto não foi dito. Fica como suposição: o dono quer um app próprio, com visual cuidado, que cresça por módulos.

## Objetivos

- App mobile (iOS e Android) com uma base de código só, usando Expo e TypeScript.
- Funciona 100% offline na primeira versão, com os dados em SQLite no aparelho.
- Cada tela é um módulo isolado. Adicionar um módulo não exige alterar os existentes.
- Regras de negócio em um pacote separado da interface, para reaproveitar na web depois.
- Visual na direção **Cobalto** (marca provisória **Bloco**), com tema claro e escuro.
- Dados já preparados para sincronizar no futuro, sem refazer o banco.

## Fora do escopo da primeira versão

- Módulo de investimentos (só o ponto de encaixe e a tela "Em breve").
- Versão web e sincronização online (o desenho prepara, a construção vem depois).
- Login, múltiplos usuários e conexão com bancos.
- Idiomas e moedas além de português do Brasil e real.

## O que seria um fracasso mesmo funcionando

- Visual com cara de app gerado por IA: degradê entre cores, brilho, emoji como ícone.
- Regras de dinheiro espalhadas pelas telas, impossíveis de reaproveitar na web.
- Módulos que dependem uns dos outros, de modo que tirar um quebre os outros.
- Perder dados do usuário por falta de backup.

## Abordagens consideradas

| Abordagem | Resultado |
|---|---|
| Aplicar o app sobre o SGFP (API Django) | Descartada pelo dono: quer começar do zero |
| PWA/site responsivo | Descartada: não é app nativo e o offline é limitado |
| Flutter | Descartada: tem mais referências visuais, mas não compartilha código com uma web em TypeScript |
| **Expo + SQLite local, em monorepo** | **Escolhida pelo dono.** Uma base para mobile e, depois, web |

## Decisões

**Decididas pelo dono**
- Do zero, sem o SGFP. Expo (React Native) por ser mobile com web futura.
- Direção visual Cobalto (marca Bloco), temas claro e escuro.
- Referências de funcionalidade: Mobills e Minhas Finanças.

**Minhas escolhas, a confirmar**
- Monorepo com `apps/mobile` (Expo Router), `packages/core` (regras e tipos) e `packages/ui` (tokens e componentes). `apps/web` entra depois.
- Banco: `expo-sqlite` com Drizzle ORM. Chaves em UUID, com `updated_at`, `deleted_at` (exclusão lógica) e `device_id` em toda tabela, para sincronizar depois.
- Dinheiro em centavos (inteiro), moeda BRL, formatação `pt-BR`. Datas em ISO.
- Cada módulo exporta uma definição (`id`, rotas, item de aba, migrações, serviços), e o app monta tudo a partir de um registro de módulos. A carteira de investimentos se registra do mesmo jeito.
- Backup: exportar e importar um arquivo JSON, para não perder dados. Exportar CSV de lançamentos.
- Aparência: tema Sistema, Claro ou Escuro, mais um interruptor **Sólido ou Liquid Glass** nas configurações, que o dono pediu para poder ligar em qualquer celular. O padrão é Sólido.

## Módulos da primeira versão

Seguem as 8 telas da prévia clicável:
1. **Início**: saldo, contas, orçamento do mês, gastos por categoria.
2. **Lançamentos**: lista por dia, filtros por receita e despesa.
3. **Novo lançamento**: despesa, receita ou transferência, com valor, categoria, conta, data, descrição, repetição e anexo de recibo.
4. **Contas**: saldo de cada conta, calculado pelos lançamentos.
5. **Cartões e fatura**: limite, fatura aberta, histórico, compras, pagar fatura. Compra entra na fatura pelo dia de fechamento, com suporte a parcelas.
6. **Orçamento**: limite por categoria com alerta perto do teto.
7. **Relatórios**: rosca por categoria e receitas contra despesas em 6 meses.
8. **Mais**: lista de módulos. Metas, Recorrentes, Categorias e Configurações entram como telas simples. Investimentos aparece como "Em breve".

## Design visual (Cobalto)

- **Fonte:** Manrope. Números com algarismos tabulares.
- **Cantos:** 16px nos cartões, barras de progresso com 8px.
- **Marca:** Bloco, três quadrados cheios e um vazado, o espaço do módulo de investimentos. O nome do app ainda é provisório.
- **Tema claro:** fundo `#F1F4FA`, superfície `#FFFFFF`, linha `#DCE3F0`, texto `#121A2B`, texto secundário `#505C75`, destaque `#1F4FD6`, cartão de saldo `#1B3FA8`, receita `#0B6B57`, despesa `#B3402A`.
- **Tema escuro:** fundo `#0B101B`, superfície `#131A2A`, linha `#222B42`, texto `#E6EBF7`, texto secundário `#97A2BC`, destaque `#86A6FF`, cartão de saldo `#1A2D6B`, receita `#6FD3B1`, despesa `#F0917C`.
- **Detalhe de marca:** o cartão de saldo tem um chip desenhado no canto.
- Sem degradê entre cores, sem brilho e sem emoji. Ícones de linha, um conjunto só.
- A prévia aprovada fica em: https://claude.ai/artifact/7Eu2z6gHw76cHQRi89BXKc

## Regras de negócio (minhas escolhas, a confirmar)

**Contas e lançamentos**
- Tipos de conta: corrente, carteira e poupança. Cartão de crédito é uma entidade própria, não uma conta.
- Cada conta tem um saldo inicial (campo). O saldo é o saldo inicial mais os lançamentos efetivados. Lançamentos futuros não entram no saldo atual.
- Todo lançamento tem estado: efetivado ou pendente, como no Mobills.

**Cartão de crédito**
- O limite é por cartão. Cada cartão tem dia de fechamento e dia de vencimento.
- Uma compra entra na fatura pelo dia de fechamento. Cada parcela é um lançamento próprio, com data e fatura próprias.
- Pagar a fatura é uma transferência da conta para o cartão, para a despesa não ser contada duas vezes.
- Compra de cartão conta nos relatórios e no orçamento na **data da compra** (confirmado pelo dono).

**Recorrência**
- Uma recorrência é um modelo. Ao abrir o app, ele cria os lançamentos que já venceram e os do mês seguinte, sem processo em segundo plano.
- Editar ou excluir pergunta: só este, ou este e os seguintes.
- Parcelamento (compra dividida em N parcelas, valor total conhecido) é diferente de recorrência (valor repetido sem fim definido).

**Orçamento e metas**
- Orçamento mensal por categoria, sem rolagem de saldo não gasto. O alerta aparece a partir de 90% do limite, só na tela.
- Meta tem valor-alvo, prazo e aportes manuais, sem vínculo automático com conta.

**Categorias**
- Há categorias padrão pré-carregadas, cada uma com ícone de linha e uma cor da paleta do Cobalto. Sem subcategorias na primeira versão. O usuário escolhe entre os ícones e cores já oferecidos.

**Recibos e backup**
- A foto do recibo fica no sistema de arquivos do app, com só o caminho no banco.
- O backup é um arquivo `.zip` com um JSON versionado e as fotos. Importar mescla por UUID e a alteração mais recente vence. Arquivos de versões antigas continuam importáveis.
- Exportação manual pelo menu de compartilhar do sistema, com um lembrete local mensal. CSV de lançamentos à parte.

**Plataformas**
- iOS 16 ou superior, Android 8 ou superior, com build de desenvolvimento (dev build), não Expo Go.
- Liquid Glass (decisão do dono): o interruptor funciona em qualquer celular. No iOS 26 em diante usa o vidro nativo. No iOS anterior e no Android usa uma aproximação com desfoque (`expo-blur`) e translucidez, sem a refração real. O desempenho do desfoque no Android deve ser testado em aparelhos modestos.

**Qualidade**
- Testes unitários são obrigatórios no `packages/core`, em especial fatura, parcelas, recorrência e saldo. Listas devem rodar bem com 20 mil lançamentos.
- A prévia clicável é a referência de layout das 8 telas. O construtor recebe uma exportação dela junto com este documento.

## Importação de notificações de bancos (pedido do dono, 2026-11-27)

O app identifica notificações push de aplicativos de bancos e as transforma em lançamentos.

**O que o sistema permite**
- **Android:** possível. O usuário concede o acesso a notificações nas configurações do sistema e um serviço do app lê as notificações dos aplicativos de bancos. Exige um módulo nativo (já cabe no dev build).
- **iOS:** o sistema não deixa um app ler notificações de outros aplicativos. No iOS a alternativa é **colar ou compartilhar o texto** da notificação para o app interpretar. Não há captura automática.

**Minhas escolhas, a confirmar**
- A notificação nunca vira lançamento sozinha. Ela cai em uma **caixa de entrada** de sugestões, e o usuário aceita (escolhendo conta e categoria, com sugestão aprendida do histórico) ou ignora.
- O app só guarda notificações dos aplicativos de bancos da lista. As demais são descartadas no próprio serviço nativo.
- Tudo é interpretado no aparelho. Nenhum texto de notificação sai do celular. O texto original é apagado quando a sugestão é aceita ou ignorada.
- Entram só notificações que representam uma transação (compra, Pix enviado ou recebido, transferência, saque). Promoções, códigos de segurança, avisos de login e "sua fatura fechou" são ignorados.
- Sugestões parecidas com um lançamento já existente (mesmo valor, mesma conta, mesmo dia) aparecem marcadas como possível duplicata.
- Bancos iniciais: Nubank, Itaú, Bradesco, Banco do Brasil, Inter, C6, Santander, Caixa, PicPay e Mercado Pago.
- Os formatos de texto de cada banco mudam. As regras de leitura são testadas com notificações reais que o dono fornecer. Os exemplos do plano são inventados e precisam ser trocados.
- A Google Play exige declarar e explicar o uso do acesso a notificações. O app mostra uma tela explicativa antes de pedir a permissão.

## Restrições

- Funcionar sem internet. Nenhum dado sai do aparelho na primeira versão.
- Contraste de texto de pelo menos 4,5 para 1. Alvos de toque de pelo menos 44px.
- Português do Brasil.

## O que fica para quem for construir

- Nome final do app, ícone e kit de logo (o conceito Bloco é provisório).
- Escolha de bibliotecas de lista (por exemplo FlashList), gráficos e animações.
- Nomes de pastas, padrões de teste e como organizar as migrações por módulo.
- Plataforma do futuro backend de sincronização (decidida quando a sincronização entrar).
