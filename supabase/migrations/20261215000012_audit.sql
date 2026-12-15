-- Domain: audit — append-only record of sensitive actions.
-- Authenticated users may insert and read; no update or delete policy exists,
-- so a row cannot change after it is written.

create table public.audit_events (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid references public.workspaces (id) on delete set null,
  actor_id uuid references public.profiles (id) on delete set null,
  action text not null check (action ~ '^[a-z][a-z0-9_.]{2,79}$'),
  entity_type text not null check (entity_type ~ '^[a-z][a-z0-9_]{1,39}$'),
  entity_id uuid,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index audit_events_workspace_idx on public.audit_events (workspace_id, created_at desc);
create index audit_events_actor_idx on public.audit_events (actor_id, created_at desc);

alter table public.audit_events enable row level security;

create policy audit_events_select on public.audit_events
  for select to authenticated
  using (
    (workspace_id is not null and public.is_workspace_member(workspace_id))
    or actor_id = auth.uid()
    or public.is_operator()
  );

create policy audit_events_insert on public.audit_events
  for insert to authenticated
  with check (
    actor_id = auth.uid()
    and (workspace_id is null or public.is_workspace_member(workspace_id))
  );

grant select, insert on public.audit_events to authenticated;
grant all on public.audit_events to service_role;
