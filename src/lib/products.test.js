import { describe, expect, it } from "vitest";
import {
  memoryLabel,
  normalizePhoto,
  productKey,
  storageOf,
  variants,
} from "./products";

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

describe("productKey", () => {
  it("includes the memory option", () => {
    expect(productKey(laptop)).toBe("p12");
    expect(productKey({ ...laptop, ram: 16 })).toBe("p12-16");
  });
});

describe("variants", () => {
  it("offers 8GB and 16GB when a 16GB price exists", () => {
    const options = variants(laptop);
    expect(options.map((v) => v.ram)).toEqual([8, 16]);
    expect(options.map((v) => v.price)).toEqual([94500, 102500]);
  });

  it("offers only 8GB when there is no 16GB price", () => {
    expect(variants({ ...laptop, price16: null }).map((v) => v.ram)).toEqual([
      8,
    ]);
  });

  it("treats accessories as a single option", () => {
    const options = variants({
      ...laptop,
      category: "Mice",
      price16: null,
      ram: undefined,
    });
    expect(options).toHaveLength(1);
    expect(options[0].ram).toBe(0);
  });

  it("labels memory without claiming a storage size", () => {
    for (const option of variants(laptop)) {
      expect(option.name).toContain(`${option.ram}GB RAM`);
      expect(option.name.toUpperCase()).not.toContain("256GB");
    }
  });
});

describe("memoryLabel", () => {
  it("shows RAM only when storage is unknown", () => {
    expect(memoryLabel(laptop)).toBe("8GB RAM");
  });

  it("adds storage recorded in details", () => {
    expect(memoryLabel({ ...laptop, details: { Storage: "512GB" } })).toBe(
      "8GB RAM • 512GB SSD",
    );
  });

  it("is empty for accessories", () => {
    expect(memoryLabel({ ...laptop, category: "Keyboards" })).toBe("");
  });
});

describe("storageOf", () => {
  it("reads common detail keys and ignores prose", () => {
    expect(storageOf({ details: { SSD: "1TB" } })).toBe("1TB");
    expect(storageOf({ details: { Storage: "soldered" } })).toBe("");
    expect(storageOf({})).toBe("");
  });
});

describe("normalizePhoto", () => {
  it("maps known gear placeholders to the local photo", () => {
    expect(
      normalizePhoto({
        ...laptop,
        id: 171,
        category: "Mice",
        photo: "/mouse.jpg",
      }),
    ).toMatchObject({ photo: "/gear/171.webp" });
  });

  it("leaves laptops and real photos alone", () => {
    expect(normalizePhoto(laptop).photo).toBe(laptop.photo);
    expect(
      normalizePhoto({
        ...laptop,
        id: 172,
        category: "Mice",
        photo: "https://cdn.example.test/mouse.webp",
      }).photo,
    ).toBe("https://cdn.example.test/mouse.webp");
  });
});
