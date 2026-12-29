import React from "react";
import { productPath } from "../lib/catalog";

export default function RecentViews({ items, clear, money }) {
  if (!items.length) return null;
  return (
    <div className="recent">
      <header>
        <h2>Recently viewed</h2>
        <button type="button" onClick={clear}>
          Clear history
        </button>
      </header>
      <div>
        {items.map((p) => (
          <a key={p.id} href={productPath(p)}>
            <img src={p.photo} alt="" loading="lazy" />
            <div>
              {p.name}
              <strong>{p.price ? money(p.price) : "Ask for price"}</strong>
            </div>
          </a>
        ))}
      </div>
    </div>
  );
}
