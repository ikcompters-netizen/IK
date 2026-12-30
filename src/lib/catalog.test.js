import { readFileSync, readdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import {
  PRODUCT_COLUMNS,
  accessory,
  isGear,
  productPath,
  searchScope,
} from "./catalog";

const migrations = fileURLToPath(
  new URL("../../supabase/migrations/", import.meta.url),
);

// Every grant from every migration counts, so a column added later still has
// to be granted to anonymous visitors before the storefront may request it.
const grantedToAnon = readdirSync(migrations)
  .filter((file) => file.endsWith(".sql"))
  .sort()
  .map((file) => readFileSync(migrations + file, "utf8"))
  .join("\n");

describe("product columns", () => {
  const anonGrant = grantedToAnon;

  it("only asks the API for columns anonymous visitors may read", () => {
    for (const column of PRODUCT_COLUMNS) {
      expect(anonGrant, `${column} is missing from the anon grant`).toContain(
        column,
      );
    }
  });

  it("never requests internal columns", () => {
    for (const column of ["model_url", "cost", "supplier", "notes"]) {
      expect(PRODUCT_COLUMNS).not.toContain(column);
    }
  });

  it("reads the structured spec columns the filters need", () => {
    for (const column of [
      "processor",
      "screen_inches",
      "graphics",
      "storage_gb",
    ]) {
      expect(PRODUCT_COLUMNS).toContain(column);
    }
  });
});

describe("productPath", () => {
  it("routes laptops and accessories separately", () => {
    expect(
      productPath({ id: 7, name: "Dell Latitude 5420", category: "Business" }),
    ).toBe("/laptops/7-dell-latitude-5420");
    expect(productPath({ id: 171, name: "USB Mouse", category: "Mice" })).toBe(
      "/accessories/171-usb-mouse",
    );
  });

  it("recognises accessory categories", () => {
    expect(accessory({ category: "Mice" })).toBe(true);
    expect(accessory({ category: "Gaming" })).toBe(false);
  });
});

describe("search scope", () => {
  const laptop = { id: 1, name: "HP EliteBook", category: "Business" };
  const charger = {
    id: 13,
    name: "HP 45W Charger",
    category: "Laptop chargers",
  };
  const mouse = { id: 171, name: "USB Mouse", category: "Mice" };
  const products = [laptop, charger, mouse];

  it("keeps accessories out of the laptop search", () => {
    expect(searchScope(products, "").map((p) => p.id)).toEqual([1]);
    expect(searchScope(products, "Used").map((p) => p.id)).toEqual([1]);
    expect(searchScope(products, "All Laptops").map((p) => p.id)).toEqual([1]);
  });

  it("searches accessories only inside the accessories shop", () => {
    expect(searchScope(products, "Accessories").map((p) => p.id)).toEqual([
      13, 171,
    ]);
    expect(searchScope(products, "Laptop chargers").map((p) => p.id)).toEqual([
      13, 171,
    ]);
  });

  it("lets the wishlist search everything the shopper saved", () => {
    expect(searchScope(products, "Wishlist").map((p) => p.id)).toEqual([
      1, 13, 171,
    ]);
  });

  it("recognises the accessories hub and its categories", () => {
    expect(isGear("Accessories")).toBe(true);
    expect(isGear("Mice")).toBe(true);
    expect(isGear("All Laptops")).toBe(false);
    expect(isGear("")).toBe(false);
  });
});
