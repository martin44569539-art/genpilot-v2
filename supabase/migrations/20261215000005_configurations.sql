-- Domain: configurations — settings of an application per environment.

create type public.configuration_environment as enum ('development', 'preview', 'production');

create table public.configurations (
  id uuid primary key default gen_random_uuid(),
  application_id uuid not null references public.applications (id) on delete cascade,
  environment public.configuration_environment not null default 'development',
  key text not null check (key ~ '^[A-Z][A-Z0-9_]{1,63}$'),
  value jsonb not null,
  created_by uuid not null references public.profiles (id) on delete restrict,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint configurations_application_environment_key_key unique (application_id, environment, key)
);

create index configurations_application_idx on public.configurations (application_id, environment);

create trigger configurations_set_updated_at
before update on public.configurations
for each row execute function public.set_updated_at();

create function public.workspace_of_configuration(target_configuration_id uuid)
returns uuid
language sql
stable
security definer
set search_path = public
as $$
  select public.workspace_of_application(c.application_id)
  from public.configurations c
  where c.id = target_configuration_id;
$$;

revoke all on function public.workspace_of_configuration(uuid) from public;
grant execute on function public.workspace_of_configuration(uuid) to authenticated;

alter table public.configurations enable row level security;

create policy configurations_select on public.configurations
  for select to authenticated
  using (public.is_workspace_member(public.workspace_of_application(application_id)));

create policy configurations_insert on public.configurations
  for insert to authenticated
  with check (
    public.can_write_workspace(public.workspace_of_application(application_id))
    and created_by = auth.uid()
  );

create policy configurations_update on public.configurations
  for update to authenticated
  using (public.can_write_workspace(public.workspace_of_configuration(id)))
  with check (public.can_write_workspace(public.workspace_of_configuration(id)));

create policy configurations_delete on public.configurations
  for delete to authenticated
  using (public.can_write_workspace(public.workspace_of_configuration(id)));

grant select, insert, update, delete on public.configurations to authenticated;
grant all on public.configurations to service_role;
