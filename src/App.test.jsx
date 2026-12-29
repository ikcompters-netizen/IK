// @vitest-environment jsdom
import React from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, waitFor } from "@testing-library/react";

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

const rows = [laptop];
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
    rpc: () => Promise.resolve({ data: null, error: null }),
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

describe("App shell", () => {
  it("renders the storefront without crashing", async () => {
    const { container } = render(<App />);
    expect(container.querySelector(".header")).toBeTruthy();
    expect(container.querySelector(".waFloat")).toBeTruthy();
    expect(container.textContent).toContain("IK Laptops");
  });

  it("renders the loaded catalogue", async () => {
    const { container } = render(<App />);
    await waitFor(() =>
      expect(container.textContent).toContain("HP EliteBook 840 G8"),
    );
  });
});
