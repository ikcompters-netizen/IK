import { describe, expect, it } from "vitest";
import { formatDate, money, orderTotal } from "./money";

describe("money", () => {
  it("formats whole rupees with thousands separators", () => {
    expect(money(94500)).toBe("Rs. 94,500");
    expect(money(102500)).toBe("Rs. 102,500");
  });

  it("formats numeric strings and empty values", () => {
    expect(money("1500")).toBe("Rs. 1,500");
    expect(money(null)).toBe("Rs. 0");
    expect(money(undefined)).toBe("Rs. 0");
  });
});

describe("orderTotal", () => {
  it("adds quantity x price for each line", () => {
    expect(
      orderTotal({
        items: [
          { qty: 1, price: 94500 },
          { qty: 2, price: "1200" },
        ],
      }),
    ).toBe(96900);
  });

  it("tolerates missing or malformed lines", () => {
    expect(orderTotal({ items: [{ qty: 1 }] })).toBe(0);
    expect(orderTotal({})).toBe(0);
    expect(orderTotal(null)).toBe(0);
  });
});

describe("formatDate", () => {
  it("formats delivery dates without timezone drift", () => {
    expect(formatDate("2026-12-31")).toBe("Thu 31 Dec 2026");
    expect(formatDate("2027-01-01")).toBe("Fri 1 Jan 2027");
  });

  it("returns an empty string for missing or bad values", () => {
    expect(formatDate("")).toBe("");
    expect(formatDate(null)).toBe("");
    expect(formatDate("not a date")).toBe("");
  });
});
