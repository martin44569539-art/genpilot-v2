-- Domain: execution jobs — background work for builds, previews, deploys and cleanup.

create type public.job_kind as enum ('build', 'preview', 'deploy', 'cleanup');

create type public.job_status as enum ('queued', 'running', 'succeeded', 'failed', 'cancelled');

create table public.execution_jobs (
  id uuid primary key default gen_random_uuid(),
  application_id uuid not null references public.applications (id) on delete cascade,
  build_request_id uuid references public.build_requests (id) on delete set null,
  kind public.job_kind not null,
  status public.job_status not null default 'queued',
  attempts smallint not null default 0 check (attempts between 0 and 10),
  max_attempts smallint not null default 3 check (max_attempts between 1 and 10),
  scheduled_at timestamptz not null default now(),
  started_at timestamptz,
  finished_at timestamptz,
  error_code text check (error_code is null or error_code ~ '^[a-z][a-z0-9_]{1,63}$'),
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint execution_jobs_finish_after_start check (
    finished_at is null or started_at is null or finished_at >= started_at
  )
);

create index execution_jobs_application_idx on public.execution_jobs (application_id, created_at desc);
create index execution_jobs_queue_idx on public.execution_jobs (status, scheduled_at);

create trigger execution_jobs_set_updated_at
before update on public.execution_jobs
for each row execute function public.set_updated_at();

alter table public.execution_jobs enable row level security;

create policy execution_jobs_select on public.execution_jobs
  for select to authenticated
  using (public.is_workspace_member(public.workspace_of_application(application_id)));

create policy execution_jobs_insert on public.execution_jobs
  for insert to authenticated
  with check (
    public.can_write_workspace(public.workspace_of_application(application_id))
    and (created_by is null or created_by = auth.uid())
  );

create policy execution_jobs_update on public.execution_jobs
  for update to authenticated
  using (public.can_write_workspace(public.workspace_of_application(application_id)))
  with check (public.can_write_workspace(public.workspace_of_application(application_id)));

create policy execution_jobs_delete on public.execution_jobs
  for delete to authenticated
  using (public.is_workspace_owner(public.workspace_of_application(application_id)));

grant select, insert, update, delete on public.execution_jobs to authenticated;
grant all on public.execution_jobs to service_role;
