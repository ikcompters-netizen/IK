-- Order line labels must not invent a storage size.
--
-- The delivery trigger rebuilt each order line as "Name · 8GB / 256GB", but
-- the catalogue has no storage column, so every order claimed a 256 GB SSD.
-- Labels now use the memory option only; storage is confirmed by the shop.

create or replace function public.ik_check_delivery()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  line jsonb;
  checked_items jsonb := '[]';
  model public.ik_products%rowtype;
  cost integer;
  accessory boolean;
begin
  if coalesce(new.phone, '') !~ '^03[0-9]{9}$' then
    raise exception 'Enter an 11-digit mobile number starting with 03';
  end if;

  if new.latitude is null or new.longitude is null
     or new.latitude not between -90 and 90
     or new.longitude not between -180 and 180
     or length(trim(coalesce(new.city, ''))) < 2
     or length(trim(coalesce(new.customer, ''))) < 2
     or length(trim(coalesce(new.address, ''))) < 5 then
    raise exception 'Complete your delivery address and pin';
  end if;

  if coalesce(jsonb_array_length(new.items), 0) not between 1 and 100 then
    raise exception 'Invalid cart';
  end if;

  for line in select jsonb_array_elements(new.items) loop
    select * into model
    from public.ik_products
    where id = (line ->> 'id')::integer
      and published;

    accessory := model.category in ('Laptop chargers', 'Video cables', 'Mice', 'Keyboards');

    cost := case
      when accessory then
        case when line ->> 'ram' = '0' then model.price end
      else
        case line ->> 'ram'
          when '8' then model.price
          when '16' then model.price16
        end
    end;

    if cost is null
       or cost is distinct from (line ->> 'price')::integer
       or coalesce((line ->> 'qty')::integer, 0) not between 1 and 999 then
      raise exception 'Cart changed. Refresh to confirm current prices and availability.';
    end if;

    checked_items := checked_items || jsonb_build_array(jsonb_build_object(
      'id', model.id,
      'name', case
        when accessory then model.name
        else model.name || ' · ' || (line ->> 'ram') || 'GB RAM'
      end,
      'ram', (line ->> 'ram')::integer,
      'price', cost,
      'qty', (line ->> 'qty')::integer
    ));
  end loop;

  new.items := checked_items;
  return new;
end $$;
