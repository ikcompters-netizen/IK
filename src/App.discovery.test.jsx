// @vitest-environment jsdom
import React from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";

const make = (id, name, price, extra = {}) => ({
  id,
  name,
  spec: "14in",
  price,
  category: "Business",
  condition: "Used",
  photo: `/catalog/${id}-1.webp`,
  details: {},
  stock: 2,
  published: true,
  ...extra,
});

const rows = [
  make(171, "HP 45W Blue Pin Charger", 5990, {
    category: "Laptop chargers",
    condition: "New",
    photo: "/chargers/171.webp",
    details: { Wattage: "45W", Connector: "HP blue pin", "Laptop brand": "HP" },
  }),
  make(1, "HP EliteBook 840 G8", 94500, { processor: "Intel Core i5" }),
  make(5, "Lenovo ThinkPad T14", 69000, { processor: "AMD Ryzen 5" }),
  make(4, "Apple MacBook Air M3", 215000, {
    processor: "Apple M3",
    price16: 240000,
  }),
];

const query = {
  select: () => query,
  eq: () => query,
  order: () => query,
  limit: () => Promise.resolve({ data: [], error: null }),
  then: (resolve) => Promise.resolve({ data: rows, error: null }).then(resolve),
};

vi.mock("./lib/supabase", () => ({
  db: {
    from: () => query,
    rpc: (name) =>
      Promise.resolve({
        data:
          name === "ik_product_stats"
            ? [
                {
                  product_id: 1,
                  avg_rating: 4.2,
                  review_count: 5,
                  sold_count: 3,
                },
                {
                  product_id: 5,
                  avg_rating: 4.8,
                  review_count: 9,
                  sold_count: 1,
                },
                {
                  product_id: 4,
                  avg_rating: 5,
                  review_count: 2,
                  sold_count: 0,
                },
              ]
            : null,
        error: null,
      }),
    auth: {
      onAuthStateChange: () => ({
        data: { subscription: { unsubscribe: () => {} } },
      }),
      getUser: () => Promise.resolve({ data: { user: null } }),
      signOut: () => Promise.resolve({ error: null }),
    },
  },
}));

const { default: App } = await import("./App");

afterEach(cleanup);

const renderCatalogue = async () => {
  const result = render(<App />);
  await waitFor(() =>
    expect(result.container.textContent).toContain("Apple MacBook Air M3"),
  );
  return result;
};

describe("catalogue discovery", () => {
  it("suggests a laptop for a typo while typing", async () => {
    await renderCatalogue();
    fireEvent.change(screen.getByLabelText(/Search laptops/), {
      target: { value: "macbuk" },
    });
    const options = await within(screen.getByRole("listbox")).findAllByRole(
      "option",
    );
    expect(options.map((o) => o.textContent).join(" ")).toContain(
      "Apple MacBook Air M3",
    );
  });

  it("collects laptops in the comparison tray", async () => {
    await renderCatalogue();
    const button = screen.getAllByRole("button", { name: "Compare" })[0];
    const name = button.closest("article").querySelector("h3").textContent;
    fireEvent.click(button);

    expect(button.getAttribute("aria-pressed")).toBe("true");
    const tray = screen.getByRole("region", { name: "Comparison tray" });
    expect(tray.textContent).toContain("Compare 1/3");
    expect(tray.textContent).toContain(name);
  });

  it("shows ratings from the stats function on the cards", async () => {
    await renderCatalogue();
    expect(
      screen.getAllByLabelText("Rated 4.8 out of 5 from 9 verified reviews")
        .length,
    ).toBeGreaterThan(0);
  });

  it("sorts the collection by price", async () => {
    const { container } = await renderCatalogue();
    fireEvent.click(screen.getAllByRole("button", { name: "All Laptops" })[0]);
    fireEvent.change(screen.getByLabelText("Sort products"), {
      target: { value: "1" },
    });

    const prices = [
      ...container.querySelectorAll(".grid article header strong"),
    ]
      .map((node) => Number(node.textContent.replace(/[^0-9]/g, "")))
      .filter(Boolean);
    expect(prices).toEqual([...prices].sort((a, b) => a - b));
    expect(prices.length).toBeGreaterThan(1);
  });

  it("keeps accessories out of the laptop search", async () => {
    await renderCatalogue();
    fireEvent.change(screen.getByLabelText(/Search laptops/), {
      target: { value: "charger" },
    });
    // A charger is in the catalogue, but the laptop search never offers it.
    const box = screen.getByRole("listbox");
    expect(within(box).queryAllByRole("option")).toEqual([]);
    expect(box.textContent).toContain("No matches");
  });

  it("lists every accessory on the accessories page", async () => {
    const { container } = await renderCatalogue();
    fireEvent.click(screen.getAllByRole("button", { name: "Accessories" })[0]);

    const names = [
      ...container.querySelectorAll(".gearShop .grid article h3"),
    ].map((node) => node.textContent);
    expect(names).toEqual(["HP 45W Blue Pin Charger"]);
    expect(container.textContent).toContain("All accessories");
    expect(container.textContent).toContain("1 accessory");
    // The laptop grid is gone: accessories are their own shop now.
    expect(container.querySelectorAll(".gearShop .grid article").length).toBe(
      1,
    );
  });

  it("shows the specs that tell near-identical chargers apart", async () => {
    const { container } = await renderCatalogue();
    fireEvent.click(screen.getAllByRole("button", { name: "Accessories" })[0]);
    const chips = [
      ...container.querySelectorAll(".gearShop .gearSpecs li"),
    ].map((node) => node.textContent);
    expect(chips).toEqual(["45W", "HP blue pin"]);
  });

  it("filters the accessories shop by charger wattage", async () => {
    const { container } = await renderCatalogue();
    fireEvent.click(screen.getAllByRole("button", { name: "Accessories" })[0]);

    // The finder is available inside the accessories shop, not just on chargers.
    fireEvent.change(screen.getByLabelText("Wattage"), {
      target: { value: "45W" },
    });
    expect(container.querySelectorAll(".gearShop .grid article").length).toBe(
      1,
    );

    fireEvent.change(screen.getByLabelText("Wattage"), {
      target: { value: "65W" },
    });
    expect(container.querySelectorAll(".gearShop .grid article").length).toBe(
      0,
    );
  });
});
