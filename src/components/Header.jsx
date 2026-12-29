import React, { useState } from "react";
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
  const [active, setActive] = useState(-1);
  const open = query.trim().length > 0;
  const optionId = (i) => `search-option-${i}`;

  function go(product) {
    onQuery("");
    location.href = productPath(product);
  }

  function onKeyDown(e) {
    if (!open) return;
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActive((i) => Math.min(i + 1, suggestions.length - 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive((i) => Math.max(i - 1, -1));
    } else if (e.key === "Enter" && active >= 0) {
      const product = suggestions[active];
      if (!product) return;
      e.preventDefault();
      go(product);
    } else if (e.key === "Escape") {
      setActive(-1);
      onQuery("");
    }
  }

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
          setActive(-1);
          onSubmit();
        }}
      >
        <input
          value={query}
          role="combobox"
          aria-label="Search laptops, chargers, cables, mice and keyboards"
          aria-autocomplete="list"
          aria-expanded={open}
          aria-controls="search-suggestions"
          aria-activedescendant={active >= 0 ? optionId(active) : undefined}
          autoComplete="off"
          onChange={(e) => {
            onQuery(e.target.value);
            setActive(-1);
          }}
          onKeyDown={onKeyDown}
          placeholder="Search laptops, chargers, cables, mice and keyboards…"
        />
        {open && (
          <div className="suggest" id="search-suggestions" role="listbox">
            {suggestions.map((p, i) => (
              <button
                type="button"
                key={p.id}
                id={optionId(i)}
                role="option"
                aria-selected={i === active}
                className={i === active ? "active" : ""}
                onMouseEnter={() => setActive(i)}
                onClick={() => go(p)}
              >
                <img src={p.photo} alt="" />
                {p.name} · {p.price ? money(p.price) : "Ask for price"}
              </button>
            ))}
            {!suggestions.length && (
              <p className="suggestEmpty">
                No matches. Try a model name, or{" "}
                <a href="https://wa.me/923459494129">ask us on WhatsApp</a>.
              </p>
            )}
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
      <button
        onClick={onCart}
        aria-label={`Cart, ${cartCount} item${cartCount === 1 ? "" : "s"}`}
      >
        <ShoppingCart />
        <b>{cartCount}</b>
        <strong>Cart</strong>
      </button>
    </section>
  );
}
