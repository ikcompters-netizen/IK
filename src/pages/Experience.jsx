import React, { useEffect, useState } from "react";
import Turnstile from "../components/Turnstile";
import { verifyTurnstile } from "../lib/turnstile";
import "../styles/experience.css";

export function Contact() {
  return (
    <div className="contact">
      <h3>IK Computers · Wholesale &amp; Retail</h3>Imran Khan{" "}
      <a href="tel:+923459494129">0345 9494 129</a>
      <p>9-A, 2nd Floor, Hafeez Center, Lahore</p>
      <p>G-11 Fareed Plaza, Shadman Market, Lahore</p>
      <a href="https://www.iklaptops.com">www.iklaptops.com</a> · Connecting you
      to possibilities
    </div>
  );
}

// Only the columns the storefront needs. Reviews are read through RLS, which
// also hides anything that has not been approved by staff.
const REVIEW_COLUMNS =
  "id,reviewer,rating,body,product,created,verified,photo_url";

export function Reviews({ db, product, productName }) {
  const [rows, setRows] = useState([]);
  const [message, setMessage] = useState("");
  const [token, setToken] = useState("");
  const [attempt, retry] = useState(0);
  const [busy, setBusy] = useState(false);
  const [keyword, setKeyword] = useState("");

  async function load() {
    if (!product) return;
    let query = db
      .from("ik_reviews")
      .select(REVIEW_COLUMNS)
      .eq("approved", true)
      .eq("product", product)
      .order("created", { ascending: false })
      .limit(20);
    const { data, error } = await query;
    if (error) setMessage("Reviews unavailable");
    else setRows(data || []);
  }

  useEffect(() => {
    load();
  }, [product]);

  async function submit(e) {
    e.preventDefault();
    if (busy) return;
    const form = e.target;
    const values = Object.fromEntries(new FormData(form));
    setBusy(true);
    try {
      const check = await verifyTurnstile(token);
      if (!check.ok) {
        setMessage(check.error);
        retry(attempt + 1);
        return;
      }
      // `approved` is never sent from the browser: the ik_review_guard trigger
      // forces it to false, so a review can not publish itself.
      const { error } = await db.from("ik_reviews").insert({
        product,
        reviewer: values.reviewer,
        rating: Number(values.rating),
        body: values.body,
        photo_url: values.photo_url ? values.photo_url : null,
      });
      setMessage(
        error
          ? error.message
          : "Thank you! Your review will appear once the shop approves it.",
      );
      if (!error) {
        form.reset();
        retry(attempt + 1);
      }
    } finally {
      setBusy(false);
    }
  }

  const needle = keyword.trim().toLowerCase();
  const shown = needle
    ? rows.filter((r) =>
        `${r.reviewer} ${r.body}`.toLowerCase().includes(needle),
      )
    : rows;
  const average = rows.length
    ? rows.reduce((sum, r) => sum + Number(r.rating || 0), 0) / rows.length
    : 0;

  return (
    <div>
      <h3>
        Reviews ({rows.length}){productName ? ` · ${productName}` : ""}
        {rows.length ? ` · ${average.toFixed(1)} average` : ""}
      </h3>
      {rows.length > 2 && (
        <input
          type="search"
          value={keyword}
          onChange={(e) => setKeyword(e.target.value)}
          placeholder="Filter reviews by keyword"
          aria-label="Filter reviews by keyword"
        />
      )}
      {rows.length > 2 && (
        <p role="status">
          {shown.length} of {rows.length} reviews
        </p>
      )}
      {shown.map((r) => (
        <article key={r.id}>
          {r.reviewer} · {"★".repeat(r.rating)}
          {r.verified && (
            <em className="verifiedBuyer"> ✓ Verified purchase</em>
          )}
          <p>{r.body}</p>
          {r.photo_url && (
            <a
              href={r.photo_url}
              target="_blank"
              rel="noopener noreferrer nofollow"
            >
              <img
                className="reviewPhoto"
                src={r.photo_url}
                alt={`Photo shared by ${r.reviewer}`}
                loading="lazy"
                width="120"
                height="90"
              />
            </a>
          )}
        </article>
      ))}
      {product && (
        <form onSubmit={submit}>
          <input
            required
            name="reviewer"
            maxLength="60"
            minLength="2"
            placeholder="Your name"
          />
          <select name="rating" aria-label="Rating">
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
          <input
            name="photo_url"
            type="url"
            inputMode="url"
            maxLength="300"
            pattern="https://.*"
            placeholder="Photo link (https://…, optional)"
            aria-label="Photo link, optional, must start with https"
          />
          <Turnstile onToken={setToken} resetKey={attempt} />
          <button disabled={busy}>Submit review</button>
        </form>
      )}
      {message}
    </div>
  );
}
