// @vitest-environment jsdom
import React from "react";
import { afterEach, describe, expect, it } from "vitest";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import Questions from "./Questions";

afterEach(cleanup);

const approved = [
  {
    id: "q1",
    asker: "Ayesha",
    body: "Does it include the original charger?",
    answer: "Yes, with the original 65W charger.",
    answered_by: "IK Computers",
    created: "2026-12-20T10:00:00Z",
  },
];

function makeDb({ insertError = null, rows = approved } = {}) {
  const inserts = [];
  const db = {
    from: () => ({
      select: () => ({
        eq: () => ({
          eq: () => ({
            order: () => ({
              limit: () => Promise.resolve({ data: rows, error: null }),
            }),
          }),
        }),
      }),
      insert: (payload) => {
        inserts.push(payload);
        return Promise.resolve({ error: insertError });
      },
    }),
  };
  return { db, inserts };
}

describe("Questions", () => {
  it("shows published questions and answers", async () => {
    const { db } = makeDb();
    render(<Questions db={db} product="p9" />);
    await waitFor(() =>
      expect(
        screen.getByText("Does it include the original charger?"),
      ).toBeTruthy(),
    );
    expect(
      screen.getByText("Yes, with the original 65W charger."),
    ).toBeTruthy();
  });

  it("sends only the product, name and question — never an approval", async () => {
    const { db, inserts } = makeDb();
    render(<Questions db={db} product="p9" />);
    fireEvent.click(
      screen.getByRole("button", { name: /Ask a question about this laptop/ }),
    );
    fireEvent.change(screen.getByLabelText("Your name"), {
      target: { value: "Bilal" },
    });
    fireEvent.change(screen.getByLabelText("Your question"), {
      target: { value: "Is the RAM upgradeable?" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Send question" }));

    await waitFor(() => expect(inserts).toHaveLength(1));
    expect(inserts[0]).toEqual({
      product: "p9",
      asker: "Bilal",
      body: "Is the RAM upgradeable?",
    });
    expect(inserts[0]).not.toHaveProperty("approved");
    expect(inserts[0]).not.toHaveProperty("answer");
  });

  it("surfaces a database refusal instead of pretending it worked", async () => {
    const { db } = makeDb({
      insertError: { message: "Write your question in a few words." },
    });
    render(<Questions db={db} product="p9" />);
    fireEvent.click(
      screen.getByRole("button", { name: /Ask a question about this laptop/ }),
    );
    fireEvent.change(screen.getByLabelText("Your name"), {
      target: { value: "Bilal" },
    });
    fireEvent.change(screen.getByLabelText("Your question"), {
      target: { value: "Is the RAM upgradeable?" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Send question" }));

    await waitFor(() =>
      expect(
        screen.getByText("Write your question in a few words."),
      ).toBeTruthy(),
    );
  });
});
