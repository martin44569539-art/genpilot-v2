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

## Phase 5 — Security and authentication (done)

- [x] `packages/security` with `authentication`, `authorization`, `sessions`,
      `permissions`, `validation`, `secrets` and `audit`
- [x] Supabase Auth behind the `AuthGateway` port
- [x] Sign-in, sign-out, password recovery and password change
- [x] Private operator account: only the allowlist may enter
- [x] `proxy.ts` in `apps/web` guards every request before it renders
- [x] Protected endpoints: 401 without a session, 403 without the permission
- [x] Permission catalog with roles and a per-route permission
- [x] Credentials: startup guard, secret scan, masked log values
- [x] Audit trail for sign-in, sign-out, recovery and denied access

Condition met: authorized and unauthorized access are both checked by tests,
and no private route answers without a session. The route coverage test reads
the App Router tree, so a new page cannot skip the guard.

Out of scope in this phase: user profiles, teams, account management screens
and row-level policies in the database.

## Phase 6 — Database and persistence (done)

- [x] `packages/database` with `schema`, `migrations`, `repositories`, `types`,
      `policies` and `storage`
- [x] `supabase/migrations` with one small migration per domain
- [x] Tables for users and operators, workspaces, projects, applications,
      configurations, library, conversations, build requests, artifacts,
      execution jobs, deployments and audit
- [x] Row-level policies on every table and on storage objects
- [x] Private buckets `artifacts` and `library` with workspace paths
- [x] `DatabaseClient` port and repositories for every domain
- [x] Supabase adapter in `apps/web`, session-scoped so policies apply
- [x] Declarative schema and policy catalogs checked against the SQL catalog
- [x] Seed data in `supabase/seed/seed.sql`, safe to run more than once
- [x] Tests on real Postgres in memory: clean migrations, relations, RLS and
      persistence for every domain

Condition met: migrations are clean, row-level security is checked by tests,
relations match the declared map, and every repository persists and reads its
domain with no network and no `.env.local`.

Out of scope in this phase: chat UI, AI calls, the builder, jobs that run,
deploys and account management screens.

## Phase 7 — Project management and data screens (done)

- [x] `packages/project-manager` with framework-free use cases over `DatabaseClient`
- [x] Dashboard with counters, quick actions and recent items
- [x] Projects: list, search, filter, create, edit, delete
- [x] Applications: create, update, delete and list per project
- [x] Library: list, search, filter, upload and edit resources
- [x] Workspace settings: name, slug and member list (owner only)
- [x] Chat preview moved to `/chat`
- [x] Server actions with edge validation, permissions and workspace roles
- [x] Data persisted in Supabase under row-level policies

Condition met: the first usable product screens read and write real data with
no network dependency in tests, and every screen checks the session itself.

Out of scope in this phase: real chat, AI calls, the builder, agents and
deploys.

## Phase 8 — AI engine (done)

- [x] `packages/ai-engine` with `core`, `providers`, `registry`, `model-catalog`,
      `model-selector`, `preferences`, `prompts` and `orchestration`
- [x] Providers: OpenRouter, Groq, Gemini and Mistral
- [x] A provider without an API key reports `unconfigured` and makes no request
- [x] Server-side API keys only; never logged or included in errors
- [x] `AiResult` carries timeouts, output limits and provider errors
- [x] Manual and function-based model selection, plus stored preferences

Condition met: one shared infrastructure serves every AI provider, and only
`apps/web` imports the package.

Out of scope in this phase: AI calls in product screens, agents, the builder
and deploys.

## Phase 9 — Chat and conversations (done)

- [x] `packages/chat` with `chat`, `conversations`, `messages`, `context` and
      `provider-adapters`
- [x] Persistent conversations: create, load, continue, rename, archive,
      restore, delete and link to projects and applications
- [x] Messages with user/assistant rows, status, request ids, dedupe, edits,
      cancellation and recovery after an interruption
- [x] Streaming with `ReadableStream`, `Request`, `Response` and
      `AbortController`; no Vercel-only API
- [x] Provider and model switch keeping history; typed provider errors and
      retry in place
- [x] Thinking, Coding and Creative modes with their own instructions
- [x] Bounded context with project/application information and a placeholder
      for Phase 10 attachments
- [x] Unified responsive chat UI with history, selectors, streaming states,
      errors, retry and mobile drawer
- [x] Migration `20261215000014_chat_state.sql`; existing tables and policies
      reused

Condition met: a conversation can be recovered and continued without losing
its context, even after changing provider or model.

Out of scope in this phase: multimodal attachments (Phase 10), the builder,
agents and deploys.

## Phase 10 — Multimodal inputs (done)

- [x] `packages/multimodal` with validation, file processing, document parsing,
      image understanding, audio and context bridge
- [x] Upload endpoint `POST /api/v1/attachments` with text extraction
- [x] Private bucket `attachments` with workspace policies
- [x] Real audio transcription (Groq Whisper) and image description (Gemini vision)
- [x] Attachment metadata persisted in `messages.metadata`

## Phase 11 — Application builder and AI agents (done)

- [x] `packages/builder` with instruction parsing, build planning and execution
- [x] Database entities `agents` and `agent_tools` with RLS
- [x] Primary agent created per application with authorized tools
- [x] Integration test for a full build
- [x] Requirement-driven code generation

## Phase 12 — Files, knowledge, versions and generated projects (done)

- [x] Migration 0016 with application versions, artifact versions, knowledge sources and chunks
- [x] Repositories for versions and knowledge
- [x] `packages/knowledge` with chunking, text search and version helpers
- [x] RLS and isolation tests
- [x] Unit and integration tests

## Phase 13 — Runtime, agents and MCP execution (done)

- [x] `packages/runtime` with build runner, app runtime, agent runtime, MCP manager, sessions, limits and secrets
- [x] Unit tests for runtime modules
- [x] ADR 0015 and runtime documentation

## Next phases (planned, not started)

1. Phase 14 — Deployment targets and observability.
