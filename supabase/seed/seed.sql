-- GenPilot local seed. Safe to run more than once.
-- The two demo accounts have no usable password. Use them to inspect data,
-- not to sign in. A real operator is created in the Supabase dashboard.

-- Demo auth users. The auth trigger creates their profiles.
insert into auth.users (instance_id, id, aud, role, email, raw_user_meta_data)
values
  (
    '00000000-0000-0000-0000-000000000000',
    '11111111-1111-4111-8111-111111111111',
    'authenticated',
    'authenticated',
    'operator@example.local',
    '{"display_name":"Local Operator"}'::jsonb
  ),
  (
    '00000000-0000-0000-0000-000000000000',
    '22222222-2222-4222-8222-222222222222',
    'authenticated',
    'authenticated',
    'member@example.local',
    '{"display_name":"Local Member"}'::jsonb
  )
on conflict (id) do nothing;

update public.profiles
set role = 'operator', display_name = 'Local Operator'
where id = '11111111-1111-4111-8111-111111111111';

insert into public.operators (user_id, email)
values ('11111111-1111-4111-8111-111111111111', 'operator@example.local')
on conflict (user_id) do nothing;

-- Workspace. The workspace trigger makes the creator its owner.
insert into public.workspaces (id, name, slug, created_by)
values (
  '33333333-3333-4333-8333-333333333333',
  'GenPilot Demo',
  'genpilot-demo',
  '11111111-1111-4111-8111-111111111111'
)
on conflict (id) do nothing;

insert into public.workspace_members (workspace_id, user_id, role)
values (
  '33333333-3333-4333-8333-333333333333',
  '22222222-2222-4222-8222-222222222222',
  'editor'
)
on conflict (workspace_id, user_id) do nothing;

insert into public.projects (id, workspace_id, name, slug, description, created_by)
values (
  '44444444-4444-4444-8444-444444444444',
  '33333333-3333-4333-8333-333333333333',
  'Demo project',
  'demo-project',
  'Seeded project for local work.',
  '11111111-1111-4111-8111-111111111111'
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
  '11111111-1111-4111-8111-111111111111'
)
on conflict (id) do nothing;

insert into public.configurations (id, application_id, environment, key, value, created_by)
values (
  '66666666-6666-4666-8666-666666666666',
  '55555555-5555-4555-8555-555555555555',
  'development',
  'APP_TITLE',
  '"Demo app"'::jsonb,
  '11111111-1111-4111-8111-111111111111'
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
  '11111111-1111-4111-8111-111111111111'
)
on conflict (id) do nothing;

insert into public.conversations (id, workspace_id, project_id, application_id, title, created_by)
values (
  '88888888-8888-4888-8888-888888888888',
  '33333333-3333-4333-8333-333333333333',
  '44444444-4444-4444-8444-444444444444',
  '55555555-5555-4555-8555-555555555555',
  'Demo conversation',
  '11111111-1111-4111-8111-111111111111'
)
on conflict (id) do nothing;

insert into public.messages (id, conversation_id, role, content, created_by)
values (
  '99999999-9999-4999-8999-999999999999',
  '88888888-8888-4888-8888-888888888888',
  'user',
  'Build a landing page for the demo app.',
  '11111111-1111-4111-8111-111111111111'
)
on conflict (id) do nothing;

insert into public.build_requests (id, project_id, application_id, conversation_id, prompt, status, requested_by)
values (
  'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
  '44444444-4444-4444-8444-444444444444',
  '55555555-5555-4555-8555-555555555555',
  '88888888-8888-4888-8888-888888888888',
  'Build a landing page for the demo app.',
  'succeeded',
  '11111111-1111-4111-8111-111111111111'
)
on conflict (id) do nothing;

insert into public.artifacts (id, application_id, build_request_id, kind, name, storage_path, mime_type, size_bytes, created_by)
values (
  'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',
  '55555555-5555-4555-8555-555555555555',
  'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
  'file',
  'index.html',
  '33333333-3333-4333-8333-333333333333/demo/index.html',
  'text/html',
  128,
  '11111111-1111-4111-8111-111111111111'
)
on conflict (id) do nothing;

insert into public.execution_jobs (id, application_id, build_request_id, kind, status, attempts, max_attempts, started_at, finished_at, created_by)
values (
  'cccccccc-cccc-4ccc-8ccc-cccccccccccc',
  '55555555-5555-4555-8555-555555555555',
  'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
  'build',
  'succeeded',
  1,
  3,
  '2026-12-15T10:00:00Z',
  '2026-12-15T10:01:00Z',
  '11111111-1111-4111-8111-111111111111'
)
on conflict (id) do nothing;

insert into public.deployments (id, application_id, artifact_id, environment, status, version, url, deployed_by, started_at, finished_at)
values (
  'dddddddd-dddd-4ddd-8ddd-dddddddddddd',
  '55555555-5555-4555-8555-555555555555',
  'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',
  'preview',
  'live',
  '0.1.0',
  'https://demo.preview.example.test',
  '11111111-1111-4111-8111-111111111111',
  '2026-12-15T10:02:00Z',
  '2026-12-15T10:03:00Z'
)
on conflict (id) do nothing;

insert into public.audit_events (id, workspace_id, actor_id, action, entity_type, entity_id, metadata)
values (
  'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee',
  '33333333-3333-4333-8333-333333333333',
  '11111111-1111-4111-8111-111111111111',
  'seed.loaded',
  'workspace',
  '33333333-3333-4333-8333-333333333333',
  '{"source":"supabase/seed/seed.sql"}'::jsonb
)
on conflict (id) do nothing;
