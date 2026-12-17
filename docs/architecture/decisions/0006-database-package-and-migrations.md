# 0006 — A database package, one migration per domain, policies in SQL

- Status: accepted
- Date: 2026-12-15

## Context

Phase 6 must prepare the storage of twelve domains before the modules that use
them exist: users and operators, workspaces, projects, applications,
configurations, library, conversations, build requests, artifacts, execution
jobs, deployments and audit. The database is Supabase Postgres. Two forces
shape the design: row-level policies are the last guard for every tenant, and
the data layer must be testable with no network, no Docker and no
`.env.local`.

The existing graph has `security` beside `ui` and `config`, and only the app
imports it. Data access needs the same shape: a home for types, schema
metadata, policies and repositories, without coupling the rules to a Supabase
client.

## Decision

Create `packages/database` (`@genpilot/database`) with six folders: `schema`,
`migrations`, `repositories`, `types`, `policies` and `storage`. The package
imports no other package. Its repositories are functions over a
`DatabaseClient` port, and the adapter lives in `apps/web`
(`createSupabaseDatabaseClient`), using the session-scoped server client so
row-level policies run as the signed-in user.

The SQL files stay in `supabase/migrations`, one small migration per domain.
`packages/database/migrations/manifest.ts` lists them; a schema test applies
each file in turn and checks that it creates only its domain's tables. Every
migration enables row-level security, defines its policies and its grants, and
avoids depending on a later migration. `POLICY_MATRIX` and `RELATIONS` in the
package are compared with the Postgres catalog (`pg_policy` and the foreign-key
tables), so the catalog and the SQL cannot drift apart.

Tests use `@electric-sql/pglite`, a real Postgres compiled to WebAssembly. A
small prelude provides what Supabase adds around the schema: `auth.users`,
`auth.uid()`, the storage tables and the `anon`, `authenticated` and
`service_role` roles. Tests apply every migration, switch role and claim, and
run the repositories. Only the seed test loads the seed, after running
`supabase/seed/local.sql` to opt in.

The dependency graph gains two edges: `pkg:database -> (nothing)` and
`app:web -> pkg:database`. Services are not allowed to import it yet; a later
phase that gives them database work adds that edge with a new decision.

## Consequences

Easy: the whole schema and its policies are verified offline, including tenant
isolation, role rules, cascades and every repository; a change to a table or a
policy that the catalog does not mention fails the test; the app talks to one
data port, so a fake or a local Postgres can replace Supabase in tests.

Hard: the SQL catalog and the TypeScript catalogs (`TABLE_NAMES`, `RELATIONS`,
`POLICY_MATRIX`, `MIGRATIONS`) must change in the same commit; a new helper
function used by a policy must be created in the same migration as the table
that uses it; PGlite runs one connection, so the repository functions must not
require interactive transactions in tests.

Accepted: `storage.objects` policies depend on a prelude that mirrors
Supabase's storage schema; a Supabase change there may need a matching prelude
update. The package grows a test-only dependency on PGlite at the workspace
root, not in the shipped app bundle.
