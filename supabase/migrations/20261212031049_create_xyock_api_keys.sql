-- API keys are managed only by the authenticated xyock-api-keys Edge Function.
-- Client roles cannot read or write the key table. Cleartext keys are never stored.
create table if not exists public.xyock_api_keys (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null check (char_length(name) between 1 and 64),
  key_hash text not null unique check (key_hash ~ '^[0-9a-f]{64}$'),
  key_last_four text not null check (key_last_four ~ '^[A-Za-z0-9]{4}$'),
  status text not null default 'active' check (status in ('active', 'revoked')),
  created_at timestamptz not null default now(),
  expires_at timestamptz not null,
  last_used_at timestamptz,
  revoked_at timestamptz
);

create index if not exists xyock_api_keys_user_created_idx
  on public.xyock_api_keys (user_id, created_at desc);
create index if not exists xyock_api_keys_active_expiry_idx
  on public.xyock_api_keys (user_id, expires_at)
  where status = 'active';

alter table public.xyock_api_keys enable row level security;
drop policy if exists "deny client access" on public.xyock_api_keys;
create policy "deny client access"
  on public.xyock_api_keys
  for all
  to anon, authenticated
  using (false)
  with check (false);

revoke all on table public.xyock_api_keys from public, anon, authenticated;
grant select, insert, update, delete on table public.xyock_api_keys to service_role;

create schema if not exists private;
revoke all on schema private from public, anon, authenticated;
grant usage on schema private to postgres, service_role;

create or replace function private.enforce_xyock_api_key_limit()
returns trigger
language plpgsql
security definer
set search_path = pg_catalog, public, private
as $$
declare
  active_count integer;
begin
  if new.status <> 'active' or new.expires_at <= now() then
    return new;
  end if;

  perform pg_advisory_xact_lock(hashtextextended(new.user_id::text, 0));

  select count(*)::integer
    into active_count
    from public.xyock_api_keys
   where user_id = new.user_id
     and status = 'active'
     and expires_at > now()
     and id <> new.id;

  if active_count >= 5 then
    raise exception 'A maximum of 5 active API keys is allowed.'
      using errcode = '23514',
            constraint = 'xyock_api_keys_active_limit';
  end if;

  return new;
end;
$$;

revoke all on function private.enforce_xyock_api_key_limit() from public, anon, authenticated;

drop trigger if exists xyock_api_keys_enforce_limit on public.xyock_api_keys;
create trigger xyock_api_keys_enforce_limit
  before insert or update on public.xyock_api_keys
  for each row
  execute function private.enforce_xyock_api_key_limit();
