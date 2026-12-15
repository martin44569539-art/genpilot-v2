-- Domain: artifacts — files produced by a build and stored in object storage.

create type public.artifact_kind as enum ('file', 'archive', 'diff', 'screenshot', 'log');

create table public.artifacts (
  id uuid primary key default gen_random_uuid(),
  application_id uuid not null references public.applications (id) on delete cascade,
  build_request_id uuid references public.build_requests (id) on delete set null,
  kind public.artifact_kind not null,
  name text not null check (char_length(name) between 1 and 255),
  storage_path text not null unique check (storage_path !~ '(^/|\\.\\.)'),
  mime_type text not null default 'application/octet-stream',
  size_bytes bigint not null default 0 check (size_bytes >= 0),
  checksum text,
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now()
);

create index artifacts_application_idx on public.artifacts (application_id, created_at desc);

alter table public.artifacts enable row level security;

create policy artifacts_select on public.artifacts
  for select to authenticated
  using (public.is_workspace_member(public.workspace_of_application(application_id)));

create policy artifacts_insert on public.artifacts
  for insert to authenticated
  with check (
    public.can_write_workspace(public.workspace_of_application(application_id))
    and (created_by is null or created_by = auth.uid())
  );

create policy artifacts_update on public.artifacts
  for update to authenticated
  using (public.can_write_workspace(public.workspace_of_application(application_id)))
  with check (public.can_write_workspace(public.workspace_of_application(application_id)));

create policy artifacts_delete on public.artifacts
  for delete to authenticated
  using (public.can_write_workspace(public.workspace_of_application(application_id)));

grant select, insert, update, delete on public.artifacts to authenticated;
grant all on public.artifacts to service_role;
