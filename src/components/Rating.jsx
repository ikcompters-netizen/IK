import React from "react";
import { Star } from "lucide-react";

/** Star rating with a screen-reader label; renders nothing without reviews. */
export default function Rating({ rating = 0, reviews = 0, className = "" }) {
  if (!reviews) return null;
  const rounded = Math.round(Number(rating) || 0);
  return (
    <span
      className={"rating " + className}
      aria-label={`Rated ${Number(rating).toFixed(1)} out of 5 from ${reviews} verified review${reviews === 1 ? "" : "s"}`}
    >
      <span aria-hidden="true">
        {[1, 2, 3, 4, 5].map((n) => (
          <Star
            key={n}
            size={13}
            fill={n <= rounded ? "currentColor" : "none"}
          />
        ))}
      </span>
      <small aria-hidden="true">
        {Number(rating).toFixed(1)} ({reviews})
      </small>
    </span>
  );
}
