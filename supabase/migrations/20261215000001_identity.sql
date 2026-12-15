-- Domain: identity — users and operators.
-- Tables: profiles, operators.
-- A profile mirrors one auth.users row. The auth trigger creates it on sign-up;
-- the operator role and the operators table record who may act as operator.

create type public.app_role as enum ('operator', 'member');

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text not null unique check (email = lower(email)),
  display_name text not null default '',
  role public.app_role not null default 'member',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.operators (
  user_id uuid primary key references public.profiles (id) on delete cascade,
  email text not null unique check (email = lower(email)),
  active boolean not null default true,
  granted_at timestamptz not null default now(),
  revoked_at timestamptz,
  constraint operators_revoked_after_grant check (revoked_at is null or revoked_at >= granted_at)
);

-- Shared trigger function for every table with an updated_at column.
create function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger profiles_set_updated_at
before update on public.profiles
for each row execute function public.set_updated_at();

create function public.is_operator()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.profiles p
    where p.id = auth.uid() and p.role = 'operator'
  );
$$;

create function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, email, display_name)
  values (
    new.id,
    lower(new.email),
    coalesce(nullif(new.raw_user_meta_data ->> 'display_name', ''), split_part(new.email, '@', 1))
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

create trigger on_auth_user_created
after insert on auth.users
for each row execute function public.handle_new_user();

revoke all on function public.is_operator() from public;
grant execute on function public.is_operator() to authenticated;
revoke all on function public.handle_new_user() from public;

alter table public.profiles enable row level security;
alter table public.operators enable row level security;

-- A user reads their own profile; an operator reads every profile.
create policy profiles_select on public.profiles
  for select to authenticated
  using (id = auth.uid() or public.is_operator());

-- A user may edit only their display name. The column grant below enforces it.
create policy profiles_update on public.profiles
  for update to authenticated
  using (id = auth.uid())
  with check (id = auth.uid());

-- Only operators see the operator list. Writes stay with the service role.
create policy operators_select on public.operators
  for select to authenticated
  using (public.is_operator());

grant select on public.profiles to authenticated;
grant update (display_name) on public.profiles to authenticated;
grant select on public.operators to authenticated;

grant all on public.profiles to service_role;
grant all on public.operators to service_role;
