# AGENTS.md

Guidance for AI agents and contributors in this repository.

## Scope of Phase 1

Phase 1 builds the technical foundation only. Do not add chat, AI calls,
a working Supabase connection, the builder, agents, or deploys.

## Layout

- `apps/web` — Next.js App Router app (`@genpilot/web`).
- `packages/ui` — shared React components.
- `packages/shared` — framework-free helpers.
- `packages/config` — environment loading and shared tool config.
- `packages/types` — shared TypeScript types.
- `services` — future server-side services.
- `supabase` — migrations and local CLI config (empty).
- `tests` — cross-package tests.
- `docs` — project documentation.
- `scripts` — repository tooling.

## Rules

1. Use pnpm. Never run `npm install` or `yarn`.
2. Import workspace packages by name: `@genpilot/ui`, `@genpilot/shared`,
   `@genpilot/config`, `@genpilot/types`. Do not use relative paths that leave
   the current package or reach into `src/` or `dist/` of another package.
3. Keep TypeScript strict. Do not add `any`, `@ts-ignore` or non-null
   assertions to silence errors.
4. Put environment values in `.env.local` (git-ignored). Add new variable
   names to `.env.example`. Never commit real secrets.
5. Development values may be empty. Production values must be set or the app
   must fail at startup.
6. Keep the build clean. Before you finish, run:

   ```bash
   pnpm check
   ```

7. Do not add a dependency when the standard library or an existing package
   covers the need.
8. Document new folders in `docs/architecture.md`.

## Commands

| Command              | Purpose                                      |
| -------------------- | -------------------------------------------- |
| `pnpm install`       | Install all workspace dependencies           |
| `pnpm dev`           | Start the web app on http://localhost:3000   |
| `pnpm build`         | Build every workspace package                |
| `pnpm lint`          | Run ESLint with import rules                 |
| `pnpm typecheck`     | Typecheck every workspace package            |
| `pnpm check:structure` | Validate the required repository layout    |
| `pnpm check`         | Run structure, lint, typecheck and build     |
