import React, { useEffect, useState } from "react";
import "./experience.css";
export function Contact() {
  return (
    <div className="contact">
      <h3>IK Computers · Wholesale & Retail</h3>Imran Khan{" "}
      <a href="tel:+923459494129">0345 9494 129</a>
      <p>9-A, 2nd Floor, Hafeez Center, Lahore</p>
      <p>G-11 Fareed Plaza, Shadman Market, Lahore</p>
      <a href="https://www.iklaptops.com">www.iklaptops.com</a> · Connecting you
      to possibilities
    </div>
  );
}
export function Reviews({ db, product }) {
  const [rows, R] = useState([]),
    [message, M] = useState("");
  async function load() {
    let q = db.from("ik_reviews").select();
    if (product) q = q.eq("product", product).eq("approved", true);
    let { data, error } = await q;
    if (error) M("Reviews unavailable");
    else R(data);
  }
  useEffect(() => {
    load();
  }, [product]);
  async function submit(e) {
    e.preventDefault();
    let f = e.target;
    M("Submitting…");
    let { error } = await db
      .from("ik_reviews")
      .insert({ ...Object.fromEntries(new FormData(f)), product });
    M(error ? "Could not submit review" : "Thank you! Awaiting approval.");
    if (!error) f.reset();
  }
  return (
    <div>
      <h3>Reviews ({rows.length})</h3>
      {rows.map((r) => (
        <article key={r.id}>
          {r.reviewer} · {"★".repeat(r.rating)}
          <p>{r.body}</p>
          {!product && (
            <>
              {r.product}
              {!r.approved && (
                <button
                  onClick={async () => {
                    await db
                      .from("ik_reviews")
                      .update({ approved: true })
                      .eq("id", r.id);
                    load();
                  }}
                >
                  Approve
                </button>
              )}
              <button
                onClick={async () => {
                  await db.from("ik_reviews").delete().eq("id", r.id);
                  load();
                }}
              >
                Remove
              </button>
            </>
          )}
        </article>
      ))}
      {product && (
        <form onSubmit={submit}>
          <input
            required
            name="reviewer"
            maxLength="60"
            placeholder="Your name"
          />
          <select name="rating">
            {[5, 4, 3, 2, 1].map((n) => (
              <option key={n} value={n}>
                {"★".repeat(n)}
              </option>
            ))}
          </select>
          <input
            name="body"
            required
            maxLength="600"
            placeholder="Share your experience"
          />
          <button>Submit review</button>
        </form>
      )}
      {message}
    </div>
  );
}
