import React from "react";
import { Heart } from "lucide-react";
import { accessory, categoryLabel, productPath } from "../lib/catalog";
import { memoryLabel } from "../lib/products";

const stockLine = (p) =>
  !p.price
    ? "Availability on request"
    : p.stock === 0
      ? "Sold out"
      : p.stock > 0
        ? `${p.stock} in stock`
        : "Check stock";

export default function ProductCard({ p, liked, onLike, money }) {
  return (
    <article>
      <button
        type="button"
        className="heart"
        aria-pressed={liked}
        aria-label={liked ? "Remove from wishlist" : "Save to wishlist"}
        onClick={() => onLike(p)}
      >
        <Heart fill={liked ? "red" : "none"} />
      </button>
      <em className={p.condition}>{p.condition}</em>
      <a
        className="product"
        href={productPath(p)}
        style={{ textDecoration: "none" }}
      >
        <img alt={p.name} src={p.photo} loading="lazy" />
        {p.rear && p.rear !== p.photo && (
          <img className="rear" alt="" src={p.rear} loading="lazy" />
        )}
        <h3>{p.name}</h3>
        {stockLine(p)}
        <br />
        {p.spec}
        <br />
        {accessory(p) ? categoryLabel(p.category) : memoryLabel(p)}
      </a>
      <header>
        <strong>{p.price ? money(p.price) : "Ask for price"}</strong>
        <button type="button" onClick={() => (location.href = productPath(p))}>
          {accessory(p) ? "View details" : "Configure"} →
        </button>
      </header>
    </article>
  );
}
