# AGENTS.md

Guidance for AI agents and contributors in this repository.

## Scope of the current phase

Phases 1 to 4 build the foundation: layout, rules, documentation, tests, CI and
the visual system. Phase 5 adds authentication and authorization with Supabase
Auth, used through `packages/security`. Phase 6 adds the database schema,
row-level policies and the data layer through `packages/database` and
`supabase/`. Phase 7 adds project management, Phase 8 adds `packages/ai-engine`
and Phase 9 adds persistent chat through `packages/chat`. Do not add multimodal
inputs, the builder, agents or deploys until a later phase asks for them.

## Layout

- `apps/web` — Next.js App Router app (`@genpilot/web`).
- `packages/ui` — shared React components.
- `packages/database` — data port, repositories, domain types, schema catalog,
  policy matrix, migration manifest and storage path rules. No provider, no
  framework.
- `packages/security` — authentication, authorization, sessions, permissions,
  validation, secrets and audit rules. No provider, no framework.
- `packages/shared` — framework-free helpers and contracts.
- `packages/config` — environment loading and shared tool config.
- `packages/types` — shared TypeScript types.
- `packages/ai-engine` — provider infrastructure, model catalogs, selection,
  prompts, usage and streaming. No React, no database.
- `packages/chat` — conversations, messages, context, modes, provider adapters
  and streaming orchestration over `ai-engine` and `database`. No React.
- `packages/multimodal` — multimodal input handling and helpers for AI tasks,
  built on `packages/ai-engine`. No provider calls, no database, no React.
- `services` — future server-side services.
- `supabase` — SQL migrations (one small file per domain), policies and seed.
- `tests/unit` — tests for one function or module.
- `tests/integration` — tests that cross a package boundary.
- `docs` — project documentation, including `docs/architecture/`.
- `scripts` — repository tooling.

## Read first

| Need                                 | Read                                     |
| ------------------------------------ | ---------------------------------------- |
| The parts and their layers           | `docs/architecture/system-overview.md`   |
| Tables, policies and the data layer  | `docs/architecture/database.md`          |
| What a module may import             | `docs/architecture/module-boundaries.md` |
| The dependency graph and its reasons | `docs/architecture/dependency-rules.md`  |
| How data and errors move             | `docs/architecture/data-flow.md`         |
| Routes, bodies, errors, versioning   | `docs/architecture/api-conventions.md`   |
| Chat, streaming, modes and context   | `docs/architecture/chat.md`              |
| Why a rule exists                    | `docs/architecture/decisions/`           |

## Rules

1. Use pnpm. Never run `npm install` or `yarn`.
2. Import workspace packages by name: `@genpilot/ui`, `@genpilot/shared`,
   `@genpilot/config`, `@genpilot/types`. Do not use relative paths that leave
   the current package or reach into `src/` or `dist/` of another package.
3. Respect the dependency graph: `types` -> `shared` -> `config` -> `ui` ->
   `web`, `security` -> `web`, `database` -> `web`, `ai-engine` -> `web`,
   `chat` -> `database`, `ai-engine`, `shared`, `types` -> `web`, and
   `services/*` may import `types`, `shared` and `config`. Never create a cycle.
   Only `web` may import `security`, `database`, `chat`, `ai-engine` and
   `project-manager`.
4. Export public code from `src/index.ts`. Keep everything else private.
5. Keep TypeScript strict. Do not add `any`, `@ts-ignore` or non-null
   assertions to silence errors.
6. Put environment values in `.env.local` (git-ignored). Add new variable
   names to `.env.example`. Never commit real secrets.
7. Development values may be empty. Production values must be set or the app
   must fail at startup.
8. Validate every external value at the edge, before it reaches the data layer.
9. Return typed results for expected failures. Throw only for bugs and
   outages. Do not leak database or provider errors to the client.
10. Do not add a dependency when the standard library or an existing package
    covers the need.
11. Document a new folder in `docs/architecture/` and register it in
    `scripts/check-structure.mjs`.
12. When a change alters boundaries, data flow or an API contract, add a file
    to `docs/architecture/decisions/`.
13. Format with Prettier, never by hand: `pnpm format`. Do not add style rules
    to ESLint.
14. Add a test for new behavior. Unit tests go in `tests/unit`, tests that
    cross a package boundary go in `tests/integration`. A test passes with no
    network and no `.env.local`.
15. A private page or endpoint checks the session itself. `proxy.ts` is the
    first barrier, not the only one. A new public route must be added to
    `PUBLIC_PAGES` or `PUBLIC_API_ROUTES`; the route coverage test fails
    otherwise.
16. Keep the build clean. Before you finish, run:

    ```bash
    pnpm check
    ```

17. Keep one small SQL migration per domain in `supabase/migrations/`. A
    migration that creates a table enables row-level security and adds its
    policies, helper functions and grants in the same file. Register the file
    in `packages/database/migrations/manifest.ts` and update the catalogs in
    `packages/database/schema/` and `packages/database/policies/`. The schema
    test fails when they disagree with the SQL.
18. Data access goes through repository functions that take a `DatabaseClient`.
    Do not write SQL or Supabase table queries in pages, actions, components
    or route handlers. The Supabase adapter lives in
    `apps/web/src/lib/supabase/database-client.ts`.

## Commands

| Command                   | Purpose                                      |
| ------------------------- | -------------------------------------------- |
| `pnpm install`            | Install all workspace dependencies           |
| `pnpm dev`                | Start the web app on http://localhost:3000   |
| `pnpm build`              | Build every workspace package                |
| `pnpm lint`               | Run ESLint with import rules                 |
| `pnpm typecheck`          | Typecheck every workspace package            |
| `pnpm check:structure`    | Validate the required repository layout      |
| `pnpm check:dependencies` | Validate module boundaries and detect cycles |
| `pnpm check:secrets`      | Fail on a public or committed credential     |
| `pnpm format`             | Format every file with Prettier              |
| `pnpm format:check`       | Fail if a file is not formatted              |
| `pnpm test`               | Run unit and integration tests               |
| `pnpm test:unit`          | Run the unit tests only                      |
| `pnpm test:integration`   | Run the integration tests only               |
| `pnpm check`              | Run all of the above checks                  |
