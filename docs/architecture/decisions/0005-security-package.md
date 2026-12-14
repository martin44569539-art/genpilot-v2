# 0005 — Security rules in one package, the provider behind a port

- Status: accepted
- Date: 2026-12-14

## Context

Phase 5 must answer who may use the product and what each account may do. The
app needs Supabase Auth, but rules that live inside a page or a route handler
cannot be tested without a network and cannot be reused by a worker. Two more
forces matter: the product has one private operator account, and every private
route must stay closed.

## Decision

Create `packages/security` with seven folders: `authentication`,
`authorization`, `sessions`, `permissions`, `validation`, `secrets` and `audit`.
The package imports nothing at runtime. Supabase Auth sits behind the
`AuthGateway` port, which the app implements in
`apps/web/src/lib/supabase/auth-gateway.ts`. Routes and permissions live in the
package as data (`PUBLIC_PAGES`, `ROLE_PERMISSIONS`), so a route change is a
change in one place and a test can read the App Router tree to prove coverage.

`apps/web` may import `pkg:security`; `pkg:security` imports nothing. The app
checks twice: `proxy.ts` for navigation, and `requireSessionUser()` /
`requirePermission()` inside the page or handler.

## Consequences

Easy: the sign-in, recovery and permission rules are tested with no network and
no `.env.local`; a new provider means one new adapter; a new page must appear in
the public list to be public, so an oversight fails a test.

Hard: two auth checks per request, so a change to the rule must land in both
places (the guard and the page helper). The proxy runs on the Node.js runtime in
Next.js 16, so its cost is a real server call on each navigation.

Accepted: the operator allowlist is configuration, not a database table. A
second operator is a deploy change until a later phase adds account management.
