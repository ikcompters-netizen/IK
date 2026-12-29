import React from "react";

export default function Reviews({ reviews, products, match, save, busy, db }) {
  return (
    <div className="box">
      <h2>Reviews ({reviews.length})</h2>
      <p>
        New reviews always arrive hidden. Publishing here is the only way an
        approval flag can change.
      </p>
      {reviews.filter(match).map((r) => (
        <div key={r.id} className="line">
          <div>
            {r.reviewer} · {"★".repeat(r.rating)}
            <small>
              {products.find((p) => "p" + p.id === r.product)?.name ||
                r.product}{" "}
              · {r.approved ? "Published" : "Pending"}
            </small>
            <p>{r.body}</p>
          </div>
          <button
            disabled={busy}
            onClick={() =>
              save(
                db
                  .from("ik_reviews")
                  .update({ approved: !r.approved })
                  .eq("id", r.id),
                "Review updated",
              )
            }
          >
            {r.approved ? "Unpublish" : "Approve"}
          </button>
          <button
            className="danger"
            disabled={busy}
            onClick={() =>
              confirm("Delete this review?") &&
              save(
                db.from("ik_reviews").delete().eq("id", r.id),
                "Review deleted",
              )
            }
          >
            Delete
          </button>
        </div>
      ))}
    </div>
  );
}
