import React, { useEffect, useState } from "react";
import { checked } from "./shared";

/**
 * Customer questions waiting for an answer. Approving publishes the answer to
 * the product page; the trigger on the table means a customer can never
 * publish one themselves.
 */
export default function Questions({ db, run, busy }) {
  const [rows, setRows] = useState([]);
  const [only, setOnly] = useState("unanswered");

  async function load() {
    const { data, error } = await db
      .from("ik_questions")
      .select("id,product,asker,body,answer,answered_by,approved,created")
      .order("created", { ascending: false })
      .limit(200);
    if (!error) setRows(data || []);
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const shown =
    only === "unanswered"
      ? rows.filter((q) => !q.approved)
      : only === "published"
        ? rows.filter((q) => q.approved)
        : rows;

  async function publish(e, question) {
    e.preventDefault();
    const form = e.target;
    const answer = form.elements.answer.value.trim();
    const answeredBy = form.elements.answered_by.value.trim() || "IK Computers";
    if (answer.length < 2) {
      alert("Write an answer first.");
      return;
    }
    await run(async () => {
      await checked(
        db
          .from("ik_questions")
          .update({ answer, answered_by: answeredBy, approved: true })
          .eq("id", question.id),
      );
      await load();
    }, "Answer published");
  }

  async function remove(question) {
    if (!confirm(`Delete the question from ${question.asker}?`)) return;
    await run(async () => {
      await checked(db.from("ik_questions").delete().eq("id", question.id));
      await load();
    }, "Question deleted");
  }

  return (
    <div className="questionsAdmin">
      <div className="bar">
        <select
          aria-label="Filter questions"
          value={only}
          onChange={(e) => setOnly(e.target.value)}
        >
          <option value="unanswered">Awaiting answer</option>
          <option value="published">Published</option>
          <option value="all">All questions</option>
        </select>
      </div>
      {shown.length === 0 && <p>Nothing here.</p>}
      {shown.map((q) => (
        <div className="box" key={q.id}>
          <header>
            <strong>{q.asker}</strong> · product {q.product} ·{" "}
            {new Date(q.created).toLocaleDateString()}
            {q.approved && <em> · published</em>}
          </header>
          <p>{q.body}</p>
          {q.answer && (
            <p>
              <strong>{q.answered_by || "IK Computers"}</strong>: {q.answer}
            </p>
          )}
          <form onSubmit={(e) => publish(e, q)}>
            <label>
              Answer
              <textarea
                name="answer"
                rows={2}
                maxLength={600}
                defaultValue={q.answer || ""}
                placeholder="Answer the customer's question"
              />
            </label>
            <label>
              Answered by
              <input
                name="answered_by"
                defaultValue={q.answered_by || "IK Computers"}
                maxLength={60}
              />
            </label>
            <button className="primary" disabled={busy}>
              {q.approved ? "Update answer" : "Publish answer"}
            </button>
            <button type="button" disabled={busy} onClick={() => remove(q)}>
              Delete
            </button>
          </form>
        </div>
      ))}
    </div>
  );
}
