import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { PRODUCT_COLUMNS, accessory, productPath } from "./catalog";

const grantFile = fileURLToPath(
  new URL(
    "../../supabase/migrations/20261229090400_product_column_grants.sql",
    import.meta.url,
  ),
);

describe("product columns", () => {
  const sql = readFileSync(grantFile, "utf8");
  const anonGrant = sql.slice(
    sql.indexOf("grant select ("),
    sql.indexOf("to anon"),
  );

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
