-- Domain: storage — private buckets and their row-level policies.
-- Object paths start with the workspace id: <workspaceId>/<relative path>.
-- The first folder decides which workspace owns the object.

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('artifacts', 'artifacts', false, 52428800, null),
  (
    'library',
    'library',
    false,
    10485760,
    array[
      'image/png',
      'image/jpeg',
      'image/webp',
      'image/svg+xml',
      'application/json',
      'text/markdown',
      'text/plain'
    ]
  ),
  (
    'attachments',
    'attachments',
    false,
    26214400,
    null
  )
on conflict (id) do nothing;

create function public.workspace_of_storage_path(object_name text)
returns uuid
language sql
immutable
as $$
  select case
    when split_part(object_name, '/', 1)
      ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
    then split_part(object_name, '/', 1)::uuid
    else null
  end;
$$;

revoke all on function public.workspace_of_storage_path(text) from public;
grant execute on function public.workspace_of_storage_path(text) to authenticated;

create policy storage_objects_member_select on storage.objects
  for select to authenticated
  using (
    bucket_id in ('artifacts', 'attachments', 'library')
    and public.is_workspace_member(public.workspace_of_storage_path(name))
  );

create policy storage_objects_member_insert on storage.objects
  for insert to authenticated
  with check (
    bucket_id in ('artifacts', 'attachments', 'library')
    and public.can_write_workspace(public.workspace_of_storage_path(name))
  );

create policy storage_objects_member_update on storage.objects
  for update to authenticated
  using (
    bucket_id in ('artifacts', 'attachments', 'library')
    and public.can_write_workspace(public.workspace_of_storage_path(name))
  )
  with check (
    bucket_id in ('artifacts', 'attachments', 'library')
    and public.can_write_workspace(public.workspace_of_storage_path(name))
  );

create policy storage_objects_member_delete on storage.objects
  for delete to authenticated
  using (
    bucket_id in ('artifacts', 'attachments', 'library')
    and public.can_write_workspace(public.workspace_of_storage_path(name))
  );
