import React, { useState } from "react";
import { Wrench, Search, PlugZap, MemoryStick, HardDrive } from "lucide-react";
import { productPath } from "../lib/catalog";
import "../styles/repair.css";

// Only resolve a unique profile. Families without a configuration need a label check.
const models = [];
function group(
  series,
  codes,
  charger,
  ram = "DDR4 SO-DIMM",
  ssd = "M.2 2280 NVMe SSD",
) {
  for (const code of codes.split("|"))
    models.push({ name: series + " " + code, charger, ram, ssd });
}
group(
  "HP EliteBook",
  "840 G5|840 G6|840 G7|840 G8|830 G7|830 G8|850 G7|850 G8",
  191,
);
group("HP EliteBook", "840 G9|840 G10", 128, "DDR5 SO-DIMM");
group("HP ProBook", "440 G7|440 G8|450 G7|450 G8", 191);
group("Dell Latitude", "5420|5430|5520|5530", 130);
group("Dell Latitude", "5320|7420|7430", 130, "Soldered memory — no RAM slots");
group(
  "Lenovo ThinkPad",
  "T480|T490|T14 Gen 1|T14 Gen 2",
  132,
  "DDR4 SO-DIMM; check available slots",
  "M.2 NVMe; check drive bracket and length",
);
group(
  "Lenovo ThinkPad",
  "X1 Carbon Gen 6|X1 Carbon Gen 7|X1 Carbon Gen 8",
  132,
  "Soldered memory — no RAM slots",
);
group(
  "Apple MacBook Air",
  "M1|M2|M3|A2337|A2681|A3113|A3114",
  96,
  "Unified memory — not upgradeable",
  "Onboard storage — use an external USB-C SSD",
);
for (const name of [
  "ASUS TUF F15",
  "HP Victus 15",
  "MSI Katana 15",
  "Acer Aspire 5",
  "Lenovo IdeaPad Slim 3",
  "Dell G15 5530",
])
  models.push({ name });
const fixed = "Soldered memory — no RAM slots";
group(
  "Microsoft Surface Pro",
  "7|7+|8|9",
  206,
  fixed,
  "Check model for removable M.2 2230 SSD",
);
group(
  "Microsoft Surface Pro",
  "5|6",
  54,
  fixed,
  "Onboard storage — use an external SSD",
);
group(
  "Microsoft Surface Pro",
  "3|4",
  52,
  fixed,
  "Confirm storage configuration with technician",
);
const clean = (s) =>
  s
    .replace(/\+/g, "plus")
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "");
const ask = (text) =>
  "https://wa.me/923459494129?text=" +
  encodeURIComponent("Please check " + text + " at IK Computers.");
export default function RepairFinder({ products }) {
  const [query, set] = useState("");
  const term = query
    .toLowerCase()
    .replace(/chargers?|adapters?|laptop charger|power supply/g, " ")
    .trim();
  const q = clean(term.replace(/\+/g, "plus"));
  const results =
    q.length < 2
      ? []
      : products.filter(
          (p) =>
            p.category === "Laptop chargers" &&
            term
              .replace(/surface\s*pro/i, "surface")
              .split(/\s+/)
              .every((word) =>
                clean(
                  [p.name, ...Object.values(p.details || {})].join(" "),
                ).includes(clean(word)),
              ),
        );
  const matches = q ? models.filter((m) => clean(m.name).includes(q)) : [];
  const model =
    matches.find(
      (m) =>
        clean(m.name) === q || clean(m.name).replace(/^microsoft/, "") === q,
    ) ||
    (matches.length === 1 && clean(matches[0].name).endsWith(q) && q.length >= 4
      ? matches[0]
      : null);
  const charger = products.find(
    (p) => p.id === model?.charger && p.category === "Laptop chargers",
  );
  const name = model?.name || query.trim();
  return (
    <section className="repairBox">
      <div className="repairHead">
        <div>
          <strong>
            <Wrench size={19} /> Repairs & upgrades
          </strong>
          Find a charger, RAM or SSD by laptop model
        </div>
        <label>
          <Search size={20} />
          <input
            type="search"
            aria-label="Laptop model for repairs and upgrades"
            placeholder="Enter laptop model, e.g. 840 G8 or 5420"
            value={query}
            maxLength={90}
            onChange={(e) => set(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Escape") set("");
              if (e.key === "Enter" && matches.length === 1)
                set(matches[0].name);
            }}
          />
        </label>
      </div>
      <div aria-live="polite">
        {!model && (
          <div className="repairChoices">
            {!q
              ? "Try a model:"
              : matches.length
                ? "Select your exact model:"
                : results.length
                  ? "Related chargers — verify fit before ordering."
                  : "No matching profile. Check the model code on the underside label."}
            {(q
              ? matches
              : [
                  models[3],
                  models.find((m) => m.name.endsWith("5420")),
                  models.find((m) => m.name.endsWith("T480")),
                ]
            )
              .slice(0, 16)
              .map((m) => (
                <button key={m.name} onClick={() => set(m.name)}>
                  {m.name}
                </button>
              ))}
            {q && (
              <a href={ask("charger, RAM and SSD options for " + name)}>
                Ask a technician ↗
              </a>
            )}
          </div>
        )}
        {!model && results.length > 0 && (
          <div className="repairChoices">
            <b>Catalogue matches · not confirmed fits</b>
            {results.map((p) => (
              <a key={p.id} href={productPath(p)}>
                {p.name} ·{" "}
                {p.price
                  ? `Rs. ${p.price.toLocaleString("en-PK")}`
                  : "Ask for price"}
                {p.stock === 0 ? " · Out of stock" : ""} ↗
              </a>
            ))}
          </div>
        )}
        {model && (
          <div className="repairResult">
            <b>{name}</b> ·{" "}
            {model.charger
              ? "Check your original adapter rating, ports and installed parts before ordering."
              : "Send the full model code and adapter label to confirm your configuration."}
            <div className="repairGrid">
              <div>
                <b>
                  <PlugZap size={18} />
                  Charger
                </b>
                {charger ? (
                  <a href={productPath(charger)}>{charger.name} ↗</a>
                ) : (
                  "Connector and power rating need confirmation"
                )}
                {charger && (
                  <small>
                    {charger.price
                      ? "Rs. " + charger.price.toLocaleString("en-PK")
                      : "Ask for price"}
                    {charger.stock === 0 ? " · Out of stock" : ""}
                  </small>
                )}
                <a href={ask("charger fit and availability for " + name)}>
                  Confirm charger ↗
                </a>
              </div>
              <div>
                <b>
                  <MemoryStick size={18} />
                  RAM upgrade
                </b>
                {model.ram || "Check memory type and slot availability"}
                {!model.ram?.match(/Soldered|Unified/) && (
                  <a
                    href={ask(
                      "RAM capacity, available slots and upgrade price for " +
                        name,
                    )}
                  >
                    Request RAM options ↗
                  </a>
                )}
              </div>
              <div>
                <b>
                  <HardDrive size={18} />
                  SSD upgrade
                </b>
                {model.ssd || "Check drive interface and size"}
                <a
                  href={ask(
                    "512 GB or 1 TB " +
                      (model.ssd || "SSD") +
                      " options for " +
                      name,
                  )}
                >
                  Ask about 512 GB or 1 TB ↗
                </a>
              </div>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
