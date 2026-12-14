# GenPilot v2

Monorepo base for GenPilot. The first phases deliver the technical foundation:
folder structure, pnpm workspace, TypeScript, a Next.js app that starts, import
rules, split environment config, unit tests and a CI pipeline that runs on every
pull request.

The interface is a working shell: chat panel, settings screen, light and dark
themes. The AI, the data and the builder come in later phases.

## Requirements

- Node.js 20.11 or newer
- pnpm 9 (`npm install -g pnpm@9.15.4`)

## Quick start

```bash
pnpm install
cp .env.example .env.local
pnpm dev
```

Open http://localhost:3000. The page shows the Phase 1 status screen.

## Structure

```text
genpilot-next/
├── apps/
│   └── web/            # Next.js app (@genpilot/web)
├── apps/
│   └── web/
│       ├── app/        # routes: / (chat) and /settings
│       └── src/        # components, features, styles
├── packages/
│   ├── ui/             # design system: tokens, primitives, forms, feedback, layout
│   ├── shared/         # framework-free helpers and contracts
│   ├── config/         # environment and tool config
│   └── types/          # shared TypeScript types
├── services/           # future server-side services
├── supabase/           # migrations and local CLI config
├── tests/              # cross-package tests
├── docs/               # project documentation
├── scripts/            # repository tooling
├── .github/workflows/  # CI
├── package.json
├── pnpm-workspace.yaml
├── tsconfig.base.json
├── .gitignore
├── .env.example
├── AGENTS.md
└── README.md
```

## Scripts

| Command                   | Purpose                             |
| ------------------------- | ----------------------------------- |
| `pnpm dev`                | Start the web app on port 3000      |
| `pnpm build`              | Build all workspace packages        |
| `pnpm start`              | Start the production build          |
| `pnpm lint`               | Lint with import boundary rules     |
| `pnpm typecheck`          | Typecheck all packages              |
| `pnpm check:structure`    | Validate the required folder layout |
| `pnpm check:dependencies` | Check module boundaries and cycles  |
| `pnpm format`             | Format every file with Prettier     |
| `pnpm format:check`       | Fail if a file is not formatted     |
| `pnpm test`               | Run unit and integration tests      |
| `pnpm test:unit`          | Run the unit tests only             |
| `pnpm check`              | Run every check, in order           |

## Imports and aliases

Workspace packages are imported by name:

```ts
import { Button } from "@genpilot/ui";
import { cn } from "@genpilot/shared";
import { loadEnv } from "@genpilot/config";
import type { AppEnvironment } from "@genpilot/types";
```

Inside `apps/web`, `@/*` maps to `apps/web/src` and `@app/*` to `apps/web/app`.
ESLint rejects relative imports that climb out of a package and imports that
reach into another package's `src` or `dist`.

## Environments

- `APP_ENV=development` — defaults allowed, Supabase values may be empty.
- `APP_ENV=production` — `NEXT_PUBLIC_APP_URL`, `NEXT_PUBLIC_SUPABASE_URL` and
  `NEXT_PUBLIC_SUPABASE_ANON_KEY` are required; `loadEnv()` throws without them.

Copy `.env.example` to `.env.local`. Never commit real values.

## Tests

`tests/unit` holds tests for one function or module. `tests/integration` holds
tests that cross a package boundary. Both run with Vitest.

## CI

Four workflows run on every push and pull request to `main`:

| Workflow        | Checks                                      |
| --------------- | ------------------------------------------- |
| `lint.yml`      | Structure, dependencies, formatting, ESLint |
| `typecheck.yml` | TypeScript in packages and in tests         |
| `test.yml`      | Unit and integration tests                  |
| `build.yml`     | Next.js production build                    |

The `main` branch is protected: a pull request needs all four checks green
before it can merge.

## Docs

- [docs/setup.md](docs/setup.md)
- [docs/architecture.md](docs/architecture.md)
- [docs/conventions.md](docs/conventions.md)
- [docs/roadmap.md](docs/roadmap.md)
- [AGENTS.md](AGENTS.md)
