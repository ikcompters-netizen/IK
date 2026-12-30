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

/** True for the accessories hub and for each accessory category. */
export const isGear = (filter = "") =>
  filter === "Accessories" || accessories.includes(filter);

export const categoryLabel = (name) => (name === "Mice" ? "Mouse" : name);

/**
 * What the header search box is allowed to find.
 *
 * Laptops and accessories are separate shops: a query typed on a laptop page
 * must never return chargers or cables, and a query typed inside the
 * accessories shop must never return laptops. The wishlist is the exception —
 * it holds whatever the shopper saved.
 */
export const searchScope = (products, filter = "") =>
  isGear(filter)
    ? products.filter(accessory)
    : filter === "Wishlist"
      ? products
      : products.filter((p) => !accessory(p));

/**
 * Columns the browser may read from ik_products.
 *
 * This list must stay in sync with the column grants across
 * supabase/migrations/ (the newest grant wins). Anything that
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
  "processor",
  "screen_inches",
  "graphics",
  "storage_gb",
];

export const productColumns = PRODUCT_COLUMNS.join(",");
