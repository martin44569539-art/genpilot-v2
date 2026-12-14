# Roadmap

## Phase 1 — Repository structure (done)

- [x] Private repository and pnpm workspace
- [x] TypeScript base config and path aliases
- [x] Next.js app in `apps/web`
- [x] Shared packages: `ui`, `shared`, `config`, `types`
- [x] Import boundary rules in ESLint
- [x] Development and production environment split
- [x] Initial docs, AGENTS.md and README
- [x] Empty app that starts and builds
- [x] CI: structure, lint, typecheck, build

Out of scope in this phase: chat, AI, working Supabase, builder, agents and
deploys.

## Phase 2 — Architecture and system rules (done)

- [x] System overview: parts, layers, runtime view
- [x] Module boundaries: responsibility per module, allowed imports
- [x] Dependency rules: graph, forbidden edges, enforcement
- [x] Data flow: validation, secrets, error mapping
- [x] API conventions: routes, bodies, errors, versioning, contracts
- [x] Decision record folder with the first four decisions
- [x] Naming conventions
- [x] Rules for programming agents
- [x] Automated boundary and cycle check (`pnpm check:dependencies`)

Condition met: every module has a defined responsibility and limit, and the
import graph has no cycles.

Out of scope in this phase: any product feature.

## Phase 3 — Quality and automation (done)

- [x] Four CI workflows: lint, typecheck, test, build
- [x] ESLint with import boundary rules
- [x] Prettier, checked in CI
- [x] Strict TypeScript in packages and in tests
- [x] Vitest, with `tests/unit` and `tests/integration`
- [x] CI runs on every pull request
- [x] Protected `main`: four required checks before merge

Condition met: a wrong change fails a check before it can merge.

Out of scope in this phase: coverage thresholds, end-to-end tests and release
workflows.

## Phase 4 — Visual system and base frontend (done)

- [x] Design tokens and light/dark themes in `packages/ui/src/tokens`
- [x] Component folders: `primitives`, `forms`, `feedback`, `layout`, `components`
- [x] App folders: `src/components`, `src/features`, `src/styles`
- [x] Sidebar, header, main panel and navigation
- [x] Buttons, inputs, textarea, switch, field and modal
- [x] Notifications, loading states, skeletons and empty states
- [x] Responsive shell: fixed sidebar on desktop, drawer on small screens
- [x] Basic accessibility: skip link, labels, focus ring, live regions, reduced motion

Condition met: one visual system, used by every screen, on mobile and desktop.

Out of scope in this phase: real chat, AI calls and data.

## Next phases (planned, not started)

1. Supabase schema and local stack.
2. Authentication and user profiles.
3. The project builder.
4. AI generation and agent execution.
5. Deployment targets and observability.
