# Medidor Solar (app Android) - design

## Intenção
Quem tem geração solar com medidor bidirecional (Equatorial, Cronos 6021-NG) só enxerga números acumulados no visor. O app transforma leituras manuais em consumo da rede, energia injetada, geração, saldo de créditos e valores em R$ por dia, semana, mês, ano e total, desde a última leitura.

A prévia aprovada está em `preview/index.html` (https://claude.ai/artifact/EyrdoYujdmffZeRauhVBGd). O app Android reproduz essa prévia, tela e regras.

## Objetivos
- App instalável no Android, usado offline, no celular do dono.
- Mesmas regras de cálculo, abas, indicadores, gráficos, navegação de período, alternância kWh/R$ e tarifa por vigência da prévia.
- Dados persistentes de verdade (não somem ao limpar o navegador) e com backup exportável.
- Primeira leitura real já cadastrada: 29/11/2026, código 03 = 1549, código 103 = 3328.

## Fora do escopo (agora)
- Login, nuvem e sincronização entre aparelhos.
- Ler o visor por foto (OCR), iOS, publicação na Play Store.
- Taxa mínima de disponibilidade (30/50/100 kWh) na fatura estimada: fica para depois, se o dono pedir.

## O que seria um fracasso
- Números diferentes dos da prévia para as mesmas leituras.
- Perder as leituras ao atualizar o app.
- Aceitar leitura menor que a anterior sem avisar.

## Abordagens consideradas
1. **Capacitor sobre a prévia web (escolhida).** Reaproveita o código aprovado quase inteiro, empacota como APK, grava dados em armazenamento nativo. Menor risco de divergir da prévia, entrega mais rápida.
2. Flutter ou React Native: reescreve tudo, visual e cálculo teriam que ser conferidos de novo. Só compensa se fosse crescer muito.
3. Kotlin nativo: melhor desempenho, que este app não precisa, e é o mais lento de fazer.
4. Só PWA: não é APK e o armazenamento pode ser apagado pelo navegador.

## Decisões de construção (escolhas do construtor, a conferir)
- Projeto em pasta própria `medidor-solar/` na raiz do repositório (o repositório já tem um sistema Django sem relação).
- Capacitor + Chart.js empacotado localmente (sem depender de CDN, funciona offline). Fontes embutidas.
- Dados no `@capacitor/preferences` (JSON): leituras e tarifas. Migração para SQLite só se o volume pedir.
- Backup: botão "Exportar" (arquivo JSON via compartilhamento do Android) e "Importar".
- Lógica de cálculo separada em módulo próprio, com testes automatizados usando os números reais (1549 / 3328) e casos de borda (leitura repetida, valores decrescentes, mudança de tarifa no meio do período).
- APK de teste gerado por GitHub Actions (workflow no repositório), baixável como artefato e instalável por arquivo. O ambiente de desenvolvimento aqui não tem o Android SDK.
- Tema claro e escuro seguindo o Android.

## Ainda em aberto
- Ícone e nome na tela inicial: "Medidor Solar" com ícone simples (o construtor escolhe).
- Lembrete semanal para ler o medidor: desejável, entra se o custo for baixo.
