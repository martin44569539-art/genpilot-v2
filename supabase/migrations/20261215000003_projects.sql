-- Domain: projects — the top-level unit of work inside a workspace.

create type public.project_status as enum ('active', 'archived');

create table public.projects (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 120),
  slug text not null check (slug ~ '^[a-z0-9][a-z0-9-]{1,58}[a-z0-9]$'),
  description text not null default '',
  status public.project_status not null default 'active',
  created_by uuid not null references public.profiles (id) on delete restrict,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint projects_workspace_slug_key unique (workspace_id, slug)
);

create index projects_workspace_idx on public.projects (workspace_id, created_at desc);

create trigger projects_set_updated_at
before update on public.projects
for each row execute function public.set_updated_at();

create function public.workspace_of_project(target_project_id uuid)
returns uuid
language sql
stable
security definer
set search_path = public
as $$
  select workspace_id from public.projects where id = target_project_id;
$$;

revoke all on function public.workspace_of_project(uuid) from public;
grant execute on function public.workspace_of_project(uuid) to authenticated;

alter table public.projects enable row level security;

create policy projects_select on public.projects
  for select to authenticated
  using (public.is_workspace_member(workspace_id));

create policy projects_insert on public.projects
  for insert to authenticated
  with check (public.can_write_workspace(workspace_id) and created_by = auth.uid());

create policy projects_update on public.projects
  for update to authenticated
  using (public.can_write_workspace(public.workspace_of_project(id)))
  with check (public.can_write_workspace(public.workspace_of_project(id)));

create policy projects_delete on public.projects
  for delete to authenticated
  using (public.is_workspace_owner(public.workspace_of_project(id)));

grant select, insert, update, delete on public.projects to authenticated;
grant all on public.projects to service_role;
