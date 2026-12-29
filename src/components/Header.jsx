import React from "react";
import { Heart, Search, ShoppingCart } from "lucide-react";
import { productPath } from "../lib/catalog";

export default function Header({
  query,
  onQuery,
  suggestions,
  shop,
  wishCount,
  cartCount,
  onCart,
  onSubmit,
  money,
}) {
  return (
    <section className="header">
      <button className="logo" onClick={() => (location.href = "/")}>
        <img src="/ik.svg" alt="" /> IK Laptops
      </button>
      <form
        className="search"
        role="search"
        onSubmit={(e) => {
          e.preventDefault();
          onSubmit();
        }}
      >
        <input
          value={query}
          aria-label="Search the catalogue"
          onChange={(e) => onQuery(e.target.value)}
          placeholder="Search laptops, chargers, cables, mice and keyboards…"
        />
        {query && (
          <div className="suggest">
            {suggestions.slice(0, 5).map((p) => (
              <button
                type="button"
                key={p.id}
                onClick={() => {
                  onQuery("");
                  location.href = productPath(p);
                }}
              >
                <img src={p.photo} alt="" />
                {p.name} · {p.price ? money(p.price) : "Ask for price"}
              </button>
            ))}
          </div>
        )}
        <button aria-label="Search">
          <Search />
        </button>
      </form>
      <button
        aria-label="Wishlist"
        onClick={() => {
          shop("Wishlist");
          onQuery("");
        }}
      >
        <Heart />
        {wishCount || ""}
      </button>
      <button onClick={onCart}>
        <ShoppingCart />
        <b>{cartCount}</b>
        <strong>Cart</strong>
      </button>
    </section>
  );
}
