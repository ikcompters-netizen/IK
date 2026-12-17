import React, { useState, useEffect } from "react";
import { ArrowRight, ShoppingCart, MessageCircle } from "lucide-react";
import "./store.css";
export const demo = [
  "HP EliteBook 840 G8",
  "Dell G15 5530",
  "Apple MacBook Air M3",
  "Lenovo ThinkPad T14",
  "ASUS TUF F15",
  "Acer Aspire 5",
  "MSI Katana 15",
  "Dell Latitude 5420",
  "HP Victus 15",
  "Lenovo IdeaPad Slim 3",
].map((name, id) => {
  const price = [
    94500, 259000, 315000, 110000, 242000, 149000, 320000, 81000, 225000,
    118000,
  ][id];
  return {
    id,
    name,
    price,
    price16: price + (id === 2 ? 55000 : 8000),
    condition: [0, 3, 7].includes(id) ? "Used" : "New",
    category: ["Business", "Gaming", "Student"][
      [0, 1, 2, 0, 1, 2, 1, 0, 1, 2][id]
    ],
    spec: [
      "Core i5 11th Gen • 14″ FHD",
      "Intel Core i7 • RTX 4050",
      "Apple M3 • 13.6″ Liquid Retina",
      "Ryzen 5 Pro • 14″ FHD",
      "Intel Core i7 • RTX 3050",
      "Core i5 13th Gen • 15.6″ FHD",
      "Intel Core i7 • RTX 4060",
      "Core i5 11th Gen • 14″ FHD",
      "Ryzen 5 • RTX 4050",
      "Ryzen 3 • 15.6″ FHD",
    ][id],
    photo: `/catalog/${id}-1.webp`,
    rear: `/catalog/${id}-2.webp`,
  };
});
export function Banner({ shop }) {
  return (
    <section className="promo">
      <div>
        <small>IK LAPTOPS　 /　 APPLE SERIES</small>
        <h1>MacBook Air</h1>
        <p>Lightweight design. M3 power.</p>
        <button className="blue" onClick={() => shop("Apple")}>
          Shop Apple <ArrowRight />
        </button>
      </div>
      {[
        ["Gaming", "Power up your play", 6],
        ["Business", "Ready for work", 7],
      ].map(([cat, line, i]) => (
        <button key={cat} onClick={() => shop(cat)}>
          <span>
            {line}
            <strong>{cat} Laptops</strong>
            <ArrowRight />
          </span>
          <img src={demo[i].photo} />
        </button>
      ))}
    </section>
  );
}
export function variants(p) {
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
export function Page({ p, add, money, shop, children, live }) {
  const [ram, R] = useState(8),
    [image, I] = useState(p.photo),
    [memory, setMemory] = useState("16GB"),
    [storage, setStorage] = useState("512GB"),
    [copied, setCopied] = useState(""),
    [custom, C] = useState("");
  const item = variants(p).find((v) => v.ram === ram);
  useEffect(() => {
    if (p.model_url) import("@google/model-viewer");
  }, [p.model_url]);
  return (
    <main>
      <section>
        <button onClick={() => shop()}>← Back to catalogue</button>
        <div className="details">
          <div className="gallery">
            {image === "3d" ? (
              !p.model_url ? (
                children[0]
              ) : (
                <model-viewer
                  src={p.model_url}
                  camera-controls=""
                  auto-rotate=""
                  alt={p.name}
                />
              )
            ) : (
              <img src={image} alt={p.name} />
            )}
            <header>
              {[p.photo, p.rear].filter(Boolean).map((url) => (
                <button key={url} onClick={() => I(url)}>
                  <img src={url} />
                </button>
              ))}
              <button onClick={() => I("3d")}>3D view</button>
            </header>
          </div>
          <div>
            <small>
              {p.condition}　/　{p.category}
            </small>
            <h1>{p.name}</h1>
            <p>{p.spec}</p>
            <h2>{item ? money(item.price) : "Request a quote"}</h2>
            {!live && (
              <p>Sample prices · Confirm availability with IK Computers</p>
            )}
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
            {item ? (
              <button className="blue" onClick={() => add(item)}>
                Add to cart <ShoppingCart />
              </button>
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
                        <option key={x}>{x}</option>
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
                        <option key={x}>{x}</option>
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
              {item && (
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
        <h2>RAM & SSD upgrades</h2>
        <p>
          Ask us to check compatibility before ordering. Some laptops have
          soldered components.
        </p>
        <div className="upgrades">
          {["Crucial 8GB DDR4 SO-DIMM", "Kingston NV2 250GB NVMe SSD"].map(
            (name, i) => (
              <a
                href={quote(name + " and check compatibility with " + p.name)}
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
        <div className="feedback">{children[1]}</div>
      </section>
    </main>
  );
}
