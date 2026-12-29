import { describe, expect, it } from "vitest";
import {
  comparisonRows,
  facetsFor,
  graphicsLabel,
  matchesFacets,
  processorFamily,
  ramOptions,
  screenBucket,
  storageGb,
} from "./specs";

const thinkpad = {
  id: 5,
  name: "Lenovo ThinkPad T14",
  category: "Business",
  price: 69000,
  price16: 79000,
  model: "512GB",
  processor: "Ryzen 5 Pro",
  screen_inches: "14.0",
  graphics: null,
  storage_gb: null,
  stock: 2,
  details: {},
};

const tuf = {
  id: 6,
  name: "ASUS TUF F15",
  category: "Gaming",
  price: 185000,
  model: "512GB",
  processor: "Intel Core i7",
  screen_inches: null,
  graphics: "RTX 3050",
  storage_gb: 512,
  stock: 0,
  spec: "Intel Core i7 · RTX 3050",
  details: {},
};

const macbook = {
  id: 4,
  name: "Apple MacBook Air M3",
  category: "Student",
  price: 215000,
  model: "1TB",
  processor: "Apple M3",
  screen_inches: "13.6",
  spec: "Apple M3 · 13.6″ Liquid Retina",
  details: {},
};

describe("processorFamily", () => {
  it("groups Intel Core generations", () => {
    expect(processorFamily(thinkpad)).toBe("AMD Ryzen 5");
    expect(processorFamily(tuf)).toBe("Intel Core i7");
    expect(processorFamily({ spec: "Core i5 11th Gen · 14.0" })).toBe(
      "Intel Core i5",
    );
  });

  it("recognises Apple silicon", () => {
    expect(processorFamily(macbook)).toBe("Apple M series");
  });
});

describe("graphicsLabel", () => {
  it("prefers the stored value and falls back to the spec text", () => {
    expect(graphicsLabel(tuf)).toBe("RTX 3050");
    expect(graphicsLabel({ spec: "Intel Core i7 • RTX 4050" })).toBe(
      "RTX 4050",
    );
    expect(graphicsLabel(macbook)).toBe("Integrated");
  });
});

describe("screenBucket", () => {
  it("buckets by diagonal", () => {
    expect(screenBucket(thinkpad)).toBe("13–14″");
    expect(screenBucket({ screen_inches: 15.6 })).toBe("15–16″");
    expect(screenBucket({ screen_inches: 17.3 })).toBe("17″+");
    expect(screenBucket({ spec: "no size" })).toBe("");
  });
});

describe("memory and storage", () => {
  it("only offers memory the catalogue sells", () => {
    expect(ramOptions(thinkpad)).toEqual([8, 16]);
    expect(ramOptions(tuf)).toEqual([8]);
  });

  it("converts model labels to gigabytes", () => {
    expect(storageGb({ model: "512GB" })).toBe(512);
    expect(storageGb({ model: "1TB" })).toBe(1024);
    expect(storageGb({ storage_gb: 256, model: "1TB" })).toBe(256);
  });
});

describe("facetsFor", () => {
  it("offers only filters the catalogue can satisfy", () => {
    const facets = facetsFor([thinkpad, tuf, macbook]);
    expect(facets.brands).toEqual(["Apple", "ASUS", "Lenovo"]);
    // The TUF has no screen size recorded, so 15–16″ is not offered.
    expect(facets.screens).toEqual(["13–14″"]);
    expect(facets.ram).toEqual(["8", "16"]);
    // Only the TUF has a storage figure, so only 512GB is offered.
    expect(facets.storage).toEqual(["512"]);
  });

  it("hides storage entirely when no product has it", () => {
    expect(facetsFor([thinkpad, macbook]).storage).toEqual([]);
  });
});

describe("matchesFacets", () => {
  it("matches any selected brand", () => {
    expect(matchesFacets(thinkpad, { brands: ["ASUS", "Lenovo"] })).toBe(true);
    expect(matchesFacets(thinkpad, { brands: ["HP"] })).toBe(false);
  });

  it("combines facet filters", () => {
    expect(
      matchesFacets(thinkpad, {
        brands: ["Lenovo"],
        processor: "AMD Ryzen 5",
        ram: "16",
        screen: "13–14″",
      }),
    ).toBe(true);
    expect(matchesFacets(thinkpad, { ram: "32" })).toBe(false);
  });
});

describe("comparisonRows", () => {
  it("returns one value per product", () => {
    const rows = comparisonRows([thinkpad, tuf]);
    const price = rows.find((row) => row.label === "Price");
    expect(price.values).toEqual(["Rs. 69,000", "Rs. 185,000"]);
    const storage = rows.find((row) => row.label === "Storage");
    expect(storage.values).toEqual(["—", "512GB SSD"]);
    const stock = rows.find((row) => row.label === "Stock");
    expect(stock.values).toEqual(["2 available", "Sold out"]);
  });
});
