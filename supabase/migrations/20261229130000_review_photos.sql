-- Photo reviews without a storage bucket.
--
-- Buyers can attach a link to a photo they already host (Drive, iCloud, a
-- listing) instead of uploading bytes through the app. That keeps the project
-- free of object-storage credentials and avoids accepting untrusted uploads.
-- Links must be https, so the review page never loads mixed content.

alter table public.ik_reviews add column if not exists photo_url text;

do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conname = 'ik_reviews_photo_url_check'
      and conrelid = 'public.ik_reviews'::regclass
  ) then
    alter table public.ik_reviews
      add constraint ik_reviews_photo_url_check
      -- PostgreSQL caps regex repetition at 255, so the length limit is a
      -- separate check rather than a {10,300} quantifier.
      check (
        photo_url is null
        or (photo_url ~ $re$^https://[^[:space:]]+$re$ and length(photo_url) <= 300)
      );
  end if;
end $$;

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
  new.photo_url := nullif(btrim(coalesce(new.photo_url, '')), '');

  if length(new.reviewer) < 2 then
    raise exception 'Enter your name.' using errcode = '22023';
  end if;
  if length(new.body) < 1 then
    raise exception 'Write a short review.' using errcode = '22023';
  end if;
  if new.product = '' then
    raise exception 'Choose the product you are reviewing.' using errcode = '22023';
  end if;
  if new.photo_url is not null
     and (new.photo_url !~ $re$^https://[^[:space:]]+$re$ or length(new.photo_url) > 300)
  then
    raise exception 'Photo links must start with https:// and be under 300 characters.'
      using errcode = '22023';
  end if;

  return new;
end $$;
