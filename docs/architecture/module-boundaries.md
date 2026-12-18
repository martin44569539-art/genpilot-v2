# Module boundaries

A module is one workspace package or one app. Every module has one
responsibility, one public entry and a list of modules it may import. If a rule
here and the code disagree, the code is wrong.

## Responsibility table

| Module            | Path                       | Owns                                                                                                              | Does not do                                                                |
| ----------------- | -------------------------- | ----------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------- |
| `web`             | `apps/web`                 | Routes, layouts, server actions, `/api/v1` route handlers, session checks                                         | Domain rules that belong in `shared`; direct SQL; long jobs                |
| `ui`              | `packages/ui`              | Presentational components, props API, design tokens                                                               | Data fetching, route logic, environment reads, `next/*` imports            |
| `shared`          | `packages/shared`          | Pure functions, input validation, result and error types, API contract types, formatting                          | React, `next/*`, network calls, environment reads, database clients        |
| `config`          | `packages/config`          | Environment parsing and validation, typed settings object, per-stage defaults                                     | Business logic, React, network calls                                       |
| `security`        | `packages/security`        | Authentication service, authorization, session and route rules, permissions, auth validation, secret rules, audit | Provider calls, `next/*`, React, database access, environment reads        |
| `database`        | `packages/database`        | Data port, repositories, schema and policy catalogs, domain types, storage path rules                             | Provider calls, `next/*`, React, environment reads, direct SQL in app code |
| `project-manager` | `packages/project-manager` | Project, application and workspace use cases over `DatabaseClient`                                                | Provider calls, `next/*`, React, environment reads, direct SQL             |
| `chat`            | `packages/chat`            | Conversations, messages, context, modes, provider adapters and streaming orchestration                            | Provider HTTP details, direct SQL, `next/*`, React, environment reads      |
| `multimodal`      | `packages/multimodal`      | Multimodal input validation, shaping and helpers over the AI engine                                               | Provider HTTP calls, database access, `next/*`, React, environment reads   |
| `types`           | `packages/types`           | Domain types, enums, branded ids, type-only helpers                                                               | Runtime code of any kind, imports of other packages                        |
| `services/*`      | `services/<name>`          | Jobs and processes that must not run inside a web request: queues, workers, scheduled work                        | Rendering, importing the app, importing another service                    |
| `supabase`        | `supabase/`                | Schema, migrations, row-level policies                                                                            | Application logic                                                          |

## Allowed imports

Read this table as "row may import column". A blank cell is forbidden.

| From \ To         | `types` | `shared` | `config` | `ui` | `security` | `database` | `web` | `services/*`          |
| ----------------- | ------- | -------- | -------- | ---- | ---------- | ---------- | ----- | --------------------- |
| `types`           | —       |          |          |      |            |            |       |                       |
| `shared`          | yes     | —        |          |      |            |            |       |                       |
| `config`          | yes     |          | —        |      |            |            |       |                       |
| `ui`              | yes     | yes      |          | —    |            |            |       |                       |
| `security`        |         |          |          |      | —          |            |       |                       |
| `database`        |         |          |          |      |            | —          |       |                       |
| `project-manager` |         | yes      |          |      |            | yes        |       |                       |
| `chat`            | yes     | yes      |          |      |            | yes        |       |                       |
| `web`             | yes     | yes      | yes      | yes  | yes        | yes        | —     | no import (HTTP only) |
| `services/*`      | yes     | yes      | yes      |      |            |            |       | no other service      |

Rules that the table does not show:

- A module imports only its own files with relative paths. It imports every
  other module with its package name.
- `ui` and `shared` must not import `next/*`. Rendering framework code stays in
  `apps/web`.
- `security` and `database` import no runtime module. Supabase sits behind the
  `AuthGateway` and `DatabaseClient` ports, which `apps/web` implements. See
  [security.md](./security.md) and [database.md](./database.md).
- `types` has no runtime code, so it must not import a value at runtime.
- The app calls a service over HTTP with a contract from `packages/shared`. It
  never imports service code.
- `chat` builds on `ai-engine` and `database`; it does not call provider HTTP
  or SQL directly.

## Cycles

The allowed graph is a directed acyclic graph:

```text
types <- shared <- ui <- web
types <- config <- web
security <- web
database <- web
project-manager -> database, shared <- web
chat -> database, ai-engine, shared, types <- web
types <- shared <- services/*
types <- config <- services/*
```

A cycle appears only when a rule above is broken. The repository fails the
check `pnpm check:dependencies` when it finds a cycle or an import that the
table forbids. The CI runs that check on every push, so a cycle cannot reach
`main`.

## Adding a module

1. Write the reason in `docs/architecture/decisions/` when the module changes
   the graph.
2. Create the folder and its `package.json` with the `@genpilot/<name>` name.
3. Export everything public from `src/index.ts`.
4. Add the path alias to `tsconfig.base.json` and the package name to
   `apps/web/next.config.ts` `transpilePackages` when the app uses it.
5. Add the edge to `scripts/check-dependencies.mjs` and the folder to
   `scripts/check-structure.mjs`.
6. Update the tables in this file and in
   [system-overview.md](./system-overview.md).

## Versioning of packages

- Workspace packages are private and versioned `0.x` while the product is in
  development. They are not published.
- A package name means a stable public API. Renaming an export is a breaking
  change: update every caller in the same pull request.
- The app version and the API version are separate. See
  [api-conventions.md](./api-conventions.md).

## Rules for programming agents

Agents and contributors follow the same boundaries. In addition:

1. Do not create a package to hold code used by one module only. Keep it inside
   that module.
2. Do not import across modules to "save time". If an import is forbidden, move
   the code to the module that owns it, or add a contract in `packages/shared`.
3. Do not edit `scripts/check-dependencies.mjs` to allow an edge without an ADR
   in `docs/architecture/decisions/`.
4. Do not add a dependency when the standard library covers the need.
5. Do not run `npm install` or `yarn`. Use pnpm only.
6. Before you finish, run `pnpm check`. It must pass, and it must pass for the
   reason you expect, not because a rule was removed.
