# 0003 — Versioned HTTP APIs with a single error envelope

- Status: accepted
- Date: 2026-12-13

## Context

Later phases add services and external callers. Without a version and a stable
error shape, every change is a breaking change and every client writes its own
error handling.

## Decision

Every HTTP surface lives under `/api/v1`, returns `{ data }` or
`{ error: { code, message, details, requestId } }`, and treats `code` as the
stable contract. A breaking change moves to `/api/v2`.

## Consequences

- Clients branch on `code`, not on text, so messages can change safely.
- One place to log and to redact errors.
- Two versions may run side by side during a migration.
- A new endpoint starts at `v1` only when it can keep its promise; experimental
  shapes stay internal until they are stable.
