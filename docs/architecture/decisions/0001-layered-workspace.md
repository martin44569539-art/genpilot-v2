# 0001 — Layered workspace with a one-way dependency graph

- Status: accepted
- Date: 2026-12-13

## Context

The product will grow into many features: projects, a builder, AI generation
and agents. Without a fixed direction, shared code becomes a bag of files that
every part imports, and a change in one feature breaks another.

## Decision

Modules are layered `types` -> `shared` -> `config` -> `ui` -> `web`, with
services depending on `types`, `shared` and `config`. Arrows point one way
only. The graph is enforced by ESLint and by `pnpm check:dependencies`.

## Consequences

- A cycle is impossible without editing the check, which requires an ADR.
- Shared code has an obvious home: the lowest layer that can run it.
- A new edge costs an ADR, so the graph grows on purpose.
- Some code needs a move when it is discovered to sit in the wrong layer. This
  is the intended cost.
