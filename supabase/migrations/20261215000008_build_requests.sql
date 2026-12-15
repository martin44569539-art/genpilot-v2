-- Domain: build requests — a user asks for a build of an application.

create type public.build_request_status as enum (
  'queued',
  'running',
  'succeeded',
  'failed',
  'cancelled'
);

create table public.build_requests (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects (id) on delete cascade,
  application_id uuid references public.applications (id) on delete cascade,
  conversation_id uuid references public.conversations (id) on delete set null,
  prompt text not null check (char_length(prompt) between 1 and 8000),
  status public.build_request_status not null default 'queued',
  requested_by uuid not null references public.profiles (id) on delete restrict,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index build_requests_application_idx on public.build_requests (application_id, created_at desc);

create trigger build_requests_set_updated_at
before update on public.build_requests
for each row execute function public.set_updated_at();

create function public.workspace_of_build_request(target_build_request_id uuid)
returns uuid
language sql
stable
security definer
set search_path = public
as $$
  select public.workspace_of_project(b.project_id)
  from public.build_requests b
  where b.id = target_build_request_id;
$$;

revoke all on function public.workspace_of_build_request(uuid) from public;
grant execute on function public.workspace_of_build_request(uuid) to authenticated;

alter table public.build_requests enable row level security;

create policy build_requests_select on public.build_requests
  for select to authenticated
  using (public.is_workspace_member(public.workspace_of_project(project_id)));

create policy build_requests_insert on public.build_requests
  for insert to authenticated
  with check (
    public.can_write_workspace(public.workspace_of_project(project_id))
    and requested_by = auth.uid()
  );

create policy build_requests_update on public.build_requests
  for update to authenticated
  using (public.can_write_workspace(public.workspace_of_build_request(id)))
  with check (public.can_write_workspace(public.workspace_of_build_request(id)));

create policy build_requests_delete on public.build_requests
  for delete to authenticated
  using (public.is_workspace_owner(public.workspace_of_build_request(id)));

grant select, insert, update, delete on public.build_requests to authenticated;
grant all on public.build_requests to service_role;
