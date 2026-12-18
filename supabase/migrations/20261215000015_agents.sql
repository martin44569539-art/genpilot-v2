-- Domain: agents — AI agents owned by an application, with authorized tools.

create type public.agent_status as enum ('draft', 'active', 'disabled', 'archived');

create type public.agent_role as enum (
  'assistant',
  'sales',
  'support',
  'technical',
  'informative',
  'specialist',
  'internal'
);

create type public.tool_approval_mode as enum ('auto', 'manual');

create table public.agents (
  id uuid primary key default gen_random_uuid(),
  application_id uuid not null references public.applications (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 120),
  description text not null default '',
  role public.agent_role not null default 'assistant',
  instructions text not null default '',
  objective text not null default '',
  personality jsonb not null default '{}'::jsonb,
  provider text,
  model text,
  status public.agent_status not null default 'draft',
  is_primary boolean not null default false,
  version integer not null default 1 check (version >= 1),
  created_by uuid not null references public.profiles (id) on delete restrict,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index agents_application_idx on public.agents (application_id, created_at desc);
create unique index agents_primary_per_application_idx on public.agents (application_id) where is_primary;

create trigger agents_set_updated_at
before update on public.agents
for each row execute function public.set_updated_at();

create function public.workspace_of_agent(target_agent_id uuid)
returns uuid
language sql
stable
security definer
set search_path = public
as $$
  select p.workspace_id
  from public.agents a
  join public.applications ap on ap.id = a.application_id
  join public.projects p on p.id = ap.project_id
  where a.id = target_agent_id;
$$;

revoke all on function public.workspace_of_agent(uuid) from public;
grant execute on function public.workspace_of_agent(uuid) to authenticated;

alter table public.agents enable row level security;

create policy agents_select on public.agents
  for select to authenticated
  using (public.is_workspace_member(public.workspace_of_application(application_id)));

create policy agents_insert on public.agents
  for insert to authenticated
  with check (
    public.can_write_workspace(public.workspace_of_application(application_id))
    and created_by = auth.uid()
  );

create policy agents_update on public.agents
  for update to authenticated
  using (public.can_write_workspace(public.workspace_of_agent(id)))
  with check (public.can_write_workspace(public.workspace_of_agent(id)));

create policy agents_delete on public.agents
  for delete to authenticated
  using (public.is_workspace_owner(public.workspace_of_agent(id)));

grant select, insert, update, delete on public.agents to authenticated;
grant all on public.agents to service_role;

create table public.agent_tools (
  id uuid primary key default gen_random_uuid(),
  agent_id uuid not null references public.agents (id) on delete cascade,
  tool_key text not null check (char_length(tool_key) between 1 and 120),
  config jsonb not null default '{}'::jsonb,
  approval_mode public.tool_approval_mode not null default 'manual',
  enabled boolean not null default true,
  created_at timestamptz not null default now(),
  constraint agent_tools_agent_tool_key_key unique (agent_id, tool_key)
);

create index agent_tools_agent_idx on public.agent_tools (agent_id, created_at desc);

alter table public.agent_tools enable row level security;

create policy agent_tools_select on public.agent_tools
  for select to authenticated
  using (public.is_workspace_member(public.workspace_of_agent(agent_id)));

create policy agent_tools_insert on public.agent_tools
  for insert to authenticated
  with check (public.can_write_workspace(public.workspace_of_agent(agent_id)));

create policy agent_tools_update on public.agent_tools
  for update to authenticated
  using (public.can_write_workspace(public.workspace_of_agent(agent_id)))
  with check (public.can_write_workspace(public.workspace_of_agent(agent_id)));

create policy agent_tools_delete on public.agent_tools
  for delete to authenticated
  using (public.can_write_workspace(public.workspace_of_agent(agent_id)));

grant select, insert, update, delete on public.agent_tools to authenticated;
grant all on public.agent_tools to service_role;