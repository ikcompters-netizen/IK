-- Coupons, saved carts, saved addresses and product questions.
--
-- Everything is enforced in Postgres: the browser may read only its own cart
-- and addresses, may never read a coupon table, and may only insert a question
-- that is unapproved and unanswered.

-- ---------------------------------------------------------------------------
-- Coupons
-- ---------------------------------------------------------------------------

create table if not exists public.ik_coupons (
  code text primary key,
  description text not null default '',
  kind text not null check (kind in ('percent', 'fixed')),
  value integer not null check (value between 1 and 1000000),
  min_subtotal integer not null default 0 check (min_subtotal >= 0),
  max_discount integer check (max_discount > 0),
  active boolean not null default true,
  expires_at date,
  usage_limit integer check (usage_limit > 0),
  used_count integer not null default 0 check (used_count >= 0),
  created timestamptz not null default now(),
  constraint ik_coupons_code_format check (code ~ '^[A-Z0-9][A-Z0-9_-]{3,19}$')
);

alter table public.ik_coupons enable row level security;
revoke all on public.ik_coupons from anon, authenticated;
grant select, insert, update, delete on public.ik_coupons to authenticated;

drop policy if exists "coupons are admin only" on public.ik_coupons;
create policy "coupons are admin only" on public.ik_coupons
  for all to authenticated
  using ((select auth.jwt() -> 'app_metadata' ->> 'ik_role') = 'admin')
  with check ((select auth.jwt() -> 'app_metadata' ->> 'ik_role') = 'admin');

-- Order columns that record what was applied.
alter table public.ik_orders
  add column if not exists coupon text,
  add column if not exists discount integer not null default 0;

-- Read-only preview for the checkout summary. It never reveals the table:
-- only the effect of a code the customer already knows.
create or replace function public.ik_coupon_preview(
  p_code text,
  p_subtotal integer
)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  coupon public.ik_coupons%rowtype;
  discount integer;
begin
  if coalesce(btrim(p_code), '') = '' then
    return null;
  end if;

  select * into coupon
  from public.ik_coupons
  where code = upper(btrim(p_code));

  if not found or not coupon.active then
    raise exception 'That code is not valid.' using errcode = '22023';
  end if;
  if coupon.expires_at is not null and coupon.expires_at < current_date then
    raise exception 'That code has expired.' using errcode = '22023';
  end if;
  if coupon.usage_limit is not null and coupon.used_count >= coupon.usage_limit then
    raise exception 'That code has been fully used.' using errcode = '22023';
  end if;
  if coalesce(p_subtotal, 0) < coupon.min_subtotal then
    raise exception 'That code needs an order of at least Rs. %.', coupon.min_subtotal
      using errcode = '22023';
  end if;

  discount := case coupon.kind
    when 'percent' then (coalesce(p_subtotal, 0) * coupon.value) / 100
    else coupon.value
  end;
  if coupon.max_discount is not null then
    discount := least(discount, coupon.max_discount);
  end if;
  discount := least(greatest(discount, 0), coalesce(p_subtotal, 0));

  return jsonb_build_object(
    'code', coupon.code,
    'description', coupon.description,
    'discount', discount
  );
end $$;

revoke all on function public.ik_coupon_preview(text, integer) from public;
grant execute on function public.ik_coupon_preview(text, integer)
  to anon, authenticated;

-- ---------------------------------------------------------------------------
-- Checkout now accepts an optional coupon code
-- ---------------------------------------------------------------------------

drop function if exists public.ik_place_order(
  text, text, text, text, double precision, double precision, text, jsonb
);

create or replace function public.ik_place_order(
  p_customer text,
  p_phone text,
  p_city text,
  p_address text,
  p_latitude double precision,
  p_longitude double precision,
  p_payment text,
  p_items jsonb,
  p_coupon text default null
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  line jsonb;
  model public.ik_products%rowtype;
  qty integer;
  ram integer;
  unit_price integer;
  is_gear boolean;
  priced jsonb := '[]'::jsonb;
  new_id uuid := gen_random_uuid();
  quote jsonb;
  items_total integer := 0;
  coupon public.ik_coupons%rowtype;
  applied_code text;
  discount integer := 0;
  fee integer;
  payments constant text[] := array[
    'Cash on delivery', 'Bank transfer', 'JazzCash', 'Easypaisa', 'Raast'
  ];
begin
  perform public.ik_throttle('order', 15, interval '1 hour');

  if length(btrim(coalesce(p_customer, ''))) not between 2 and 100 then
    raise exception 'Enter your full name.' using errcode = '22023';
  end if;
  if coalesce(p_phone, '') !~ '^03[0-9]{9}$' then
    raise exception 'Enter exactly 11 digits starting with 03.' using errcode = '22023';
  end if;
  if length(btrim(coalesce(p_city, ''))) not between 2 and 80 then
    raise exception 'Enter your city.' using errcode = '22023';
  end if;
  if length(btrim(coalesce(p_address, ''))) not between 5 and 350 then
    raise exception 'Enter your street address.' using errcode = '22023';
  end if;
  if p_payment is null or not (p_payment = any (payments)) then
    raise exception 'Choose a payment method.' using errcode = '22023';
  end if;
  if p_items is null
     or jsonb_typeof(p_items) <> 'array'
     or jsonb_array_length(p_items) not between 1 and 50 then
    raise exception 'Your cart is empty.' using errcode = '22023';
  end if;

  quote := public.ik_delivery_quote(p_latitude, p_longitude);
  fee := (quote ->> 'fee')::integer;

  for line in select value from jsonb_array_elements(p_items) loop
    begin
      ram := coalesce((line ->> 'ram')::integer, 0);
      qty := (line ->> 'qty')::integer;
    exception when others then
      raise exception 'Your cart could not be read. Refresh and try again.' using errcode = '22023';
    end;

    select * into model
    from public.ik_products
    where id = (line ->> 'id')::integer
      and published;

    if not found then
      raise exception 'An item in your cart is no longer available. Refresh to update your cart.'
        using errcode = '22023';
    end if;

    is_gear := model.category in ('Laptop chargers', 'Video cables', 'Mice', 'Keyboards');
    if is_gear then
      ram := 0;
      unit_price := model.price;
    else
      if ram not in (8, 16) then
        raise exception '%: choose a memory option.', model.name using errcode = '22023';
      end if;
      unit_price := case ram when 8 then model.price else model.price16 end;
    end if;

    if unit_price is null or unit_price <= 0 then
      raise exception '% is available on request. Message us on WhatsApp to order it.', model.name
        using errcode = '22023';
    end if;

    if qty is null or qty < 1 or qty > 999 then
      raise exception 'Choose a quantity between 1 and 999.' using errcode = '22023';
    end if;

    if model.stock is not null and model.stock < qty then
      raise exception '%: only % in stock.', model.name, model.stock using errcode = '22023';
    end if;

    items_total := items_total + (unit_price * qty);
    priced := priced || jsonb_build_array(jsonb_build_object(
      'id', model.id,
      'name', model.name,
      'ram', ram,
      'price', unit_price,
      'qty', qty
    ));
  end loop;

  -- Coupon validation happens inside the order transaction and locks the row,
  -- so two orders cannot both take the last use of a limited code.
  if coalesce(btrim(p_coupon), '') <> '' then
    select * into coupon
    from public.ik_coupons
    where code = upper(btrim(p_coupon))
    for update;

    if not found or not coupon.active then
      raise exception 'That code is not valid.' using errcode = '22023';
    end if;
    if coupon.expires_at is not null and coupon.expires_at < current_date then
      raise exception 'That code has expired.' using errcode = '22023';
    end if;
    if coupon.usage_limit is not null and coupon.used_count >= coupon.usage_limit then
      raise exception 'That code has been fully used.' using errcode = '22023';
    end if;
    if items_total < coupon.min_subtotal then
      raise exception 'That code needs an order of at least Rs. %.', coupon.min_subtotal
        using errcode = '22023';
    end if;

    discount := case coupon.kind
      when 'percent' then (items_total * coupon.value) / 100
      else coupon.value
    end;
    if coupon.max_discount is not null then
      discount := least(discount, coupon.max_discount);
    end if;
    discount := least(greatest(discount, 0), items_total);
    applied_code := coupon.code;

    update public.ik_coupons
    set used_count = used_count + 1
    where code = coupon.code;
  end if;

  insert into public.ik_orders (
    id, customer, phone, city, address, latitude, longitude,
    payment, items, status, buyer, paid, reserved,
    delivery_fee, distance_km, eta, coupon, discount
  ) values (
    new_id, btrim(p_customer), p_phone, btrim(p_city), btrim(p_address),
    p_latitude, p_longitude,
    p_payment, priced, 'Pending', (select auth.uid()), false, false,
    fee, (quote ->> 'distance_km')::numeric, (quote ->> 'eta')::date,
    applied_code, discount
  );

  return jsonb_build_object(
    'id', new_id,
    'items_total', items_total,
    'discount', discount,
    'coupon', applied_code,
    'delivery_fee', fee,
    'total', items_total - discount + fee,
    'distance_km', (quote ->> 'distance_km')::numeric,
    'eta', quote ->> 'eta'
  );
end $$;

revoke all on function public.ik_place_order(
  text, text, text, text, double precision, double precision, text, jsonb, text
) from public;
grant execute on function public.ik_place_order(
  text, text, text, text, double precision, double precision, text, jsonb, text
) to anon, authenticated;

-- ---------------------------------------------------------------------------
-- Saved carts (one row per signed-in buyer)
-- ---------------------------------------------------------------------------

create table if not exists public.ik_carts (
  buyer uuid primary key default auth.uid(),
  items jsonb not null default '{}'::jsonb,
  updated timestamptz not null default now(),
  constraint ik_carts_items_object check (jsonb_typeof(items) = 'object')
);

alter table public.ik_carts enable row level security;
revoke all on public.ik_carts from anon, authenticated;
grant select, insert, update, delete on public.ik_carts to authenticated;

drop policy if exists "owners read their cart" on public.ik_carts;
create policy "owners read their cart" on public.ik_carts
  for select to authenticated using (buyer = (select auth.uid()));

drop policy if exists "owners write their cart" on public.ik_carts;
create policy "owners write their cart" on public.ik_carts
  for insert to authenticated with check (buyer = (select auth.uid()));

drop policy if exists "owners update their cart" on public.ik_carts;
create policy "owners update their cart" on public.ik_carts
  for update to authenticated
  using (buyer = (select auth.uid()))
  with check (buyer = (select auth.uid()));

drop policy if exists "owners delete their cart" on public.ik_carts;
create policy "owners delete their cart" on public.ik_carts
  for delete to authenticated using (buyer = (select auth.uid()));

create or replace function public.ik_cart_touch()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  new.updated := now();
  return new;
end $$;

drop trigger if exists ik_cart_touch on public.ik_carts;
create trigger ik_cart_touch
  before insert or update on public.ik_carts
  for each row execute function public.ik_cart_touch();

-- ---------------------------------------------------------------------------
-- Saved delivery addresses
-- ---------------------------------------------------------------------------

create table if not exists public.ik_addresses (
  id uuid primary key default gen_random_uuid(),
  buyer uuid not null default auth.uid(),
  label text not null default 'Home',
  city text not null,
  address text not null,
  latitude double precision not null,
  longitude double precision not null,
  created timestamptz not null default now(),
  constraint ik_addresses_label check (char_length(label) between 1 and 40),
  constraint ik_addresses_city check (char_length(city) between 2 and 80),
  constraint ik_addresses_street check (char_length(address) between 5 and 350),
  constraint ik_addresses_pin check (
    latitude between -90 and 90 and longitude between -180 and 180
  )
);

create index if not exists ik_addresses_buyer_idx on public.ik_addresses (buyer);

alter table public.ik_addresses enable row level security;
revoke all on public.ik_addresses from anon, authenticated;
grant select, insert, update, delete on public.ik_addresses to authenticated;

drop policy if exists "owners read their addresses" on public.ik_addresses;
create policy "owners read their addresses" on public.ik_addresses
  for select to authenticated using (buyer = (select auth.uid()));

drop policy if exists "owners add addresses" on public.ik_addresses;
create policy "owners add addresses" on public.ik_addresses
  for insert to authenticated with check (buyer = (select auth.uid()));

drop policy if exists "owners update their addresses" on public.ik_addresses;
create policy "owners update their addresses" on public.ik_addresses
  for update to authenticated
  using (buyer = (select auth.uid()))
  with check (buyer = (select auth.uid()));

drop policy if exists "owners delete their addresses" on public.ik_addresses;
create policy "owners delete their addresses" on public.ik_addresses
  for delete to authenticated using (buyer = (select auth.uid()));

-- ---------------------------------------------------------------------------
-- Product questions (answered and approved by staff, never by the asker)
-- ---------------------------------------------------------------------------

create table if not exists public.ik_questions (
  id uuid primary key default gen_random_uuid(),
  product text not null,
  asker text not null,
  body text not null,
  answer text,
  answered_by text,
  approved boolean not null default false,
  buyer uuid default auth.uid(),
  created timestamptz not null default now()
);

create index if not exists ik_questions_product_idx
  on public.ik_questions (product, approved);

alter table public.ik_questions enable row level security;
revoke all on public.ik_questions from anon, authenticated;
grant select, insert on public.ik_questions to anon, authenticated;
grant select, update, delete on public.ik_questions to authenticated;

drop policy if exists "approved questions are public" on public.ik_questions;
create policy "approved questions are public" on public.ik_questions
  for select to anon, authenticated using (approved);

drop policy if exists "anyone may ask" on public.ik_questions;
create policy "anyone may ask" on public.ik_questions
  for insert to anon, authenticated with check (approved = false and answer is null);

drop policy if exists "admins manage questions" on public.ik_questions;
create policy "admins manage questions" on public.ik_questions
  for all to authenticated
  using ((select auth.jwt() -> 'app_metadata' ->> 'ik_role') = 'admin')
  with check ((select auth.jwt() -> 'app_metadata' ->> 'ik_role') = 'admin');

create or replace function public.ik_question_guard()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform public.ik_throttle('question', 10, interval '1 day');

  new.approved := false;
  new.answer := null;
  new.answered_by := null;
  new.asker := btrim(coalesce(new.asker, ''));
  new.body := btrim(coalesce(new.body, ''));
  new.product := btrim(coalesce(new.product, ''));

  if length(new.asker) < 2 then
    raise exception 'Enter your name.' using errcode = '22023';
  end if;
  if length(new.body) < 5 then
    raise exception 'Write your question in a few words.' using errcode = '22023';
  end if;
  if length(new.body) > 500 then
    raise exception 'Keep questions under 500 characters.' using errcode = '22023';
  end if;
  if new.product = '' then
    raise exception 'Choose the product you are asking about.' using errcode = '22023';
  end if;

  return new;
end $$;

drop trigger if exists ik_question_guard on public.ik_questions;
create trigger ik_question_guard
  before insert on public.ik_questions
  for each row execute function public.ik_question_guard();
