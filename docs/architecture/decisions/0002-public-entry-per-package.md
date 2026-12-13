# 0002 — One public entry per package

- Status: accepted
- Date: 2026-12-13

## Context

Deep imports (`@genpilot/ui/dist/button`) couple callers to file layout. Every
refactor then becomes a cross-module change, and a private helper turns into an
accidental API.

## Decision

Each package exposes its public API from `src/index.ts`. Everything else is
private. Callers import `@genpilot/<name>`. ESLint blocks imports that reach
into `src` or `dist` of another package.

## Consequences

- Refactoring inside a package is safe.
- The public surface is one file and easy to review.
- A large package may export many names; keep the entry file a list of
  re-exports, not logic.
