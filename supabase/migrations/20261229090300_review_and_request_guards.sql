-- Moderation guards for reviews and service requests.
--
-- The review form used to post every form field straight into the table, so a
-- modified browser could try to set approved: true. The RLS policy already
-- required approved = false, but the rule now also lives in a BEFORE INSERT
-- trigger so it holds regardless of which policy or key is in use.

alter table public.ik_reviews
  add column if not exists created timestamptz not null default now();

create index if not exists ik_reviews_created_idx on public.ik_reviews (created desc);

create or replace function public.ik_review_guard()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform public.ik_throttle('review', 6, interval '1 hour');

  -- Approval is a staff decision, never something the submitter controls.
  new.approved := false;
  new.reviewer := btrim(coalesce(new.reviewer, ''));
  new.body := btrim(coalesce(new.body, ''));
  new.product := btrim(coalesce(new.product, ''));
  new.rating := greatest(1, least(5, coalesce(new.rating, 5)));

  if length(new.reviewer) < 2 then
    raise exception 'Enter your name.' using errcode = '22023';
  end if;
  if length(new.body) < 1 then
    raise exception 'Write a short review.' using errcode = '22023';
  end if;
  if new.product = '' then
    raise exception 'Choose the product you are reviewing.' using errcode = '22023';
  end if;

  return new;
end $$;

drop trigger if exists ik_review_guard on public.ik_reviews;
create trigger ik_review_guard
  before insert on public.ik_reviews
  for each row execute function public.ik_review_guard();

-- Service requests: a customer can only open a new Pending request with no
-- staff reply. Status and reply stay under staff control.
create or replace function public.ik_request_guard()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform public.ik_throttle('request', 10, interval '1 day');

  new.buyer := coalesce(new.buyer, (select auth.uid()));
  new.status := 'Pending';
  new.reply := null;
  new.kind := btrim(coalesce(new.kind, ''));
  new.message := btrim(coalesce(new.message, ''));

  if new.kind = '' then
    raise exception 'Choose a request type.' using errcode = '22023';
  end if;

  return new;
end $$;

drop trigger if exists ik_request_guard on public.ik_requests;
create trigger ik_request_guard
  before insert on public.ik_requests
  for each row execute function public.ik_request_guard();

revoke all on function public.ik_review_guard() from public;
revoke all on function public.ik_request_guard() from public;
