# 0010 — Multimodal package for media handling

- Status: accepted
- Date: 2026-12-18

## Context

Phase 9 will need to handle multimodal inputs. Without a named package and
defined dependencies, that work would either spread across the app or create an
undocumented module and an unenforced edge.

## Decision

Add the workspace package `@genpilot/multimodal` at `packages/multimodal/`.
It may import `@genpilot/ai-engine`, `@genpilot/shared`, `@genpilot/types` and
`@genpilot/config`. Only `apps/web` imports it. It must not call providers
directly, access the database, read environment values or use React.

## Consequences

- Multimodal handling has one owner and a documented place in the graph.
- The dependency check enforces the allowed edges before the package is created.
- A new provider or storage rule still requires its own ADR.
