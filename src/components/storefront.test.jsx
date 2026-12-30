// @vitest-environment jsdom
import React from "react";
import { afterEach, describe, expect, it } from "vitest";
import { cleanup, render, screen, fireEvent } from "@testing-library/react";
import ProductCard from "./ProductCard";
import CompareTray from "./CompareTray";
import RefineBar from "./RefineBar";
import Storefront from "../pages/Storefront";
import Photo from "./Photo";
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

// The home page reads reviews through db; an inert thenable query is enough.
const dbStub = {
  from: () => {
    const query = {
      select: () => query,
      eq: () => query,
      order: () => query,
      limit: () => Promise.resolve({ data: [], error: null }),
      then: (resolve) =>
        Promise.resolve({ data: [], error: null }).then(resolve),
    };
    return query;
  },
};

describe("ProductCard", () => {
  it("shows RAM without inventing a storage size", () => {
    const { container } = render(
      <ProductCard p={laptop} liked={false} onLike={noop} money={money} />,
    );
    expect(container.textContent).toContain("8GB RAM");
    expect(container.textContent).not.toContain("256GB");
  });

  it("shows a low-stock badge and the star rating", () => {
    const { container } = render(
      <ProductCard
        p={laptop}
        liked={false}
        onLike={noop}
        money={money}
        stats={{ rating: 4.6, reviews: 12 }}
      />,
    );
    expect(container.textContent).toContain("Only 2 left");
    expect(
      container.querySelector(".rating")?.getAttribute("aria-label"),
    ).toContain("4.6 out of 5 from 12 verified reviews");
  });

  it("hides the badge when stock is healthy or unknown", () => {
    const { container } = render(
      <ProductCard
        p={{ ...laptop, stock: 12 }}
        liked={false}
        onLike={noop}
        money={money}
      />,
    );
    expect(container.textContent).not.toContain("Only");
    expect(container.querySelector(".rating")).toBeNull();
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

describe("Photo", () => {
  it("shows a placeholder instead of a broken image", () => {
    const { container } = render(<Photo src="" alt="HP 45W Charger" />);
    const box = container.querySelector(".photoMissing");
    expect(box).toBeTruthy();
    expect(box.getAttribute("aria-label")).toContain("HP 45W Charger");
    expect(container.querySelector("img")).toBeNull();
  });

  it("swaps a photo that fails to load for the placeholder", () => {
    const { container } = render(
      <Photo src="/chargers/missing.webp" alt="Dell 90W" />,
    );
    fireEvent.error(container.querySelector("img"));
    expect(container.querySelector(".photoMissing")).toBeTruthy();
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

  it("lists every accessory on the accessories page", () => {
    const charger = {
      ...mouse,
      id: 13,
      name: "HP 45W Blue Pin Charger",
      category: "Laptop chargers",
    };
    const { container } = render(
      <Storefront
        {...props}
        products={[laptop, mouse, charger]}
        laptops={[laptop]}
        list={[mouse, charger]}
        filter="Accessories"
        gear
      />,
    );
    const text = container.textContent;
    // Both accessories, and neither the laptop nor a laptop-style refine bar.
    expect(text).toContain("USB Mouse");
    expect(text).toContain("HP 45W Blue Pin Charger");
    expect(text).not.toContain("HP EliteBook 840 G8");
    expect(text).toContain("2 accessories");
    expect(text).toContain("All accessories");
    expect(screen.queryByLabelText("Sort products")).toBeTruthy();
    expect(container.querySelector(".gearShop .grid")).toBeTruthy();
    // The charger finder works here too, so 115 look-alike chargers can be
    // narrowed by wattage or connector.
    expect(container.textContent).toContain("Find a laptop charger");
  });

  it("gives accessories their own band on the home page", () => {
    const { container } = render(
      <Storefront
        {...props}
        products={[laptop, mouse]}
        laptops={[laptop]}
        list={[laptop, mouse]}
        home
        db={dbStub}
      />,
    );
    const band = container.querySelector(".gearBand");
    expect(band).toBeTruthy();
    expect(band.textContent).toContain("Accessories & parts");
    expect(band.textContent).toContain("1 item");
    // Accessories no longer repeat as a laptop-looking card group.
    expect(container.textContent).not.toContain("Accessories laptops");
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

describe("CompareTray", () => {
  it("waits for two products before comparing", () => {
    render(
      <CompareTray
        products={[laptop]}
        onRemove={noop}
        onOpen={noop}
        onClear={noop}
      />,
    );
    const button = screen.getByRole("button", { name: "Add one more" });
    expect(button.disabled).toBe(true);
  });

  it("opens the comparison once two are picked", () => {
    let opened = 0;
    render(
      <CompareTray
        products={[laptop, { ...laptop, id: 6, name: "ASUS TUF F15" }]}
        onRemove={noop}
        onOpen={() => (opened += 1)}
        onClear={noop}
      />,
    );
    fireEvent.click(
      screen.getByRole("button", { name: "Compare side by side" }),
    );
    expect(opened).toBe(1);
  });

  it("removes a product by name", () => {
    let removed = null;
    render(
      <CompareTray
        products={[laptop]}
        onRemove={(p) => (removed = p.id)}
        onOpen={noop}
        onClear={noop}
      />,
    );
    fireEvent.click(
      screen.getByRole("button", {
        name: "Remove HP EliteBook 840 G8 from comparison",
      }),
    );
    expect(removed).toBe(1);
  });
});

describe("RefineBar", () => {
  const facets = {
    brands: ["HP", "ASUS"],
    processors: ["Intel Core i5", "AMD Ryzen 5"],
    graphics: ["Integrated", "RTX 3050"],
    screens: ["13–14″"],
    ram: ["8", "16"],
    storage: [],
    conditions: ["New", "Used"],
  };

  it("offers multi-select brands and spec dropdowns", () => {
    render(
      <RefineBar count={2} limits={{}} setLimits={noop} facets={facets} />,
    );
    expect(screen.getByText("2 matches")).toBeTruthy();
    expect(screen.getByText(/Brand/)).toBeTruthy();
    expect(screen.getByLabelText("Processor")).toBeTruthy();
    expect(screen.getByLabelText("Memory")).toBeTruthy();
  });

  it("hides the storage filter while the shop has no storage data", () => {
    render(
      <RefineBar count={2} limits={{}} setLimits={noop} facets={facets} />,
    );
    expect(screen.queryByLabelText("Storage")).toBeNull();
  });

  it("reports how many filters are active", () => {
    render(
      <RefineBar
        count={0}
        limits={{ brands: ["HP"], ram: "16", Condition: "Used" }}
        setLimits={noop}
        facets={facets}
      />,
    );
    expect(
      screen.getByRole("button", { name: /Clear filters \(3\)/ }),
    ).toBeTruthy();
  });
});
