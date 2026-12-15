-- Domain: library — reusable components, templates, prompts, assets and snippets.

create type public.library_item_kind as enum ('component', 'template', 'prompt', 'asset', 'snippet');

create type public.library_item_status as enum ('draft', 'published', 'archived');

create table public.library_items (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  kind public.library_item_kind not null,
  name text not null check (char_length(name) between 1 and 120),
  slug text not null check (slug ~ '^[a-z0-9][a-z0-9-]{1,58}[a-z0-9]$'),
  description text not null default '',
  content jsonb not null default '{}'::jsonb,
  status public.library_item_status not null default 'draft',
  created_by uuid not null references public.profiles (id) on delete restrict,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint library_items_workspace_kind_slug_key unique (workspace_id, kind, slug)
);

create index library_items_workspace_idx on public.library_items (workspace_id, kind, status);

create trigger library_items_set_updated_at
before update on public.library_items
for each row execute function public.set_updated_at();

alter table public.library_items enable row level security;

create policy library_items_select on public.library_items
  for select to authenticated
  using (public.is_workspace_member(workspace_id));

create policy library_items_insert on public.library_items
  for insert to authenticated
  with check (public.can_write_workspace(workspace_id) and created_by = auth.uid());

create policy library_items_update on public.library_items
  for update to authenticated
  using (public.can_write_workspace(workspace_id))
  with check (public.can_write_workspace(workspace_id));

create policy library_items_delete on public.library_items
  for delete to authenticated
  using (public.can_write_workspace(workspace_id));

grant select, insert, update, delete on public.library_items to authenticated;
grant all on public.library_items to service_role;
