# 0004 — App and services are separate deployables

- Status: accepted
- Date: 2026-12-13

## Context

Some work must outlive a request: file generation, long jobs, scheduled tasks.
Putting it in a request handler makes the app slow and fragile. Importing it
into the app hides the process boundary and couples the two release cycles.

## Decision

`apps/web` and `services/*` never import each other. They share types from
`packages/shared` and `packages/types` and talk over HTTP or a queue. Each has
its own deployment and its own scaling.

## Consequences

- The app stays fast and stateless.
- A service can restart without a redeploy of the app.
- Shared contracts must be versioned, because the two sides deploy at
  different times.
- A local setup needs more than one process when a service exists. Document it
  before the first service lands.
