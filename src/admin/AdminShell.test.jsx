// @vitest-environment jsdom
import React from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, render } from "@testing-library/react";

vi.mock("../lib/supabase", () => ({
  db: {
    from: () => ({
      select: () => ({ order: () => Promise.resolve({ data: [], error: null }) }),
    }),
    auth: {
      onAuthStateChange: () => ({
        data: { subscription: { unsubscribe: () => {} } },
      }),
      signInWithPassword: () => Promise.resolve({ data: { user: null } }),
      signOut: () => Promise.resolve({ error: null }),
    },
  },
}));

const { default: Admin } = await import("./AdminShell");

afterEach(cleanup);

describe("Admin shell", () => {
  it("asks for credentials while signed out", () => {
    const { container } = render(<Admin />);
    expect(container.textContent).toContain("Admin sign in");
    expect(container.querySelector('input[name="email"]')).toBeTruthy();
    expect(container.querySelector('input[name="password"]')).toBeTruthy();
  });
});
