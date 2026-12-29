-- Server-side spam protection for the three public forms.
--
-- Cloudflare Turnstile (see supabase/functions/turnstile-verify) is the first
-- line of defence, but it is optional: it only switches on when a site key is
-- configured. This table and ik_throttle() are the always-on backstop, so a
-- script that skips the browser entirely is still rate limited.
--
-- The key is derived from the forwarding headers PostgREST exposes through
-- request.headers. It is hashed, so raw visitor IPs are never stored.

create table if not exists public.ik_throttle (
  id bigint generated always as identity primary key,
  kind text not null,
  key text not null,
  created timestamptz not null default now()
);

create index if not exists ik_throttle_lookup_idx
  on public.ik_throttle (kind, key, created desc);
create index if not exists ik_throttle_created_idx
  on public.ik_throttle (created);

alter table public.ik_throttle enable row level security;
revoke all on public.ik_throttle from anon, authenticated;
revoke all on sequence public.ik_throttle_id_seq from anon, authenticated;

-- Best-effort caller fingerprint. Returns 'unknown' outside PostgREST (for
-- example when staff run SQL by hand), in which case throttling is shared.
create or replace function public.ik_client_key()
returns text
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  headers jsonb;
  raw text;
begin
  begin
    headers := current_setting('request.headers', true)::jsonb;
  exception when others then
    headers := null;
  end;
  raw := coalesce(
    headers ->> 'cf-connecting-ip',
    headers ->> 'x-real-ip',
    split_part(coalesce(headers ->> 'x-forwarded-for', ''), ',', 1),
    ''
  );
  if btrim(raw) = '' then
    return 'unknown';
  end if;
  return left(md5(btrim(raw)), 40);
end $$;

-- Counts one hit for the caller and raises when the window is full.
create or replace function public.ik_throttle(
  p_kind text,
  p_max integer,
  p_window interval
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  caller text := public.ik_client_key();
  hits integer;
begin
  -- Cheap housekeeping: the table only needs the current day.
  delete from public.ik_throttle t where t.created < now() - interval '1 day';

  select count(*) into hits
  from public.ik_throttle t
  where t.kind = p_kind
    and t.key = caller
    and t.created > now() - p_window;

  if hits >= p_max then
    raise exception
      'Too many requests from this connection. Please try again later or message us on WhatsApp.'
      using errcode = 'P0001', hint = 'rate_limited';
  end if;

  insert into public.ik_throttle (kind, key) values (p_kind, caller);
end $$;

revoke all on function public.ik_client_key() from public;
revoke all on function public.ik_throttle(text, integer, interval) from public;
