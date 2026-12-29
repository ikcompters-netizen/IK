-- Column level privileges for the products table.
--
-- The storefront used `select()` (every column). If a cost, supplier or
-- internal-note column is ever added to ik_products, every visitor would have
-- received it. Column privileges make the public shape of the table explicit:
-- new columns are private until they are added to this list on purpose.

revoke select on public.ik_products from anon, authenticated;

grant select (
  id, name, spec, price, price16, photo, rear,
  category, condition, published, stock, details
) on public.ik_products to anon;

grant select (
  id, name, spec, price, price16, photo, rear,
  category, condition, published, stock, details, model_url
) on public.ik_products to authenticated;

comment on column public.ik_products.details is
  'Public specification rows shown on the product page. Never put cost or supplier data here.';
