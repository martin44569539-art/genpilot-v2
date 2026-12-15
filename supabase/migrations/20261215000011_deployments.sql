-- Domain: deployments — releases of an application to a preview or production URL.

create type public.deployment_environment as enum ('preview', 'production');

create type public.deployment_status as enum (
  'pending',
  'building',
  'live',
  'failed',
  'rolled_back'
);

create table public.deployments (
  id uuid primary key default gen_random_uuid(),
  application_id uuid not null references public.applications (id) on delete cascade,
  artifact_id uuid references public.artifacts (id) on delete set null,
  environment public.deployment_environment not null,
  status public.deployment_status not null default 'pending',
  version text not null check (version ~ '^[A-Za-z0-9][A-Za-z0-9._-]{0,63}$'),
  url text check (url is null or url ~ '^https?://'),
  deployed_by uuid references public.profiles (id) on delete set null,
  started_at timestamptz not null default now(),
  finished_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint deployments_application_environment_version_key unique (
    application_id,
    environment,
    version
  ),
  constraint deployments_finish_after_start check (
    finished_at is null or finished_at >= started_at
  )
);

create index deployments_application_idx on public.deployments (application_id, created_at desc);

-- At most one deployment is live per application and environment.
create unique index deployments_live_per_environment_idx
  on public.deployments (application_id, environment)
  where status = 'live';

create trigger deployments_set_updated_at
before update on public.deployments
for each row execute function public.set_updated_at();

alter table public.deployments enable row level security;

create policy deployments_select on public.deployments
  for select to authenticated
  using (public.is_workspace_member(public.workspace_of_application(application_id)));

create policy deployments_insert on public.deployments
  for insert to authenticated
  with check (
    public.can_write_workspace(public.workspace_of_application(application_id))
    and (deployed_by is null or deployed_by = auth.uid())
  );

create policy deployments_update on public.deployments
  for update to authenticated
  using (public.can_write_workspace(public.workspace_of_application(application_id)))
  with check (public.can_write_workspace(public.workspace_of_application(application_id)));

create policy deployments_delete on public.deployments
  for delete to authenticated
  using (public.is_workspace_owner(public.workspace_of_application(application_id)));

grant select, insert, update, delete on public.deployments to authenticated;
grant all on public.deployments to service_role;
