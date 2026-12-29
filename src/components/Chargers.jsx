import React from "react";
const brands = [
  "HP",
  "Dell",
  "Lenovo",
  "Apple",
  "ASUS",
  "Acer",
  "MSI",
  "Microsoft Surface",
  "Samsung",
  "Toshiba",
  "Dynabook",
  "Sony VAIO",
  "Fujitsu",
  "LG",
  "Huawei",
  "Honor",
  "Xiaomi",
  "Razer",
  "Alienware",
  "Gigabyte",
  "Framework",
  "Panasonic",
  "Chromebook",
  "Universal",
];
const plugs = [
  "USB-C PD",
  "USB-C PD 3.1 EPR",
  "HP blue pin",
  "HP large pin",
  "Dell small pin",
  "Dell large pin",
  "Lenovo slim tip",
  "Lenovo round tip",
  "Lenovo Yoga",
  "MagSafe 1",
  "MagSafe 2",
  "MagSafe 3",
  "Surface Connect",
  "Barrel 3.0 × 1.1 mm",
  "Barrel 3.5 × 1.35 mm",
  "Barrel 4.0 × 1.35 mm",
  "Barrel 4.0 × 1.7 mm",
  "Barrel 4.5 × 3.0 mm",
  "Barrel 5.5 × 1.7 mm",
  "Barrel 5.5 × 2.1 mm",
  "Barrel 5.5 × 2.5 mm",
  "Barrel 6.0 × 3.7 mm",
  "Barrel 6.5 × 4.4 mm",
  "Barrel 7.4 × 5.0 mm",
  "Multi-tip",
  "Proprietary gaming connector",
];
const watts = [
  24, 29, 30, 33, 35, 36, 39, 40, 44, 45, 48, 60, 61, 65, 67, 70, 75, 85, 87,
  90, 96, 100, 102, 120, 127, 130, 135, 140, 150, 170, 180, 200, 230, 240, 280,
  300, 330, 400,
].map((n) => n + "W");
const kinds = [
  "Original OEM",
  "Adapter & cable",
  "Compatible replacement",
  "Gaming",
  "Workstation",
  "Universal adjustable",
  "Docking station adapter",
];
export const chargerFields = {
  "Laptop brand": brands,
  "Charger type": kinds,
  Connector: plugs,
  Wattage: watts,
  "Output voltage": [],
  "Output current": [],
  "Compatible models": [],
  "Part number": [],
};
export function ChargerInputs({ details }) {
  return Object.entries(chargerFields).map(([name, options]) => (
    <label key={name}>
      {name}
      <input
        required={["Laptop brand", "Wattage", "Connector"].includes(name)}
        name={name}
        list={"options-" + name.replaceAll(" ", "-")}
        defaultValue={details?.[name]}
      />
      <datalist id={"options-" + name.replaceAll(" ", "-")}>
        {options.map((x) => (
          <option key={x} value={x} />
        ))}
      </datalist>
    </label>
  ));
}
export function chargerMatch(p, limits) {
  const text = [p.name, p.spec, ...Object.values(p.details || {})]
    .join(" ")
    .toLowerCase();
  return Object.entries(limits.charger || {}).every(([k, v]) => {
    if (!v) return true;
    const field = p.details?.[k];
    if (field) return field.toLowerCase().trim() === v.toLowerCase();
    return k === "Wattage"
      ? new RegExp("(^|[^0-9])" + v.slice(0, -1) + "\\s*w(?![a-z])", "i").test(
          text,
        )
      : text.includes(v.toLowerCase());
  });
}
export default function ChargerFinder({ limits, update }) {
  const selected = limits.charger || {};
  const request = Object.entries(selected)
    .filter(([, v]) => v)
    .map(([k, v]) => k + ": " + v)
    .join(", ");
  return (
    <article className="chargerFinder">
      <h3>Find a laptop charger</h3>
      <p>
        Filter listed chargers or ask us to source a specific adapter. Options
        are not a guarantee of stock or compatibility.
      </p>
      <div>
        {Object.entries(chargerFields)
          .slice(0, 4)
          .map(([name, options]) => (
            <label key={name}>
              {name}
              <select
                value={selected[name] || ""}
                onChange={(e) =>
                  update({
                    ...limits,
                    charger: { ...selected, [name]: e.target.value },
                  })
                }
              >
                <option value="">Any</option>
                {options.map((x) => (
                  <option key={x}>{x}</option>
                ))}
              </select>
            </label>
          ))}
      </div>
      <p>
        Check the laptop model, voltage, connector and power rating before
        ordering. Send a photo of the original adapter label if unsure.
      </p>
      <a
        href={
          "https://wa.me/923459494129?text=" +
          encodeURIComponent(
            "Hello IK Computers, please check laptop charger compatibility, availability and price. " +
              request +
              " My laptop model is: ",
          )
        }
      >
        Ask about this charger on WhatsApp ↗
      </a>
      <button onClick={() => update({ ...limits, charger: {} })}>
        Reset charger filters
      </button>
    </article>
  );
}
