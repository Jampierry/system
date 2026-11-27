# Declaração do acesso a notificações (Google Play)

Rascunho para o formulário de declaração de permissões sensíveis. Revise com o texto real da tela do app antes de enviar.

## Finalidade
O app lê as notificações dos aplicativos de bancos instalados no aparelho para sugerir lançamentos (compras, Pix e saques) no controle financeiro pessoal do próprio usuário. É o recurso central da Caixa de entrada.

## O que é lido
Título e texto das notificações de uma lista fixa de aplicativos de bancos (`BANKS` em `packages/core/src/notifications/banks.ts`). Notificações de qualquer outro aplicativo são descartadas no serviço nativo, antes de serem guardadas.

## O que acontece com os dados
- Tudo é interpretado no aparelho. Nenhum texto de notificação é enviado para servidores, e o app não tem servidor nesta versão.
- Cada notificação vira apenas uma sugestão. O usuário aceita ou ignora, e o texto original é apagado nesse momento.
- O usuário pode desligar a leitura a qualquer momento nas configurações de acesso a notificações do sistema.

## Consentimento
Antes de pedir a permissão, o app mostra a tela "Ler notificações dos bancos", que explica o que é lido, que fica só no aparelho e como desligar. O acesso só é concedido pelo usuário, na tela do sistema.

## Pendências antes de enviar
- Confirmar os nomes de pacote reais dos bancos (`verified: false` em `banks.ts`).
- Trocar os exemplos de teste por notificações reais, sem dados pessoais.
- Conferir a política vigente da Google Play para `BIND_NOTIFICATION_LISTENER_SERVICE` e a política de privacidade pública do app.
