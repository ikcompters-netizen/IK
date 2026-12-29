import React, { useEffect, useState } from "react";
import { Trash2 } from "lucide-react";

/**
 * Product questions. Anyone may ask; nothing appears until staff answer and
 * approve it, and the database forbids the asker from setting either field.
 */
export default function Questions({ db, product }) {
  const [rows, setRows] = useState([]);
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  async function load() {
    const { data, error } = await db
      .from("ik_questions")
      .select("id,asker,body,answer,answered_by,created")
      .eq("product", product)
      .eq("approved", true)
      .order("created", { ascending: false })
      .limit(30);
    if (!error) setRows(data || []);
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [product]);

  async function submit(e) {
    e.preventDefault();
    if (busy) return;
    const form = e.target;
    const values = Object.fromEntries(new FormData(form));
    setBusy(true);
    try {
      const { error } = await db.from("ik_questions").insert({
        product,
        asker: values.asker,
        body: values.body,
      });
      setMessage(
        error
          ? error.message
          : "Thanks — we answer questions in the shop and publish them here.",
      );
      if (!error) {
        form.reset();
        setOpen(false);
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="questions" aria-labelledby="questions-heading">
      <h3 id="questions-heading">Questions and answers ({rows.length})</h3>
      {rows.length === 0 && <p>No published questions yet for this laptop.</p>}
      {rows.map((q) => (
        <article key={q.id}>
          <dl>
            <dt>
              <strong>{q.asker}</strong> asked
            </dt>
            <dd>{q.body}</dd>
            {q.answer && (
              <>
                <dt>
                  <strong>{q.answered_by || "IK Computers"}</strong> answered
                </dt>
                <dd>{q.answer}</dd>
              </>
            )}
          </dl>
        </article>
      ))}
      {!open ? (
        <button type="button" onClick={() => setOpen(true)}>
          Ask a question about this laptop
        </button>
      ) : (
        <form onSubmit={submit}>
          <input
            name="asker"
            required
            minLength={2}
            maxLength={60}
            placeholder="Your name"
            aria-label="Your name"
          />
          <textarea
            name="body"
            required
            minLength={5}
            maxLength={500}
            rows={3}
            placeholder="What would you like to know?"
            aria-label="Your question"
          />
          <button disabled={busy}>
            {busy ? "Sending…" : "Send question"}
          </button>
          <button type="button" onClick={() => setOpen(false)}>
            Cancel
          </button>
        </form>
      )}
      {message && <p role="status">{message}</p>}
    </section>
  );
}

/** Small helper used by both the storefront and the admin list. */
export const QuestionIcon = Trash2;
