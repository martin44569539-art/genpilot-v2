# Supabase

The database home of GenPilot.

- `migrations/` — one small SQL migration per domain, applied in file name
  order. Every table enables row-level security in the same migration that
  creates it.
- `seed/seed.sql` — local demo data, guarded and safe to run more than once.
- `seed/local.sql` — explicit opt-in for the local demo seed.
- `config.toml` — Supabase CLI settings for the local stack. Automatic seeding
  is off so staging and production never receive demo data by default.

The TypeScript side (types, repositories, the policy matrix and the migration
manifest) lives in `packages/database`. The model and the rules are in
[docs/architecture/database.md](../docs/architecture/database.md).

## Domains and migrations

| Migration                           | Domain         | Tables                            |
| ----------------------------------- | -------------- | --------------------------------- |
| `20261215000001_identity.sql`       | identity       | `profiles`, `operators`           |
| `20261215000002_workspaces.sql`     | workspaces     | `workspaces`, `workspace_members` |
| `20261215000003_projects.sql`       | projects       | `projects`                        |
| `20261215000004_applications.sql`   | applications   | `applications`                    |
| `20261215000005_configurations.sql` | configurations | `configurations`                  |
| `20261215000006_library.sql`        | library        | `library_items`                   |
| `20261215000007_conversations.sql`  | conversations  | `conversations`, `messages`       |
| `20261215000008_build_requests.sql` | build requests | `build_requests`                  |
| `20261215000009_artifacts.sql`      | artifacts      | `artifacts`                       |
| `20261215000010_execution_jobs.sql` | execution jobs | `execution_jobs`                  |
| `20261215000011_deployments.sql`    | deployments    | `deployments`                     |
| `20261215000012_audit.sql`          | audit          | `audit_events`                    |
| `20261215000013_storage.sql`        | storage        | buckets `artifacts` and `library` |

## Commands

```bash
supabase start        # local stack (needs Docker), no seed by default
supabase db reset --sql-paths ./seed/local.sql --sql-paths ./seed/seed.sql
supabase db push      # apply pending migrations only to the linked project
```

Run the two-file reset only on a disposable local stack. Pass just
`./seed/seed.sql` to staging or production: it skips itself unless
`./seed/local.sql` sets the local opt-in. The seed also needs exactly one
`auth.users` row and never creates users or operator grants.

The tests apply every migration to an in-memory Postgres
(`@electric-sql/pglite`), so they need no Docker, no network and no
`.env.local`. Only the seed test loads the seed, after running
`seed/local.sql` to opt in.
