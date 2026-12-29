-- Server-side pricing for checkout.
--
-- The browser used to send {id, price, qty} and the order table trusted it
-- (a trigger rejected mismatches, but the client still had to know the price
-- and could not be trusted to pick it). ik_place_order() now takes only the
-- product id, memory option and quantity; every price, name and stock check is
-- read from ik_products inside the database. Any price sent by a browser is
-- ignored.
--
-- This also restores anonymous checkout: previously `anon` had no INSERT
-- privilege on ik_orders, so the storefront checkout failed with 42501.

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
returns uuid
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
  new_id uuid;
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
  if p_latitude is null or p_longitude is null
     or p_latitude not between -90 and 90
     or p_longitude not between -180 and 180 then
    raise exception 'Select a delivery pin before placing your order.' using errcode = '22023';
  end if;
  if p_payment is null or not (p_payment = any (payments)) then
    raise exception 'Choose a payment method.' using errcode = '22023';
  end if;
  if p_items is null
     or jsonb_typeof(p_items) <> 'array'
     or jsonb_array_length(p_items) not between 1 and 50 then
    raise exception 'Your cart is empty.' using errcode = '22023';
  end if;

  for line in select value from jsonb_array_elements(p_items) loop
    begin
      ram := coalesce((line ->> 'ram')::integer, 0);
      qty := (line ->> 'qty')::integer;
    exception when others then
      raise exception 'Your cart could not be read. Refresh and try again.'
        using errcode = '22023';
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

    priced := priced || jsonb_build_array(jsonb_build_object(
      'id', model.id,
      'name', model.name,
      'ram', ram,
      'price', unit_price,
      'qty', qty
    ));
  end loop;

  insert into public.ik_orders (
    customer, phone, city, address, latitude, longitude,
    payment, items, status, buyer, paid, reserved
  ) values (
    btrim(p_customer), p_phone, btrim(p_city), btrim(p_address), p_latitude, p_longitude,
    p_payment, priced, 'Pending', (select auth.uid()), false, false
  )
  returning id into new_id;

  return new_id;
end $$;

comment on function public.ik_place_order is
  'Creates a Pending order priced from ik_products. The only checkout entry point for the storefront.';

revoke all on function public.ik_place_order(
  text, text, text, text, double precision, double precision, text, jsonb
) from public;
grant execute on function public.ik_place_order(
  text, text, text, text, double precision, double precision, text, jsonb
) to anon, authenticated;

notify pgrst, 'reload schema';
