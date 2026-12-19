-- Reserve one XYOCK address per authenticated user.
create table if not exists public.xyock_mail_addresses (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  local_part text not null,
  address text generated always as (lower(local_part) || '@xyock.com') stored,
  phone text not null,
  phone_verified_at timestamptz not null,
  status text not null default 'reserved'
    check (status in ('reserved', 'active')),
  created_at timestamptz not null default now(),
  constraint xyock_mail_addresses_local_part_check
    check (
      local_part = lower(local_part)
      and local_part ~ '^[a-z0-9][a-z0-9._-]{1,30}[a-z0-9]$'
      and local_part !~ '\.\.'
      and local_part !~ '__'
      and local_part !~ '--'
    )
);

create unique index if not exists xyock_mail_addresses_local_part_unique
  on public.xyock_mail_addresses (lower(local_part));

create unique index if not exists xyock_mail_addresses_user_unique
  on public.xyock_mail_addresses (user_id);

alter table public.xyock_mail_addresses enable row level security;

grant select on public.xyock_mail_addresses to authenticated;

do $$
begin
  if not exists (
    select 1
    from pg_policies
    where schemaname = 'public'
      and tablename = 'xyock_mail_addresses'
      and policyname = 'Users can view their own XYOCK mail address'
  ) then
    create policy "Users can view their own XYOCK mail address"
      on public.xyock_mail_addresses
      for select
      to authenticated
      using ((select auth.uid()) = user_id);
  end if;
end
$$;
