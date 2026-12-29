export const catalogURL = "https://bwdlqokvpmajdbogdpfn.supabase.co",
  publishableKey = "sb_publishable_-SP5HNgQhkK1QvtIhVVsFw_Eg1RLu1c";

export const productPath = (p) =>
  (accessory(p) ? "/accessories/" : "/laptops/") +
  p.id +
  "-" +
  p.name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

export const accessories = [
  "Laptop chargers",
  "Video cables",
  "Mice",
  "Keyboards",
];

export const accessory = (p) => accessories.includes(p.category);

export const categoryLabel = (name) => (name === "Mice" ? "Mouse" : name);

/**
 * Columns the browser may read from ik_products.
 *
 * This list must stay in sync with
 * supabase/migrations/20261229090400_product_column_grants.sql. Anything that
 * is not listed here (cost, supplier, internal notes) is not readable with the
 * publishable key, even if a future query asks for it.
 */
export const PRODUCT_COLUMNS = [
  "id",
  "name",
  "spec",
  "price",
  "price16",
  "photo",
  "rear",
  "category",
  "condition",
  "published",
  "stock",
  "details",
];

export const productColumns = PRODUCT_COLUMNS.join(",");
