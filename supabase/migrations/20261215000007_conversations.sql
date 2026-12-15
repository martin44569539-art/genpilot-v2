-- Domain: conversations — chat threads and their messages.

create type public.message_role as enum ('user', 'assistant', 'system', 'tool');

create table public.conversations (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  project_id uuid references public.projects (id) on delete set null,
  application_id uuid references public.applications (id) on delete set null,
  title text not null default 'New conversation' check (char_length(title) between 1 and 200),
  created_by uuid not null references public.profiles (id) on delete restrict,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index conversations_workspace_idx on public.conversations (workspace_id, updated_at desc);

create trigger conversations_set_updated_at
before update on public.conversations
for each row execute function public.set_updated_at();

create table public.messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.conversations (id) on delete cascade,
  role public.message_role not null,
  content text not null check (char_length(content) between 1 and 100000),
  metadata jsonb not null default '{}'::jsonb,
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now()
);

create index messages_conversation_idx on public.messages (conversation_id, created_at);

create function public.workspace_of_conversation(target_conversation_id uuid)
returns uuid
language sql
stable
security definer
set search_path = public
as $$
  select workspace_id from public.conversations where id = target_conversation_id;
$$;

revoke all on function public.workspace_of_conversation(uuid) from public;
grant execute on function public.workspace_of_conversation(uuid) to authenticated;

alter table public.conversations enable row level security;
alter table public.messages enable row level security;

create policy conversations_select on public.conversations
  for select to authenticated
  using (public.is_workspace_member(workspace_id));

create policy conversations_insert on public.conversations
  for insert to authenticated
  with check (public.can_write_workspace(workspace_id) and created_by = auth.uid());

create policy conversations_update on public.conversations
  for update to authenticated
  using (public.can_write_workspace(public.workspace_of_conversation(id)))
  with check (public.can_write_workspace(public.workspace_of_conversation(id)));

create policy conversations_delete on public.conversations
  for delete to authenticated
  using (public.can_write_workspace(public.workspace_of_conversation(id)));

create policy messages_select on public.messages
  for select to authenticated
  using (public.is_workspace_member(public.workspace_of_conversation(conversation_id)));

create policy messages_insert on public.messages
  for insert to authenticated
  with check (public.can_write_workspace(public.workspace_of_conversation(conversation_id)));

create policy messages_update on public.messages
  for update to authenticated
  using (public.can_write_workspace(public.workspace_of_conversation(conversation_id)))
  with check (public.can_write_workspace(public.workspace_of_conversation(conversation_id)));

create policy messages_delete on public.messages
  for delete to authenticated
  using (public.can_write_workspace(public.workspace_of_conversation(conversation_id)));

grant select, insert, update, delete on public.conversations to authenticated;
grant select, insert, update, delete on public.messages to authenticated;
grant all on public.conversations to service_role;
grant all on public.messages to service_role;
