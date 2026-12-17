# 0009 — AI engine package for provider infrastructure

- Status: accepted
- Date: 2026-12-17

## Context

Phase 8 adds the central AI motor. Provider-specific HTTP calls, model
catalogs, selection, prompts and usage logging would otherwise spread across
server actions and future services. The database package must stay
provider-free, and API keys must never reach the browser.

## Decision

Add the workspace package `@genpilot/ai-engine` with folders `core/`,
`providers/`, `registry/`, `model-catalog/`, `model-selector/`,
`preferences/`, `prompts/` and `orchestration/`. The dependency table allows it
to import `@genpilot/config`, `@genpilot/shared`, `@genpilot/types` and
`@genpilot/security`. Only `apps/web` imports it. Provider HTTP calls use the global `fetch` and read API
keys from environment variables through `loadAiCredentials`. Providers without a
key report `unconfigured` and never make a network call.

Each provider implements the same `AiProvider` interface and returns a typed
`AiResult`. Timeouts use `AbortController`, HTTP statuses map to typed errors,
and output limits are checked against the model catalog. Usage is recorded
through `AiUsageLogger`.

## Consequences

- All providers share one interface, so callers can switch providers without
  changing code.
- The package stays framework-free and testable with a mocked `fetch`.
- A new provider requires a folder entry, a catalog and an ADR update, but no
  change to callers.
- The dependency graph gains `web -> ai-engine -> config/shared/types/security`;
  the dependency check enforces it.
