import { describe, expect, it } from "vitest";
import {
  levenshtein,
  searchProducts,
  suggestProducts,
  tokenize,
} from "./search";

const thinkpad = {
  id: 5,
  name: "Lenovo ThinkPad T14",
  spec: "Ryzen 5 Pro · 14″ FHD",
  category: "Business",
  condition: "Used",
  processor: "Ryzen 5 Pro",
  details: {},
};
const macbook = {
  id: 4,
  name: "Apple MacBook Air M3",
  spec: "Apple M3 · 13.6″ Liquid Retina",
  category: "Student",
  condition: "New",
  processor: "Apple M3",
  details: {},
};
const mouse = {
  id: 171,
  name: "USB Mouse",
  spec: "Wired",
  category: "Mice",
  condition: "New",
  details: {},
};
const products = [thinkpad, macbook, mouse];

describe("levenshtein", () => {
  it("measures edit distance", () => {
    expect(levenshtein("thinkpd", "thinkpad")).toBe(1);
    expect(levenshtein("macbook", "macbook")).toBe(0);
    expect(levenshtein("", "abc")).toBe(3);
  });
});

describe("tokenize", () => {
  it("drops punctuation and keeps numbers", () => {
    expect(tokenize("ThinkPad T14 · 14″")).toEqual(["thinkpad", "t14", "14"]);
  });
});

describe("searchProducts", () => {
  it("finds ThinkPad with a typo", () => {
    expect(searchProducts(products, "thinkpd").map((p) => p.id)).toEqual([5]);
  });

  it("tolerates two edits in longer words", () => {
    expect(searchProducts(products, "macbuk").map((p) => p.id)).toEqual([4]);
  });

  it("finds mixed typos and model numbers", () => {
    expect(searchProducts(products, "thinkpd t14").map((p) => p.id)).toEqual([
      5,
    ]);
  });

  it("finds products by a prefix", () => {
    expect(searchProducts(products, "mac").map((p) => p.id)).toEqual([4]);
  });

  it("requires every token to match", () => {
    expect(searchProducts(products, "thinkpad mouse")).toEqual([]);
  });

  it("returns nothing for unrelated text", () => {
    expect(searchProducts(products, "printer")).toEqual([]);
  });

  it("does not fuzzy-match short tokens", () => {
    expect(searchProducts(products, "usv")).toEqual([]);
  });

  it("keeps the catalogue order without a query", () => {
    expect(searchProducts(products, "  ").map((p) => p.id)).toEqual([
      5, 4, 171,
    ]);
  });

  it("ranks a name match above a category match", () => {
    const ranked = searchProducts(products, "mouse");
    expect(ranked[0].id).toBe(171);
  });
});

describe("suggestProducts", () => {
  it("caps the suggestion list", () => {
    expect(suggestProducts(products, "m", 2)).toHaveLength(2);
  });
});
