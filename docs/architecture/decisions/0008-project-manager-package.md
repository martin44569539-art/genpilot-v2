# 0008 — Project manager package for project use cases

- Status: accepted
- Date: 2026-12-16

## Context

Phase 7 adds the first usable screens before AI: a dashboard, project and
application management, the resource library and workspace settings. The rules
of those operations (name and slug validation, status checks, owner-only
workspace updates, messages for the user) would otherwise live inside server
actions in `apps/web`. The data layer in `@genpilot/database` holds
repositories, not use cases, and must stay free of user-facing messages.

## Decision

Add the workspace package `@genpilot/project-manager` with three folders:
`projects/`, `applications/` and `workspace/`. Each folder exports use-case
functions that take a `DatabaseClient`, validate input with helpers from
`@genpilot/shared`, call repository functions from `@genpilot/database` and
return a typed `ManagerResult`: `{ ok: true, data }` or
`{ ok: false, error: { code, message, issues? } }`.

The package imports only `@genpilot/database` and `@genpilot/shared`. Only
`apps/web` imports `@genpilot/project-manager`. Server actions in the app check
the session and permission first, call one use-case function, revalidate the
affected routes and map the result to form state. Pages call the same functions
to read data.

`@genpilot/database` remains provider-free and imports no package. The new edge
is acyclic: `web -> project-manager -> database` and
`project-manager -> shared`.

## Consequences

- Project business rules are testable with the same in-memory Postgres setup
  as the repositories, with no Next.js runtime.
- The app keeps thin server actions and components; no SQL or table query
  enters the app.
- A future phase can call the same use cases from an API handler or a service
  without duplicating validation.
- A new package is one more node in the dependency graph; the dependency check
  and structure check enforce its place.
