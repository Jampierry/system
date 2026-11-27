# Lastro (nome provisório)

App de finanças pessoais modular, offline, para iOS e Android (Expo). O nome está em um só lugar: `apps/mobile/app.config.ts` e `packages/ui/src/brand.ts`.

Documentos: `../docs/superpowers/specs/2026-11-27-app-financas-design.md` (design) e `../docs/superpowers/plans/2026-11-27-app-financas-plano.md` (plano).

## Estrutura

- `packages/core`: regras de negócio em TypeScript puro (dinheiro, datas, fatura, parcelas, saldo, orçamento, relatórios, recorrência, backup, CSV, leitura de notificações) e o esquema do banco.
- `packages/ui`: tema Cobalto (claro e escuro), Liquid Glass opcional e componentes.
- `apps/mobile`: o app. Cada tela é um módulo em `src/modules/<nome>` com `module.ts`, `service.ts` (com testes) e `screen.tsx`.

## Comandos

```
pnpm install
pnpm test        # testes de core, ui e mobile
pnpm typecheck
pnpm mobile      # expo start --dev-client (precisa de um dev build, não do Expo Go)
```

## Adicionar um módulo

1. Crie `apps/mobile/src/modules/<id>/module.ts` com uma `ModuleDefinition` (rota, aba opcional, migrações, seed).
2. Registre em `apps/mobile/src/modules/index.ts`.
3. Crie a rota em `apps/mobile/app/` apontando para a tela. Se tiver aba, fica em `app/(tabs)/`.

O módulo de investimentos já está registrado como `comingSoon`: aparece em Mais, sem aba.

## Dados

SQLite no aparelho (`expo-sqlite` + Drizzle). Dinheiro em centavos, datas `YYYY-MM-DD`. Toda tabela tem `id` (UUID), `updated_at`, `deleted_at` e `device_id`, prontos para sincronizar no futuro. Backup em `.zip` (JSON versionado + fotos de recibos) pelas Configurações.

## Ainda falta verificar em um aparelho

Nada abaixo foi rodado em emulador ou celular; só testes unitários, typecheck e o bundle do Metro:

- Abrir o dev build e percorrer as telas nos dois temas.
- Liquid Glass: fluidez em um Android modesto (reduzir a intensidade do desfoque abaixo de 50 quadros por segundo).
- Backup, importação, CSV, foto de recibo e lembrete mensal.
- Captura de notificações no Android: o módulo Kotlin em `apps/mobile/modules/notification-listener` ainda não foi compilado.
- Confirmar os nomes de pacote dos bancos e trocar os exemplos de `packages/core/src/notifications/fixtures` por notificações reais.
- Lista de lançamentos com 20 mil registros (o núcleo já passa no teste de desempenho em 300 ms).

Declaração para a Google Play: `docs/play-notificacoes.md`.
