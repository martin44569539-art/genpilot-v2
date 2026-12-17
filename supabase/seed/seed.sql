-- GenPilot V2 seed: safe single-user fixtures for a disposable local database.
-- Does not create auth.users, demo credentials, or operator privileges.
-- Requires an explicit opt-in from supabase/seed/local.sql and exactly one auth
-- user. Automatic seeding is disabled in supabase/config.toml so staging and
-- production resets never insert demo data by default.
-- The existing user's profile is created as a member by default; operator
-- access must be granted explicitly outside this seed.

do $seed$
declare
  v_user_id uuid;
  v_email text;
  v_user_count integer;
begin
  if current_setting('genpilot.seed', true) is distinct from 'local' then
    raise notice 'GenPilot seed skipped: opt in with supabase/seed/local.sql on a local database.';
    return;
  end if;

  select count(*) into v_user_count from auth.users;

  if v_user_count <> 1 then
    raise notice 'GenPilot seed skipped: expected exactly one auth.users row, found %.', v_user_count;
    return;
  end if;

  select id, lower(email)
    into v_user_id, v_email
  from auth.users
  limit 1;

  if v_email is null then
    raise notice 'GenPilot seed skipped: the existing auth user has no email.';
    return;
  end if;

  -- Backfill the profile for a user created before the identity migration.
  -- Never change an existing role or create an operators row.
  insert into public.profiles (id, email, display_name)
  values (
    v_user_id,
    v_email,
    coalesce(
      nullif((select raw_user_meta_data ->> 'display_name' from auth.users where id = v_user_id), ''),
      split_part(v_email, '@', 1)
    )
  )
  on conflict (id) do nothing;

  insert into public.workspaces (id, name, slug, created_by)
  values (
    '33333333-3333-4333-8333-333333333333',
    'GenPilot Workspace',
    'genpilot-workspace',
    v_user_id
  )
  on conflict (id) do nothing;

  insert into public.projects (id, workspace_id, name, slug, description, created_by)
  values (
    '44444444-4444-4444-8444-444444444444',
    '33333333-3333-4333-8333-333333333333',
    'Demo project',
    'demo-project',
    'Seeded project for local development.',
    v_user_id
  )
  on conflict (id) do nothing;

  insert into public.applications (id, project_id, name, slug, framework, status, created_by)
  values (
    '55555555-5555-4555-8555-555555555555',
    '44444444-4444-4444-8444-444444444444',
    'Demo app',
    'demo-app',
    'next',
    'ready',
    v_user_id
  )
  on conflict (id) do nothing;

  insert into public.configurations (id, application_id, environment, key, value, created_by)
  values (
    '66666666-6666-4666-8666-666666666666',
    '55555555-5555-4555-8555-555555555555',
    'development',
    'APP_TITLE',
    '"Demo app"'::jsonb,
    v_user_id
  )
  on conflict (id) do nothing;

  insert into public.library_items (id, workspace_id, kind, name, slug, description, content, status, created_by)
  values (
    '77777777-7777-4777-8777-777777777777',
    '33333333-3333-4333-8333-333333333333',
    'template',
    'Landing page',
    'landing-page',
    'Starter template for a product landing page.',
    '{"sections":["hero","features","footer"]}'::jsonb,
    'published',
    v_user_id
  )
  on conflict (id) do nothing;

  insert into public.conversations (id, workspace_id, project_id, application_id, title, created_by)
  values (
    '88888888-8888-4888-8888-888888888888',
    '33333333-3333-4333-8333-333333333333',
    '44444444-4444-4444-8444-444444444444',
    '55555555-5555-4555-8555-555555555555',
    'Demo conversation',
    v_user_id
  )
  on conflict (id) do nothing;

  insert into public.messages (id, conversation_id, role, content, created_by)
  values (
    '99999999-9999-4999-8999-999999999999',
    '88888888-8888-4888-8888-888888888888',
    'user',
    'Build a landing page for the demo app.',
    v_user_id
  )
  on conflict (id) do nothing;

  raise notice 'GenPilot seed completed for the single existing auth user. No operator role was granted.';
end
$seed$;
