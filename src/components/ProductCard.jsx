import React from "react";
import { Columns3, Heart } from "lucide-react";
import { accessory, categoryLabel, productPath } from "../lib/catalog";
import { memoryLabel } from "../lib/products";
import Rating from "./Rating";

const stockLine = (p) =>
  !p.price
    ? "Availability on request"
    : p.stock === 0
      ? "Sold out"
      : p.stock > 0
        ? `${p.stock} in stock`
        : "Check stock";

export default function ProductCard({
  p,
  liked,
  onLike,
  money,
  stats,
  comparing,
  onCompare,
}) {
  const lowStock = typeof p.stock === "number" && p.stock > 0 && p.stock <= 3;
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
      {lowStock && (
        <em className="lowStock" aria-label={`Only ${p.stock} left in stock`}>
          Only {p.stock} left
        </em>
      )}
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
        <Rating rating={stats?.rating} reviews={stats?.reviews} />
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
      {!accessory(p) && (
        <button
          type="button"
          className="compareToggle"
          aria-pressed={comparing}
          onClick={() => onCompare(p)}
        >
          <Columns3 size={14} />
          {comparing ? "In comparison" : "Compare"}
        </button>
      )}
    </article>
  );
}
