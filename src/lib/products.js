import { accessory } from "./catalog";

/** Cart key: product id plus memory option, e.g. "p12-16". */
export const productKey = (p) => "p" + p.id + (p.ram ? "-" + p.ram : "");

/**
 * The catalogue has no storage column, so the UI must not claim one. If a
 * product ever records storage in details, read it; otherwise stay silent.
 */
const STORAGE_LABELS = ["Storage", "SSD", "Hard drive", "Drive"];

export function storageOf(p) {
  const details = p.details || {};
  for (const key of STORAGE_LABELS) {
    const value = details[key];
    if (typeof value === "string" && /^\d+\s?(GB|TB)/i.test(value.trim()))
      return value.trim().toUpperCase().replace(/\s+/g, "");
  }
  return "";
}

/** Memory options for a laptop, or a single entry for accessories. */
export function variants(p) {
  if (accessory(p)) return [{ ...p, ram: 0 }];
  const storage = storageOf(p);
  return [8, 16]
    .filter((n) => n === 8 || p.price16)
    .map((n) => ({
      ...p,
      ram: n,
      price: n === 8 ? p.price : p.price16,
      name: p.name + ` · ${n}GB RAM` + (storage ? " / " + storage : ""),
    }));
}

/** Line label for a product card, without inventing a storage size. */
export function memoryLabel(p) {
  if (accessory(p)) return "";
  return ["8GB RAM", storageOf(p) ? storageOf(p) + " SSD" : ""]
    .filter(Boolean)
    .join(" • ");
}

// A handful of rows point at placeholder images; map them to the local gear
// photos that ship with the site.
export function normalizePhoto(p) {
  const gearPhoto =
    /^\/(gear\/|cable\.(jpg|webp)$|keyboard\.(jpg|webp)$|mouse\.(jpg|webp)$)/.test(
      p.photo || "",
    );
  const isGear =
    (p.category === "Video cables" &&
      ((p.id >= 155 && p.id <= 170 && p.id !== 159) ||
        [194, 195, 196].includes(p.id))) ||
    (p.category === "Keyboards" &&
      ((p.id >= 181 && p.id <= 190) || [199, 200].includes(p.id))) ||
    (p.category === "Mice" &&
      ((p.id >= 171 && p.id <= 180) || [197, 198].includes(p.id)));
  return isGear && gearPhoto ? { ...p, photo: `/gear/${p.id}.webp` } : p;
}
