# Architecture

## Overview

GenPilot v2 is a pnpm workspace monorepo:

- `apps/web` is the only deployable in Phase 1. It uses the Next.js App Router
  and compiles workspace packages from source through `transpilePackages`.
- `packages/*` hold code shared by the app and future services.
- `services/*` will hold server-side packages. The folder is empty for now.
- `supabase/` holds local CLI config and future SQL migrations.

## Dependency direction

```text
apps/web  ->  packages/ui, packages/shared, packages/config, packages/types
services/* -> packages/shared, packages/config, packages/types
config     -> types
ui         -> shared (optional), types
shared     -> types
types      -> (nothing)
```

Rules:

- `types` must not import other packages.
- `shared` must not import React or Next.js.
- `ui` must not import app code.
- The app must not import a package's internal files.

## Import aliases

| Alias | Resolves to |
| --- | --- |
| `@genpilot/ui` | `packages/ui/src/index.ts` |
| `@genpilot/shared` | `packages/shared/src/index.ts` |
| `@genpilot/config` | `packages/config/src/index.ts` |
| `@genpilot/types` | `packages/types/src/index.ts` |
| `@/*` | `apps/web/src/*` |
| `@app/*` | `apps/web/app/*` |

`tsconfig.base.json` defines the package aliases. `apps/web/tsconfig.json`
adds the app-local aliases. ESLint blocks cross-package relative imports and
imports into another package's `src` or `dist`.

## Configuration stages

`packages/config/src/env.ts` loads settings from an explicit source object, so
it works in Next.js, in scripts and in tests.

- Development and test: `NEXT_PUBLIC_APP_URL` defaults to
  `http://localhost:3000`; Supabase values may be empty.
- Production: required values are checked and `loadEnv()` throws a clear error
  when one is missing. The app fails fast instead of running half-configured.

Real values live in `.env.local`, which is git-ignored. `.env.example` lists
every name.

## Growth plan

Later phases attach to this base without changing the rules above:

- `supabase/migrations` — schema and policies.
- `services/` — API and background workers.
- `tests/` — unit, integration and end-to-end suites.
