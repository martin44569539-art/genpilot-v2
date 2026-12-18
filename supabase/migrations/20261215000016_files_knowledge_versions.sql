-- Domain: files, knowledge and versions — per-application versions, per-artifact versions
-- and per-agent knowledge sources with searchable chunks.

create type public.knowledge_source_kind as enum (
  'document',
  'product',
  'faq',
  'instruction',
  'link'
);

create type public.knowledge_source_status as enum (
  'pending',
  'processed',
  'failed'
);

create table public.application_versions (
  id uuid primary key default gen_random_uuid(),
  application_id uuid not null references public.applications (id) on delete cascade,
  version_number integer not null check (version_number >= 1),
  label text not null default '',
  change_note text not null default '',
  snapshot jsonb not null default '{}'::jsonb,
  is_published boolean not null default false,
  published_at timestamptz,
  created_by uuid not null references public.profiles (id) on delete restrict,
  created_at timestamptz not null default now(),
  constraint application_versions_application_version_key unique (application_id, version_number)
);

create index application_versions_application_idx on public.application_versions (application_id, version_number desc);

alter table public.application_versions enable row level security;

create policy application_versions_select on public.application_versions
  for select to authenticated
  using (public.is_workspace_member(public.workspace_of_application(application_id)));

create policy application_versions_insert on public.application_versions
  for insert to authenticated
  with check (
    public.can_write_workspace(public.workspace_of_application(application_id))
    and created_by = auth.uid()
  );

create policy application_versions_update on public.application_versions
  for update to authenticated
  using (public.can_write_workspace(public.workspace_of_application(application_id)))
  with check (public.can_write_workspace(public.workspace_of_application(application_id)));

create policy application_versions_delete on public.application_versions
  for delete to authenticated
  using (public.is_workspace_owner(public.workspace_of_application(application_id)));

grant select, insert, update, delete on public.application_versions to authenticated;
grant all on public.application_versions to service_role;

create table public.artifact_versions (
  id uuid primary key default gen_random_uuid(),
  artifact_id uuid not null references public.artifacts (id) on delete cascade,
  version_number integer not null check (version_number >= 1),
  storage_path text not null,
  size_bytes integer not null default 0 check (size_bytes >= 0),
  checksum text,
  change_note text not null default '',
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  constraint artifact_versions_artifact_version_key unique (artifact_id, version_number)
);

create index artifact_versions_artifact_idx on public.artifact_versions (artifact_id, version_number desc);

create function public.workspace_of_artifact(target_artifact_id uuid)
returns uuid
language sql
stable
security definer
set search_path = public
as $$
  select public.workspace_of_application(a.application_id)
  from public.artifacts a
  where a.id = target_artifact_id;
$$;

revoke all on function public.workspace_of_artifact(uuid) from public;
grant execute on function public.workspace_of_artifact(uuid) to authenticated;

alter table public.artifact_versions enable row level security;

create policy artifact_versions_select on public.artifact_versions
  for select to authenticated
  using (public.is_workspace_member(public.workspace_of_artifact(artifact_id)));

create policy artifact_versions_insert on public.artifact_versions
  for insert to authenticated
  with check (public.can_write_workspace(public.workspace_of_artifact(artifact_id)));

create policy artifact_versions_update on public.artifact_versions
  for update to authenticated
  using (public.can_write_workspace(public.workspace_of_artifact(artifact_id)))
  with check (public.can_write_workspace(public.workspace_of_artifact(artifact_id)));

create policy artifact_versions_delete on public.artifact_versions
  for delete to authenticated
  using (public.can_write_workspace(public.workspace_of_artifact(artifact_id)));

grant select, insert, update, delete on public.artifact_versions to authenticated;
grant all on public.artifact_versions to service_role;

create table public.knowledge_sources (
  id uuid primary key default gen_random_uuid(),
  agent_id uuid not null references public.agents (id) on delete cascade,
  kind public.knowledge_source_kind not null default 'document',
  title text not null check (char_length(title) between 1 and 200),
  content jsonb not null default '{}'::jsonb,
  status public.knowledge_source_status not null default 'pending',
  error_message text,
  created_by uuid not null references public.profiles (id) on delete restrict,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index knowledge_sources_agent_idx on public.knowledge_sources (agent_id, created_at desc);

create trigger knowledge_sources_set_updated_at
before update on public.knowledge_sources
for each row execute function public.set_updated_at();

create function public.workspace_of_knowledge_source(target_source_id uuid)
returns uuid
language sql
stable
security definer
set search_path = public
as $$
  select public.workspace_of_agent(ks.agent_id)
  from public.knowledge_sources ks
  where ks.id = target_source_id;
$$;

revoke all on function public.workspace_of_knowledge_source(uuid) from public;
grant execute on function public.workspace_of_knowledge_source(uuid) to authenticated;

alter table public.knowledge_sources enable row level security;

create policy knowledge_sources_select on public.knowledge_sources
  for select to authenticated
  using (public.is_workspace_member(public.workspace_of_agent(agent_id)));

create policy knowledge_sources_insert on public.knowledge_sources
  for insert to authenticated
  with check (
    public.can_write_workspace(public.workspace_of_agent(agent_id))
    and created_by = auth.uid()
  );

create policy knowledge_sources_update on public.knowledge_sources
  for update to authenticated
  using (public.can_write_workspace(public.workspace_of_knowledge_source(id)))
  with check (public.can_write_workspace(public.workspace_of_knowledge_source(id)));

create policy knowledge_sources_delete on public.knowledge_sources
  for delete to authenticated
  using (public.can_write_workspace(public.workspace_of_knowledge_source(id)));

grant select, insert, update, delete on public.knowledge_sources to authenticated;
grant all on public.knowledge_sources to service_role;

create table public.knowledge_chunks (
  id uuid primary key default gen_random_uuid(),
  source_id uuid not null references public.knowledge_sources (id) on delete cascade,
  chunk_index integer not null check (chunk_index >= 0),
  content text not null,
  metadata jsonb not null default '{}'::jsonb,
  search_vector tsvector generated always as (to_tsvector('simple', content)) stored,
  created_at timestamptz not null default now(),
  constraint knowledge_chunks_source_index_key unique (source_id, chunk_index)
);

create index knowledge_chunks_source_idx on public.knowledge_chunks (source_id, chunk_index);
create index knowledge_chunks_search_idx on public.knowledge_chunks using gin (search_vector);

alter table public.knowledge_chunks enable row level security;

create policy knowledge_chunks_select on public.knowledge_chunks
  for select to authenticated
  using (public.is_workspace_member(public.workspace_of_knowledge_source(source_id)));

create policy knowledge_chunks_insert on public.knowledge_chunks
  for insert to authenticated
  with check (public.can_write_workspace(public.workspace_of_knowledge_source(source_id)));

create policy knowledge_chunks_update on public.knowledge_chunks
  for update to authenticated
  using (public.can_write_workspace(public.workspace_of_knowledge_source(source_id)))
  with check (public.can_write_workspace(public.workspace_of_knowledge_source(source_id)));

create policy knowledge_chunks_delete on public.knowledge_chunks
  for delete to authenticated
  using (public.can_write_workspace(public.workspace_of_knowledge_source(source_id)));

grant select, insert, update, delete on public.knowledge_chunks to authenticated;
grant all on public.knowledge_chunks to service_role;