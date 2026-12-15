-- Domain: applications — generated apps inside a project.

create type public.application_status as enum ('draft', 'building', 'ready', 'failed', 'archived');

create table public.applications (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 120),
  slug text not null check (slug ~ '^[a-z0-9][a-z0-9-]{1,58}[a-z0-9]$'),
  framework text not null default 'next' check (framework ~ '^[a-z0-9][a-z0-9-]{0,39}$'),
  status public.application_status not null default 'draft',
  created_by uuid not null references public.profiles (id) on delete restrict,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint applications_project_slug_key unique (project_id, slug)
);

create index applications_project_idx on public.applications (project_id, created_at desc);

create trigger applications_set_updated_at
before update on public.applications
for each row execute function public.set_updated_at();

create function public.workspace_of_application(target_application_id uuid)
returns uuid
language sql
stable
security definer
set search_path = public
as $$
  select p.workspace_id
  from public.applications a
  join public.projects p on p.id = a.project_id
  where a.id = target_application_id;
$$;

revoke all on function public.workspace_of_application(uuid) from public;
grant execute on function public.workspace_of_application(uuid) to authenticated;

alter table public.applications enable row level security;

create policy applications_select on public.applications
  for select to authenticated
  using (public.is_workspace_member(public.workspace_of_project(project_id)));

create policy applications_insert on public.applications
  for insert to authenticated
  with check (
    public.can_write_workspace(public.workspace_of_project(project_id))
    and created_by = auth.uid()
  );

create policy applications_update on public.applications
  for update to authenticated
  using (public.can_write_workspace(public.workspace_of_application(id)))
  with check (public.can_write_workspace(public.workspace_of_application(id)));

create policy applications_delete on public.applications
  for delete to authenticated
  using (public.is_workspace_owner(public.workspace_of_application(id)));

grant select, insert, update, delete on public.applications to authenticated;
grant all on public.applications to service_role;
