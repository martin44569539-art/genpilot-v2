# Database

The data model, the row-level rules and the data layer. The rules that keep
modules apart are in [dependency-rules.md](./dependency-rules.md); the data
flow is in [data-flow.md](./data-flow.md).

## Where the pieces live

| Path                                           | Holds                                                                     |
| ---------------------------------------------- | ------------------------------------------------------------------------- |
| `supabase/migrations/`                         | SQL migrations, one small file per domain, applied in file name order     |
| `supabase/seed/`                               | Local-only demo data (`seed.sql`), guarded and safe to run more than once |
| `packages/database/schema/`                    | Table names, domains and the declarative foreign-key map                  |
| `packages/database/policies/`                  | Policy matrix: who may select, insert, update and delete each table       |
| `packages/database/types/`                     | Domain types and JSON types                                               |
| `packages/database/repositories/`              | Repository functions over the `DatabaseClient` port                       |
| `packages/database/migrations/`                | Migration manifest; the test compares it with the SQL files and catalog   |
| `packages/database/storage/`                   | Bucket names, limits and object path builders                             |
| `apps/web/src/lib/supabase/database-client.ts` | Supabase adapter for `DatabaseClient`                                     |
| `apps/web/src/lib/supabase/database.ts`        | Request helper: session client plus `DatabaseClient`                      |
| `apps/web/src/lib/supabase/storage-gateway.ts` | Session-scoped upload, list and signed download for the `library` bucket  |
| `apps/web/src/features/data/`                  | `/datos` page forms, validation and server actions                        |
| `packages/project-manager/`                    | Project, application and workspace use cases over `DatabaseClient`        |

`@genpilot/database` imports no other package, like `@genpilot/security`. Only
`apps/web` imports it. See
[ADR 0006](./decisions/0006-database-package-and-migrations.md).

## Tables by domain

Each domain has one migration. A migration creates its tables, helpers,
policies and grants together, so a table is never without its policy.

### identity — `profiles`, `operators`

- `profiles` mirrors `auth.users` one to one. A trigger on `auth.users` inserts
  the profile with a lower-case email and a display name.
- `role` is `operator` or `member`.
- `operators` records operator grants (`active`, `granted_at`, `revoked_at`).
- A user reads their own profile and updates only `display_name` (column
  grant). An operator reads every profile and the operator list. Only the
  service role writes operators.

### workspaces — `workspaces`, `workspace_members`

- `workspaces` has a unique `slug`. The creator becomes an `owner` through an
  `after insert` trigger, so a workspace never exists without an owner.
- `workspace_members` joins users to workspaces with a role: `owner`, `editor`
  or `viewer`.
- The helpers every other policy uses:
  - `is_workspace_member(workspace_id)`
  - `can_write_workspace(workspace_id)` — owner or editor
  - `is_workspace_owner(workspace_id)` — owner only
    They are `security definer`, so a policy can check membership without
    recursing into the policy of `workspace_members`.

### projects — `projects`

- Belongs to a workspace. Unique `(workspace_id, slug)`. Status: `active` or
  `archived`.
- Members read; owners and editors write; owners delete.

### applications — `applications`

- Belongs to a project. Unique `(project_id, slug)`. Status: `draft`,
  `building`, `ready`, `failed`, `archived`.

### configurations — `configurations`

- Belongs to an application, per environment (`development`, `preview`,
  `production`). Unique `(application_id, environment, key)`; `value` is
  `jsonb`.
- `key` is an upper-case name such as `APP_TITLE`. Write access follows the
  application's workspace role.

### library — `library_items`

- Reusable items of a workspace: `component`, `template`, `prompt`, `asset` or
  `snippet`. Unique `(workspace_id, kind, slug)`. Status: `draft`, `published`
  or `archived`.

### conversations — `conversations`, `messages`

- A conversation belongs to a workspace and may point at a project and an
  application. Deleting the project or the application keeps the conversation.
- `conversations.status` is `active` or `archived`; `archived_at` records when
  it was archived.
- `messages` belong to a conversation and are deleted with it. `role` is
  `user`, `assistant`, `system` or `tool`.
- `messages.status` is `pending`, `streaming`, `completed`, `error` or
  `cancelled`. `request_id` identifies a request and is unique per conversation,
  `edited_at` records an edit and `error_code` holds a stable failure code.
- Migration `20261215000014_chat_state.sql` adds these columns and indexes; it
  creates no tables and keeps the existing policies and grants.

### build-requests — `build_requests`

- A user asks for a build: `prompt`, status `queued`, `running`, `succeeded`,
  `failed` or `cancelled`. Points at a project and optionally an application
  and a conversation.

### artifacts — `artifacts`

- Files produced by a build: `file`, `archive`, `diff`, `screenshot` or `log`.
- `storage_path` is unique and must not start with `/` or contain `..`.
- Points at an application and optionally a build request.

### execution-jobs — `execution_jobs`

- Background work: `build`, `preview`, `deploy` or `cleanup`.
- Tracks `attempts`, `max_attempts`, `scheduled_at`, `started_at`,
  `finished_at` and a stable `error_code`. `finished_at` cannot be earlier than
  `started_at`.

### deployments — `deployments`

- A version of an application in `preview` or `production`. Status: `pending`,
  `building`, `live`, `failed` or `rolled_back`.
- Unique `(application_id, environment, version)`. A partial unique index
  allows at most one `live` deployment per application and environment.
- `url` must start with `http://` or `https://`.

### audit — `audit_events`

- Append-only trail: `action`, `entity_type`, `entity_id`, `metadata` and an
  optional workspace and actor.
- Authenticated users may insert an event for themselves and read the events
  of their workspaces. There is no update or delete policy or grant.

### storage — buckets `artifacts` and `library`

- Both buckets are private. `artifacts` allows 50 MB per object; `library`
  allows 10 MB and a MIME allowlist.
- Object paths start with the workspace id: `<workspaceId>/<path>`.
  `buildStoragePath`, `artifactStoragePath` and `libraryStoragePath` build them.
- Policies on `storage.objects` use `workspace_of_storage_path(name)` to find
  the workspace in the first folder: members read, owners and editors write.

## Row-level security

Every table in `public` enables row-level security in the migration that
creates it. The rules are:

1. Policies are for the `authenticated` role. `anon` has no grant, and
   `service_role` bypasses RLS for maintenance, seed and jobs.
2. Read access follows workspace membership. Write access needs `owner` or
   `editor`. Deleting projects, applications, build requests, jobs and
   deployments needs `owner`.
3. A row that names its creator requires `created_by = auth.uid()` on insert.
   A profile update is limited to the `display_name` column by a column grant.
4. Helper functions are `security definer` with a fixed `search_path`, and
   `execute` is revoked from `public` and granted to `authenticated`.
5. `POLICY_MATRIX` in `packages/database/policies` is the catalog. The schema
   test compares it with `pg_policy`: an operation with a rule other than
   `none` must have a policy, and `none` must have none.

A policy does not replace the check in the app. A page or action still checks
the session and the owner first; see
[data-flow.md](./data-flow.md#boundaries-of-trust).

## Data layer

Repositories are plain functions that take a `DatabaseClient` first:

```ts
const result = await createProject(client, {
  workspaceId,
  name: "Demo",
  slug: "demo",
  createdBy: userId,
});
if (!result.ok) return result; // { code: "conflict" | "invalid" | ... }
```

- `DatabaseClient` has `select`, `insert`, `upsert`, `update` and `delete`
  over the table names of the schema. It returns `DatabaseResult<T>`: rows or
  a typed error. It never throws for an expected failure.
- Rows are `snake_case`; repositories map them to the camel-case domain types
  in `packages/database/types` and expose ISO timestamps. No component sees a
  raw row.
- Provider errors are reduced to stable codes by `mapDatabaseErrorCode`:
  `conflict`, `invalid`, `forbidden`, `not_found`, `unavailable` or `unknown`.
  The provider text never leaves the adapter.
- In `apps/web` the adapter is `createSupabaseDatabaseClient`. It uses the
  session-scoped server client (anon key and the user cookie), so Postgres
  evaluates the policies as the signed-in user. The service role is not used
  for user requests.
- In tests the adapter runs the same SQL against Postgres in memory
  (`@electric-sql/pglite`), with a small prelude that provides `auth.users`,
  `auth.uid()`, the storage tables and the three API roles. The tests apply
  every migration, then switch role and claim like Supabase does. Only the seed
  test loads the seed, after running `supabase/seed/local.sql` to opt in.

## Use in the app

The private page `/datos` is the first consumer of the data layer. It calls
`createRequestDatabase()`, then repository functions from `@genpilot/database`,
and its server actions write through the same client. Files go to the private
`library` bucket through `storage-gateway.ts` and are read back with
short-lived signed URLs. See
[ADR 0007](./decisions/0007-web-data-access-and-storage.md).

The Phase 7 screens (`/`, `/proyectos`, `/biblioteca`, `/espacio`) use
`packages/project-manager`, which wraps the repositories with validation and
user-facing results. See
[project-management.md](./project-management.md).

## Adding a table or a column

1. Add a new small migration in `supabase/migrations`, or extend the migration
   of the same domain if that domain is not released yet. Never edit a
   migration that has been applied to a shared project.
2. Enable RLS, add the policies, the helper functions and the grants in the
   same file.
3. Add the table to `TABLE_NAMES` and `TABLE_DOMAINS`, its foreign keys to
   `RELATIONS`, its rules to `POLICY_MATRIX`, and the file to `MIGRATIONS`.
4. Add the domain type and a repository function with a test.
5. Update this file and `supabase/README.md`.

`pnpm test` fails when the manifest, the SQL files, the catalog or the policy
matrix disagree.

## Local use

```bash
supabase start        # needs Docker; no seed by default
supabase db reset --sql-paths ./seed/local.sql --sql-paths ./seed/seed.sql
```

Automatic seeding is off in `supabase/config.toml`. `supabase/seed/local.sql`
sets the explicit local opt-in that `seed.sql` requires, so a reset or push
that passes only `seed.sql` skips it. The seed
also runs only when `auth.users` has exactly one row. It uses that existing
user, creates a profile as a member, and adds a workspace, a project, an
application and one row per remaining domain. It never creates users or
operator grants. Use it to inspect data in a disposable local database, not in
staging or production.
