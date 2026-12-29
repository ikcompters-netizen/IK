import { describe, expect, it } from "vitest";
import { cartCount, cartTotal, orderLines } from "./cart";
import { productKey, variants } from "./products";

const laptop = {
  id: 12,
  name: "HP EliteBook 840 G8",
  price: 94500,
  price16: 102500,
  category: "Business",
  condition: "Used",
  photo: "https://example.test/1.webp",
  details: {},
};

const code = productKey;
const bag = variants(laptop); // 8GB and 16GB options
const cart = { "p12-8": 1, "p12-16": 2 };

describe("cart", () => {
  it("counts items across memory options", () => {
    expect(cartCount(bag, cart, code)).toBe(3);
  });

  it("totals the cart from catalogue prices", () => {
    expect(cartTotal(bag, cart, code)).toBe(94500 + 2 * 102500);
  });

  it("ignores missing quantities", () => {
    expect(cartTotal(bag, {}, code)).toBe(0);
  });
});

describe("orderLines", () => {
  it("sends only id, ram and quantity", () => {
    for (const line of orderLines(bag, cart, code)) {
      expect(Object.keys(line).sort()).toEqual(["id", "qty", "ram"]);
    }
  });

  it("never includes a price or a name", () => {
    const payload = JSON.stringify(orderLines(bag, cart, code));
    expect(payload).not.toContain("price");
    expect(payload).not.toContain("102500");
    expect(orderLines(bag, cart, code)).toEqual([
      { id: 12, ram: 8, qty: 1 },
      { id: 12, ram: 16, qty: 2 },
    ]);
  });
});
