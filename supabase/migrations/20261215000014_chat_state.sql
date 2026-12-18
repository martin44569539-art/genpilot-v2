-- Domain: conversations — chat state for Phase 9.
-- Adds archive state to conversations and processing state to messages.
-- Row-level policies and grants on both tables already cover these columns.

alter table public.conversations
  add column status text not null default 'active'
    check (status in ('active', 'archived')),
  add column archived_at timestamptz;

alter table public.messages
  add column status text not null default 'completed'
    check (status in ('pending', 'streaming', 'completed', 'error', 'cancelled')),
  add column request_id text,
  add column edited_at timestamptz,
  add column error_code text;

alter table public.messages
  drop constraint if exists messages_content_check;

alter table public.messages
  add constraint messages_content_check
  check (char_length(content) between 0 and 100000);

create unique index messages_request_idx
  on public.messages (conversation_id, request_id)
  where request_id is not null;
