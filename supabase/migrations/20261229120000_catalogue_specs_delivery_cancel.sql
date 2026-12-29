-- Catalogue structure, delivery quoting, order cancellation and public ratings.
--
-- The spec filters need real data: RAM came from the price options, but
-- processor, screen size and graphics only existed as free text in `spec`.
-- They are now columns, backfilled from that text where it can be read
-- reliably. `storage_gb` has no source data yet, so it stays empty and the
-- storefront hides the filter until the shop fills it in.

alter table public.ik_products
  add column if not exists processor text,
  add column if not exists screen_inches numeric(3,1),
  add column if not exists graphics text,
  add column if not exists storage_gb integer;

update public.ik_products p
set processor = coalesce(
      nullif(btrim(p.processor), ''),
      nullif(btrim(split_part(p.spec, '•', 1)), '')
    ),
    screen_inches = coalesce(
      p.screen_inches,
      nullif(substring(p.spec from '([0-9]{1,2}(?:\.[0-9])?)\s*″'), '')::numeric
    ),
    graphics = coalesce(
      nullif(btrim(p.graphics), ''),
      nullif(substring(p.spec from '((RTX|GTX|RX|Radeon|Arc)[ ]*[0-9]{3,4})'), ''),
      nullif(substring(p.spec from '((Iris Xe|UHD Graphics|Radeon Graphics))'), '')
    )
where p.category in ('Business', 'Gaming', 'Student');

-- New public spec columns for the storefront.
grant select (processor, screen_inches, graphics, storage_gb)
  on public.ik_products to anon, authenticated;

-- ---------------------------------------------------------------------------
-- Delivery quote
-- ---------------------------------------------------------------------------

-- Shop pickup point: Hafeez Center, Gulberg III, Lahore.
create or replace function public.ik_shop_lat() returns double precision
language sql immutable as $$ select 31.5204::double precision $$;

create or replace function public.ik_shop_lng() returns double precision
language sql immutable as $$ select 74.3587::double precision $$;

create or replace function public.ik_add_business_days(p_from date, p_days integer)
returns date
language plpgsql
immutable
set search_path = ''
as $$
declare
  result date := p_from;
  remaining integer := greatest(p_days, 0);
begin
  while remaining > 0 loop
    result := result + 1;
    -- Sundays are closed for dispatch.
    if extract(dow from result) <> 0 then
      remaining := remaining - 1;
    end if;
  end loop;
  return result;
end $$;

-- Fee tiers are intentionally readable and easy to audit. Distances are the
-- straight-line distance from the shop, not a road route.
create or replace function public.ik_delivery_quote(
  p_latitude double precision,
  p_longitude double precision
)
returns jsonb
language plpgsql
stable
set search_path = ''
as $$
declare
  km numeric(5,1);
  fee integer;
  days integer;
begin
  if p_latitude is null or p_longitude is null
     or p_latitude not between -90 and 90
     or p_longitude not between -180 and 180 then
    raise exception 'Select a delivery pin before placing your order.'
      using errcode = '22023';
  end if;

  km := round((
    6371 * 2 * asin(sqrt(
      power(sin(radians(p_latitude - public.ik_shop_lat()) / 2), 2)
      + cos(radians(public.ik_shop_lat()))
        * cos(radians(p_latitude))
        * power(sin(radians(p_longitude - public.ik_shop_lng()) / 2), 2)
    ))
  )::numeric, 1);

  fee := case
    when km <= 5 then 150
    when km <= 15 then 250
    when km <= 30 then 400
    else 600
  end;
  days := case when km <= 15 then 2 else 3 end;

  return jsonb_build_object(
    'distance_km', km,
    'fee', fee,
    'eta', public.ik_add_business_days(current_date, days)
  );
end $$;

grant execute on function public.ik_delivery_quote(double precision, double precision)
  to anon, authenticated;

alter table public.ik_orders
  add column if not exists delivery_fee integer not null default 0,
  add column if not exists distance_km numeric(5,1),
  add column if not exists eta date;

-- ---------------------------------------------------------------------------
-- Checkout: prices, delivery fee and ETA are all decided in the database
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
  p_items jsonb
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

  insert into public.ik_orders (
    id, customer, phone, city, address, latitude, longitude,
    payment, items, status, buyer, paid, reserved,
    delivery_fee, distance_km, eta
  ) values (
    new_id, btrim(p_customer), p_phone, btrim(p_city), btrim(p_address),
    p_latitude, p_longitude,
    p_payment, priced, 'Pending', (select auth.uid()), false, false,
    (quote ->> 'fee')::integer, (quote ->> 'distance_km')::numeric, (quote ->> 'eta')::date
  );

  return jsonb_build_object(
    'id', new_id,
    'items_total', items_total,
    'delivery_fee', (quote ->> 'fee')::integer,
    'total', items_total + (quote ->> 'fee')::integer,
    'distance_km', (quote ->> 'distance_km')::numeric,
    'eta', quote ->> 'eta'
  );
end $$;

revoke all on function public.ik_place_order(
  text, text, text, text, double precision, double precision, text, jsonb
) from public;
grant execute on function public.ik_place_order(
  text, text, text, text, double precision, double precision, text, jsonb
) to anon, authenticated;

-- ---------------------------------------------------------------------------
-- Cancellation before dispatch
-- ---------------------------------------------------------------------------

create or replace function public.ik_cancel_order(p_ref uuid)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  target public.ik_orders%rowtype;
begin
  select * into target from public.ik_orders where id = p_ref;
  if not found then
    raise exception 'Order not found. Check the reference and try again.'
      using errcode = '22023';
  end if;
  if (select auth.uid()) is null or target.buyer is distinct from (select auth.uid()) then
    raise exception 'Sign in with the account that placed this order to cancel it.'
      using errcode = '42501';
  end if;
  if target.status not in ('Pending', 'Confirmed', 'Inspected') then
    raise exception 'This order is already % and can no longer be cancelled online. Message us on WhatsApp.', target.status
      using errcode = '22023';
  end if;

  -- The stock trigger releases the reservation when the status changes.
  update public.ik_orders set status = 'Cancelled' where id = p_ref;

  return jsonb_build_object('id', p_ref, 'status', 'Cancelled');
end $$;

revoke all on function public.ik_cancel_order(uuid) from public;
grant execute on function public.ik_cancel_order(uuid) to authenticated;

-- ---------------------------------------------------------------------------
-- Public rating and popularity aggregates
-- ---------------------------------------------------------------------------

create or replace function public.ik_product_stats()
returns table (
  product_id integer,
  avg_rating numeric,
  review_count integer,
  sold_count integer
)
language sql
stable
security definer
set search_path = ''
as $$
  with reviewed as (
    select substring(product from '^p([0-9]+)')::integer as pid,
           round(avg(rating)::numeric, 1) as avg_rating,
           count(*)::integer as review_count
    from public.ik_reviews
    where approved and product ~ '^p[0-9]+'
    group by 1
  ), sold as (
    select (line ->> 'id')::integer as pid,
           sum((line ->> 'qty')::integer)::integer as sold_count
    from public.ik_orders o
    cross join lateral jsonb_array_elements(o.items) line
    where o.status <> 'Cancelled'
    group by 1
  )
  select coalesce(reviewed.pid, sold.pid),
         coalesce(reviewed.avg_rating, 0),
         coalesce(reviewed.review_count, 0),
         coalesce(sold.sold_count, 0)
  from reviewed
  full join sold on sold.pid = reviewed.pid;
$$;

comment on function public.ik_product_stats() is
  'Public, aggregate-only ratings and sales counts. No customer data is exposed.';

revoke all on function public.ik_product_stats() from public;
grant execute on function public.ik_product_stats() to anon, authenticated;

-- ---------------------------------------------------------------------------
-- Verified buyers on reviews
-- ---------------------------------------------------------------------------

alter table public.ik_reviews
  add column if not exists buyer uuid default auth.uid(),
  add column if not exists verified boolean not null default false;

create or replace function public.ik_review_guard()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform public.ik_throttle('review', 6, interval '1 hour');

  new.approved := false;
  new.reviewer := btrim(coalesce(new.reviewer, ''));
  new.body := btrim(coalesce(new.body, ''));
  new.product := btrim(coalesce(new.product, ''));
  new.rating := greatest(1, least(5, coalesce(new.rating, 5)));
  new.buyer := (select auth.uid());

  if length(new.reviewer) < 2 then
    raise exception 'Enter your name.' using errcode = '22023';
  end if;
  if length(new.body) < 1 then
    raise exception 'Write a short review.' using errcode = '22023';
  end if;
  if new.product = '' then
    raise exception 'Choose the product you are reviewing.' using errcode = '22023';
  end if;

  -- A verified badge needs a signed-in buyer with an order for this product.
  new.verified := new.buyer is not null and exists (
    select 1
    from public.ik_orders o
    cross join lateral jsonb_array_elements(o.items) line
    where o.buyer = new.buyer
      and o.status <> 'Cancelled'
      and (line ->> 'id')::integer = substring(new.product from '^p([0-9]+)')::integer
  );

  return new;
end $$;

notify pgrst, 'reload schema';
