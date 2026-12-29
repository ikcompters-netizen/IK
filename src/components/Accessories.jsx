import { categoryLabel } from "../lib/catalog";
import ChargerFinder from "./Chargers";
import React from "react";
import { accessories } from "../lib/catalog";
import { ArrowUpRight } from "lucide-react";
const types = [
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
export default function Accessories({ shop, filter, limits, update }) {
  const idx = accessories.indexOf(filter);
  return (
    <div className="gear">
      <header>
        <h2>Shop accessories</h2>
        <button onClick={() => shop("Accessories")}>View all →</button>
      </header>
      <div>
        {accessories.map((name, i) => (
          <button
            key={name}
            aria-pressed={idx === i}
            onClick={() => shop(name)}
          >
            <img
              src={"/" + ["charger", "cable", "mouse", "keyboard"][i] + ".webp"}
            />
            <div>
              {categoryLabel(name)}
              <small>
                {
                  [
                    "USB-C, barrel & MagSafe",
                    "HDMI, DP, VGA & adapters",
                    "Wired, wireless & gaming",
                    "Mechanical, wireless & more",
                  ][i]
                }
              </small>
            </div>
            <ArrowUpRight />
          </button>
        ))}
      </div>
      {idx === 0 && <ChargerFinder limits={limits} update={update} />}
      {idx > 0 && (
        <article>
          <h3>Ask about {categoryLabel(filter).toLowerCase()}</h3>
          <p>
            Choose a type to check price and availability on WhatsApp.{" "}
            {idx === 0
              ? "Include your laptop model, voltage, wattage and connector photo."
              : idx === 1
                ? "Mention both ports, cable length and required resolution."
                : "Include your device model and preferred connection."}
          </p>
          {types[idx].map((t) => (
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
        </article>
      )}
    </div>
  );
}
