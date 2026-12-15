# Setup

## Requirements

- Node.js 20.11 or newer (CI uses Node 22)
- pnpm 9.15.4

## First install

```bash
git clone git@github.com:<owner>/genpilot-v2.git
cd genpilot-v2
pnpm install --frozen-lockfile
cp .env.example .env.local
pnpm dev
```

The app starts at http://localhost:3000.

## Verify the foundation

```bash
pnpm check
```

This runs, in order:

1. `check:structure` — required folders and files exist.
2. `check:dependencies` — no forbidden imports, no cycles.
3. `format:check` — every file matches Prettier.
4. `lint` — ESLint with import boundary rules.
5. `typecheck` — `tsc --noEmit` in every package.
6. `typecheck:tests` — typecheck the test folder.
7. `test` — unit and integration tests. The database tests apply every
   migration and the seed to Postgres in memory (`@electric-sql/pglite`), so
   they need no Docker, no network and no `.env.local`.
8. `build` — Next.js production build.

## Common problems

| Problem                   | Fix                                              |
| ------------------------- | ------------------------------------------------ |
| `pnpm: command not found` | `npm install -g pnpm@9.15.4`                     |
| Lockfile out of date      | Run `pnpm install` and commit `pnpm-lock.yaml`   |
| Port 3000 busy            | `pnpm --filter @genpilot/web dev -- -p 3001`     |
| Slow install              | The pnpm store is reused after the first install |
| `format:check` fails      | Run `pnpm format` and commit the result          |
| A test fails on CI only   | Check the Node version: CI uses Node 22          |
