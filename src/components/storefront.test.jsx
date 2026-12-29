// @vitest-environment jsdom
import React from "react";
import { afterEach, describe, expect, it } from "vitest";
import { cleanup, render } from "@testing-library/react";
import ProductCard from "./ProductCard";
import Storefront from "../pages/Storefront";
import { money } from "../lib/money";

afterEach(cleanup);

const laptop = {
  id: 1,
  name: "HP EliteBook 840 G8",
  spec: "i5 · 14in",
  price: 94500,
  price16: 102500,
  category: "Business",
  condition: "Used",
  photo: "/catalog/1-1.webp",
  details: {},
  stock: 2,
  published: true,
};

const mouse = {
  id: 171,
  name: "USB Mouse",
  spec: "Wired",
  price: 1500,
  category: "Mice",
  condition: "New",
  photo: "/gear/171.webp",
  details: {},
  stock: 5,
  published: true,
};

const noop = () => {};

describe("ProductCard", () => {
  it("shows RAM without inventing a storage size", () => {
    const { container } = render(
      <ProductCard p={laptop} liked={false} onLike={noop} money={money} />,
    );
    expect(container.textContent).toContain("8GB RAM");
    expect(container.textContent).not.toContain("256GB");
  });

  it("labels accessories with their category", () => {
    const { container } = render(
      <ProductCard p={mouse} liked={false} onLike={noop} money={money} />,
    );
    expect(container.textContent).toContain("Wired");
    expect(container.textContent).toContain("Mouse");
    expect(container.textContent).toContain("Rs. 1,500");
  });
});

describe("Storefront", () => {
  const props = {
    products: [laptop, mouse],
    laptops: [laptop],
    list: [laptop, mouse],
    loaded: true,
    failed: false,
    filter: "All Laptops",
    query: "",
    home: false,
    gear: false,
    wish: [],
    like: noop,
    code: (p) => "p" + p.id,
    sort: 0,
    setSort: noop,
    shop: noop,
    money,
    limits: {},
    setLimits: noop,
    historyItems: [],
    clearHistory: noop,
    db: {},
  };

  it("renders the filtered collection", () => {
    const { container } = render(<Storefront {...props} />);
    expect(container.textContent).toContain("All Laptops");
    expect(container.textContent).toContain("HP EliteBook 840 G8");
    expect(container.textContent).toContain("2 matches");
  });

  it("explains an empty catalogue", () => {
    const { container } = render(
      <Storefront
        {...props}
        products={[]}
        laptops={[]}
        list={[]}
        home={false}
      />,
    );
    expect(container.textContent).toContain("No products are currently listed");
  });
});
