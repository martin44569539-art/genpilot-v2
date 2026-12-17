-- Explicit opt-in for the local demo seed.
-- Pass this file together with seed.sql only on a disposable local stack:
--   supabase db reset --sql-paths ./seed/local.sql --sql-paths ./seed/seed.sql
select set_config('genpilot.seed', 'local', false);
