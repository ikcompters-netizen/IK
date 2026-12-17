import { categoryLabel } from "./catalog.mjs";
import { accessory } from "./catalog.mjs";
import { productPath } from "./product";
import React, { useState } from "react";
import { ArrowRight, ShoppingCart, MessageCircle } from "lucide-react";
import "./store.css";
export function variants(p) {
  if (accessory(p)) return [{ ...p, ram: 0 }];
  return [8, 16]
    .filter((n) => n === 8 || p.price16)
    .map((n) => ({
      ...p,
      ram: n,
      price: n === 8 ? p.price : p.price16,
      name: p.name + ` · ${n}GB / 256GB`,
    }));
}
const quote = (text) =>
  "https://wa.me/923459494129?text=" +
  encodeURIComponent("Hello IK Computers, please quote " + text);
export function Page({ p, add, money, shop, children, related }) {
  const [ram, R] = useState(accessory(p) ? 0 : 8),
    [image, I] = useState(p.photo),
    [memory, setMemory] = useState("16GB"),
    [storage, setStorage] = useState("512GB"),
    [copied, setCopied] = useState(""),
    [custom, C] = useState("");
  const item = variants(p).find((v) => v.ram === ram);
  return (
    <main>
      <section>
        <button onClick={() => shop()}>← Back to catalogue</button>
        <div className="details">
          <div className="gallery">
            <img
              className="zoomPhoto"
              src={image}
              alt={p.name}
              onClick={() =>
                window.open(image, "_blank", "noopener,noreferrer")
              }
            />
            <header>
              {[p.photo, p.rear].filter(Boolean).map((url) => (
                <button key={url} onClick={() => I(url)}>
                  <img src={url} />
                </button>
              ))}
            </header>
          </div>
          <div>
            <small>
              {p.condition}　/　{categoryLabel(p.category)}
            </small>
            <h1>{p.name}</h1>
            <p>{p.spec}</p>
            <h2>{item?.price ? money(item.price) : "Request a quote"}</h2>
            <p>
              {!p.price
                ? "Contact us to confirm availability"
                : p.stock === 0
                  ? "Sold out"
                  : p.stock > 0
                    ? `${p.stock} available`
                    : "Confirm stock with the shop"}
            </p>
            {Object.entries(p.details || {}).map(([k, v]) =>
              k === "Video URL" ? (
                /^https:\/\//.test(v) && (
                  <a key={k} href={v} target="_blank" rel="noreferrer">
                    Watch product video
                  </a>
                )
              ) : (
                <header className="specRow" key={k}>
                  {k}
                  <strong>{v}</strong>
                </header>
              ),
            )}
            <button onClick={() => window.print()}>
              Print / save specifications
            </button>
            {!accessory(p) && (
              <>
                <h3>Choose RAM & SSD</h3>
                {variants(p).map((v) => (
                  <button
                    key={v.ram}
                    className={"choice " + (ram === v.ram ? "selected" : "")}
                    onClick={() => R(v.ram)}
                  >
                    {v.ram}GB RAM / 256GB SSD <strong>{money(v.price)}</strong>
                  </button>
                ))}
                <button
                  className={"choice " + (!ram ? "selected" : "")}
                  onClick={() => R(0)}
                >
                  Custom configuration <strong>On request</strong>
                </button>
              </>
            )}
            {item ? (
              !p.price ? (
                <a
                  className="blue"
                  href={quote(p.name + " and confirm availability")}
                >
                  Ask for price on WhatsApp
                  <MessageCircle />
                </a>
              ) : p.stock === 0 ? (
                <a href={quote(p.name + " restock date")}>
                  Ask about restocking
                </a>
              ) : (
                <>
                  <button className="blue" onClick={() => add(item, true)}>
                    Buy now
                  </button>
                  <button className="blue" onClick={() => add(item)}>
                    Add to cart <ShoppingCart />
                  </button>
                </>
              )
            ) : (
              <>
                <div className="customOptions">
                  <label>
                    RAM
                    <select
                      value={memory}
                      onChange={(e) => setMemory(e.target.value)}
                    >
                      {["8GB", "16GB", "32GB", "64GB"].map((x) => (
                        <option value={x} key={x}>
                          {categoryLabel(x)}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label>
                    SSD
                    <select
                      value={storage}
                      onChange={(e) => setStorage(e.target.value)}
                    >
                      {["256GB", "512GB", "1TB", "2TB"].map((x) => (
                        <option value={x} key={x}>
                          {categoryLabel(x)}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>
                <textarea
                  placeholder="Additional requests (optional)"
                  value={custom}
                  onChange={(e) => C(e.target.value)}
                />
                <a
                  className="blue"
                  href={quote(
                    p.name +
                      ` with ${memory} RAM and ${storage} SSD, subject to compatibility. ` +
                      custom,
                  )}
                >
                  Request on WhatsApp <MessageCircle />
                </a>
              </>
            )}
            <div className="productLinks">
              <button
                onClick={async () => {
                  try {
                    await navigator.clipboard.writeText(location.href);
                    setCopied("Link copied");
                  } catch {
                    window.prompt("Copy product link", location.href);
                  }
                }}
              >
                {copied || "Copy product link"}
              </button>
              {!!item?.price && (
                <a
                  href={quote(
                    item.name +
                      " and confirm availability at " +
                      money(item.price),
                  )}
                >
                  Check stock on WhatsApp ↗
                </a>
              )}
            </div>
          </div>
        </div>
        {related.length > 0 && (
          <>
            <h2>Similar prices</h2>
            <div className="recent">
              <div>
                {related.map((r) => (
                  <a key={r.id} href={productPath(r)}>
                    <img src={r.photo} />
                    <div>
                      {r.name}
                      <strong>{money(r.price)}</strong>
                    </div>
                  </a>
                ))}
              </div>
            </div>
          </>
        )}
        {!accessory(p) && (
          <>
            <h2>RAM & SSD upgrades</h2>
            <p>
              Ask us to check compatibility before ordering. Some laptops have
              soldered components.
            </p>
            <div className="upgrades">
              {["Crucial 8GB DDR4 SO-DIMM", "Kingston NV2 250GB NVMe SSD"].map(
                (name, i) => (
                  <a
                    href={quote(
                      name + " and check compatibility with " + p.name,
                    )}
                    key={name}
                  >
                    <img src={`/catalog/${10 + i}-1.webp`} />
                    <div>
                      <h3>{name}</h3>Check price & compatibility →
                    </div>
                  </a>
                ),
              )}
            </div>
          </>
        )}
        <div className="feedback">{children}</div>
      </section>
    </main>
  );
}
