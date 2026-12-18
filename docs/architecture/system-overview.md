# System overview

GenPilot v2 is a single product built as a pnpm workspace. This document
describes the parts, their layer and how a request moves through them. The
rules that keep the parts apart live in
[dependency-rules.md](./dependency-rules.md).

## Layers

```text
+---------------------------------------------------------------+
| apps/web                 Next.js App Router, the only UI       |
+---------------------------------------------------------------+
| packages/ui              React components, no data fetching    |
| packages/shared          framework-free helpers and contracts  |
| packages/config          environment loading and shared config |
| packages/types           types with no runtime code            |
+---------------------------------------------------------------+
| services/*               server-side code, HTTP and workers     |
+---------------------------------------------------------------+
| supabase/                Postgres schema, policies, migrations  |
+---------------------------------------------------------------+
```

Lower layers never import higher layers. The app is at the top; the database is
at the bottom.

## The parts

| Part                       | Kind               | Responsibility                                                            | Public entry                |
| -------------------------- | ------------------ | ------------------------------------------------------------------------- | --------------------------- |
| `apps/web`                 | Next.js app        | Routing, layout, page rendering, server actions, `/api/v1` handlers       | Routes                      |
| `packages/ui`              | React library      | Presentational components and design tokens                               | `@genpilot/ui`              |
| `packages/shared`          | TypeScript library | Pure helpers, validation, result and error types, API contract types      | `@genpilot/shared`          |
| `packages/config`          | TypeScript library | Reads and validates environment values, exports typed settings            | `@genpilot/config`          |
| `packages/security`        | TypeScript library | Authentication, authorization, sessions, permissions, secret rules, audit | `@genpilot/security`        |
| `packages/database`        | TypeScript library | Data port, repositories, schema catalog, policy matrix, storage helpers   | `@genpilot/database`        |
| `packages/project-manager` | TypeScript library | Project, application and workspace use cases over the data port           | `@genpilot/project-manager` |
| `packages/ai-engine`       | TypeScript library | Provider infrastructure, model catalogs, selection, prompts and usage     | `@genpilot/ai-engine`       |
| `packages/chat`            | TypeScript library | Conversations, messages, context, modes and streaming orchestration       | `@genpilot/chat`            |
| `packages/multimodal`      | TypeScript library | Multimodal input handling and helpers for AI tasks                        | `@genpilot/multimodal`      |
| `packages/types`           | TypeScript library | Shared domain types and enums. No runtime code                            | `@genpilot/types`           |
| `services/*`               | Node packages      | Long jobs, background work, code that cannot run inside a request         | One package per service     |
| `supabase/`                | SQL and CLI config | Schema, row-level policies, migrations                                    | Migrations                  |
| `scripts/`                 | Node scripts       | Repository checks. Not shipped                                            | `pnpm` scripts              |
| `tests/`                   | Test suites        | Tests that cross more than one package                                    | `pnpm test` (later)         |

`services/*` hold no product code yet. Phase 2 defines their place; later
phases fill them. `supabase/` now holds the migrations, policies and seed.

## Runtime view

```text
Browser
  -> Next.js (apps/web): proxy -> route, render, server action or /api/v1 handler
     -> packages/security (session, permission, validation, audit)
     -> packages/database (repositories, types, schema catalog)
     -> packages/ui (render only)
     -> packages/shared (validate, shape, map errors)
     -> packages/config (read settings)
     -> packages/chat (conversations, context, streaming) -> packages/ai-engine
     -> services/* (only over HTTP, never by import)
        -> Supabase (Postgres, storage, auth)
```

Two rules follow from this view:

1. The browser talks only to `apps/web`. It never calls Supabase or a service
   with a secret.
2. `apps/web` and `services/*` are separate deployables. They share types from
   `packages/*`, not code that runs in both processes.

## Decisions already made

- TypeScript strict, no escape hatches. See `docs/conventions.md`.
- Workspace packages are imported by name and compiled from source by Next.js
  (`transpilePackages`).
- Development and production settings are read in one place,
  `packages/config`. Production fails fast when a value is missing.
- Architecture decisions are recorded in [decisions/](./decisions/README.md).

## Current boundaries

Phases 1 to 4 build the foundation and the visual system. Phase 5 adds
Supabase Auth through `packages/security`. Phase 6 adds the database schema,
row-level policies and the data layer through `packages/database`. Phase 7 adds
the dashboard, project and application management, the resource library and
workspace settings through `packages/project-manager` and the feature folders in
`apps/web`. Phase 8 adds the AI engine. Phase 9 adds persistent chat with
streaming through `packages/chat`, reusing the AI engine and the existing
conversation tables. There is still no multimodal input, no builder and no
agent.

Authentication and its rules are in [security.md](./security.md). The data
model and the data layer are in [database.md](./database.md). The Phase 7
screens and use cases are in [project-management.md](./project-management.md).
The chat package, context, streaming and limitations are in
[chat.md](./chat.md).
