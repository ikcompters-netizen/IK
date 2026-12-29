-- ik_orders.id relied on the browser generating a UUID (the checkout form sent
-- crypto.randomUUID()). Anything that inserts an order server-side — such as
-- ik_place_order() — failed with "null value in column id". Give the column a
-- database default so the order reference never depends on the client.

alter table public.ik_orders
  alter column id set default gen_random_uuid();
