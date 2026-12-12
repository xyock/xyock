-- Allow API keys that do not expire. A NULL expires_at means no scheduled expiry.
alter table public.xyock_api_keys
  alter column expires_at drop not null;

create or replace function private.enforce_xyock_api_key_limit()
returns trigger
language plpgsql
security definer
set search_path = pg_catalog, public, private
as $$
declare
  active_count integer;
begin
  if new.status <> 'active'
     or (new.expires_at is not null and new.expires_at <= now()) then
    return new;
  end if;

  perform pg_advisory_xact_lock(hashtextextended(new.user_id::text, 0));

  select count(*)::integer
    into active_count
    from public.xyock_api_keys
   where user_id = new.user_id
     and status = 'active'
     and (expires_at is null or expires_at > now())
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
