import React from "react";
import { ArrowRight, ArrowUpRight, Boxes } from "lucide-react";
import { accessories, accessory, categoryLabel } from "../lib/catalog";
import ChargerFinder from "./Chargers";

/*
 * The accessories shop-in-shop.
 *
 * Accessories used to appear as four plain white tiles at the top of the home
 * page — visually identical to the laptop collections below them, and mixed
 * into every laptop search. They now have their own dark band: a heading, a
 * live item count per category, and one grid that also carries an "All
 * accessories" entry so the hub page is reachable from anywhere.
 */

const blurbs = [
  "Match wattage, barrel size and pin count — bring the laptop model.",
  "Pick the ports at both ends: HDMI, DisplayPort, VGA or USB-C.",
  "Wired, wireless, gaming or silent: choose the connection first.",
  "Laptop replacement keys, mechanical, combo sets and keypads.",
];

const TYPES = [
  [],
  [
    "HDMI",
    "DisplayPort",
    "VGA",
    "DVI",
    "Mini DisplayPort",
    "Mini HDMI",
    "Micro HDMI",
    "USB-C to HDMI",
    "USB-C to DisplayPort",
    "USB-C to VGA",
    "HDMI to VGA",
    "DisplayPort to HDMI",
    "HDMI to DVI",
  ],
  [
    "Wired USB",
    "Wireless USB",
    "Bluetooth",
    "Gaming mouse",
    "Ergonomic",
    "Silent click",
    "Rechargeable",
    "Wireless trackball",
    "Retractable USB mini mouse",
  ],
  [
    "Wired USB",
    "Wireless",
    "Bluetooth",
    "Mechanical",
    "Gaming keyboard",
    "Backlit",
    "Laptop replacement",
    "Keyboard & mouse combo",
    "USB numeric keypad",
    "Foldable Bluetooth keyboard",
  ],
];

const PHOTOS = [
  "/charger.webp",
  "/cable.webp",
  "/mouse.webp",
  "/keyboard.webp",
];

export default function Accessories({
  shop,
  filter = "",
  limits,
  update,
  products = [],
}) {
  const idx = accessories.indexOf(filter);
  const hub = filter === "Accessories";
  const items = products.filter(accessory);
  const count = (name) => items.filter((p) => p.category === name).length;
  const label = (n) => `${n} ${n === 1 ? "item" : "items"}`;

  const heading =
    idx >= 0 ? categoryLabel(filter) : "Chargers, cables, mice & keyboards";
  const blurb =
    idx >= 0
      ? blurbs[idx]
      : "Every accessory lists the connector, wattage or layout it fits, so you can match it to your machine before you order.";

  return (
    <section className="gearBand" aria-labelledby="gearHeading">
      <header>
        <div>
          <small>Accessories &amp; parts</small>
          <h2 id="gearHeading">{heading}</h2>
          <p>{blurb}</p>
        </div>
        <button className="gearAll" onClick={() => shop("Accessories")}>
          Browse all accessories <ArrowRight />
        </button>
      </header>

      <div className="gearTiles">
        <button
          aria-pressed={hub}
          onClick={() => shop("Accessories")}
          className="gearAllTile"
        >
          <Boxes />
          <div>
            All accessories
            <small>
              {items.length ? label(items.length) : "Ask on WhatsApp"}
            </small>
          </div>
        </button>
        {accessories.map((name, i) => (
          <button
            key={name}
            aria-pressed={filter === name}
            onClick={() => shop(name)}
          >
            <img src={PHOTOS[i]} alt="" />
            <div>
              {categoryLabel(name)}
              <small>
                {count(name) ? label(count(name)) : "Ask on WhatsApp"}
              </small>
            </div>
            <ArrowUpRight />
          </button>
        ))}
      </div>

      {(hub || filter === "Laptop chargers") && (
        <ChargerFinder limits={limits} update={update} />
      )}

      {idx > 0 && (
        <div className="gearTypes">
          <h3>Ask about {categoryLabel(filter).toLowerCase()}</h3>
          <p>
            Choose a type to check price and availability on WhatsApp.{" "}
            {idx === 1
              ? "Mention both ports, cable length and required resolution."
              : "Include your device model and preferred connection."}
          </p>
          {TYPES[idx].map((t) => (
            <a
              key={t}
              href={
                "https://wa.me/923459494129?text=" +
                encodeURIComponent(
                  `Hello IK Computers, please confirm price and availability for ${categoryLabel(filter)}: ${t}.`,
                )
              }
            >
              {t} ↗
            </a>
          ))}
        </div>
      )}
    </section>
  );
}
