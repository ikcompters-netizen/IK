import { readFileSync, readdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { PRODUCT_COLUMNS, accessory, productPath } from "./catalog";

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
