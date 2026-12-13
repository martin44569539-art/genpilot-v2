# GenPilot v2

Monorepo base for GenPilot. Phase 1 delivers the technical foundation: folder
structure, pnpm workspace, TypeScript, a Next.js app that starts, import rules,
split environment config and an initial CI pipeline.

No product features yet: no chat, no AI, no working Supabase, no builder, no
agents, no deploys.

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

The first `pnpm install` writes `pnpm-lock.yaml`. Commit that file so installs
stay reproducible.

## Structure

```text
genpilot-next/
├── apps/
│   └── web/            # Next.js app (@genpilot/web)
├── packages/
│   ├── ui/             # shared React components
│   ├── shared/         # framework-free helpers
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

| Command                | Purpose                                    |
| ---------------------- | ------------------------------------------ |
| `pnpm dev`             | Start the web app on port 3000             |
| `pnpm build`           | Build all workspace packages               |
| `pnpm start`           | Start the production build                 |
| `pnpm lint`            | Lint with import boundary rules            |
| `pnpm typecheck`       | Typecheck all packages                     |
| `pnpm check:structure` | Validate the required folder layout        |
| `pnpm check`           | Structure + lint + typecheck + build       |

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

## CI

`.github/workflows/ci.yml` runs on pushes and pull requests to `main`:
install, structure check, lint, typecheck and build.

## Docs

- [docs/setup.md](docs/setup.md)
- [docs/architecture.md](docs/architecture.md)
- [docs/conventions.md](docs/conventions.md)
- [docs/roadmap.md](docs/roadmap.md)
- [AGENTS.md](AGENTS.md)
