import { storageOf } from "./products";

export const brandOf = (p) => (p.name || "").split(" ")[0];

export const SCREEN_BUCKETS = ["13–14″", "15–16″", "17″+"];

export function processorFamily(p) {
  const raw = String(p.processor || p.spec || "").trim();
  const lower = raw.toLowerCase();
  if (/ryzen/.test(lower)) {
    const match = raw.match(/ryzen\s*([3579])/i);
    return match ? `AMD Ryzen ${match[1]}` : "AMD Ryzen";
  }
  if (/(core\s*i\d|\bi[3579]\b)/.test(lower)) {
    const match = lower.match(/i([3579])/);
    return match ? `Intel Core i${match[1]}` : "Intel Core";
  }
  if (/apple\s*m\d/.test(lower)) return "Apple M series";
  if (/celeron|pentium/.test(lower)) return "Intel Celeron / Pentium";
  if (/athlon/.test(lower)) return "AMD Athlon";
  return raw.split(/[·•]/)[0].trim() || "Unspecified";
}

export function graphicsLabel(p) {
  const stored = String(p.graphics || "").trim();
  if (stored)
    return stored.toUpperCase().startsWith("RTX")
      ? stored.toUpperCase()
      : stored;
  const match = String(p.spec || "").match(
    /(RTX|GTX|RX|Radeon|Arc|Iris Xe|UHD Graphics)\s*[0-9A-Za-z]*/i,
  );
  return match ? match[0].replace(/\s+/g, " ").trim() : "Integrated";
}

export function screenInches(p) {
  const stored = Number(p.screen_inches);
  if (stored) return stored;
  const match = String(p.spec || "").match(/(\d{1,2}(?:\.\d)?)\s*″/);
  return match ? Number(match[1]) : 0;
}

export function screenBucket(p) {
  const inches = screenInches(p);
  if (!inches) return "";
  if (inches <= 14.1) return SCREEN_BUCKETS[0];
  if (inches <= 16.1) return SCREEN_BUCKETS[1];
  return SCREEN_BUCKETS[2];
}

export function ramOptions(p) {
  return p.price16 ? [8, 16] : [8];
}

export function storageGb(p) {
  const stored = Number(p.storage_gb);
  if (stored) return stored;
  const label = storageOf(p) || String(p.model || "");
  const match = label.match(/(\d+(?:\.\d+)?)\s*(GB|TB)/i);
  if (!match) return 0;
  const size = Number(match[1]);
  return Math.round(size * (match[2].toUpperCase() === "TB" ? 1024 : 1));
}

const sorted = (values) =>
  [...new Set(values.filter(Boolean))].sort((a, b) =>
    String(a).localeCompare(String(b), undefined, { numeric: true }),
  );

/** Only offers filters that the catalogue can actually satisfy. */
export function facetsFor(products) {
  const laptops = products.filter((p) => ramOptions(p).length >= 1);
  return {
    brands: sorted(products.map(brandOf)),
    processors: sorted(laptops.map(processorFamily)),
    graphics: sorted(laptops.map(graphicsLabel)),
    screens: SCREEN_BUCKETS.filter((bucket) =>
      laptops.some((p) => screenBucket(p) === bucket),
    ),
    ram: sorted(laptops.flatMap(ramOptions)).map(String),
    storage: sorted(
      products.map((p) => Number(p.storage_gb)).filter(Boolean),
    ).map(String),
    categories: sorted(products.map((p) => p.category)),
    conditions: sorted(products.map((p) => p.condition)),
  };
}

export function matchesFacets(p, limits = {}) {
  if (limits.brands?.length && !limits.brands.includes(brandOf(p)))
    return false;
  if (limits.processor && processorFamily(p) !== limits.processor) return false;
  if (limits.graphics && graphicsLabel(p) !== limits.graphics) return false;
  if (limits.screen && screenBucket(p) !== limits.screen) return false;
  if (limits.ram && !ramOptions(p).includes(Number(limits.ram))) return false;
  if (limits.storage && Number(p.storage_gb) !== Number(limits.storage))
    return false;
  return true;
}

export const activeFacetCount = (limits = {}) =>
  (limits.brands?.length ? 1 : 0) +
  ["processor", "graphics", "screen", "ram", "storage", "Condition"].filter(
    (key) => limits[key],
  ).length;

/** Rows for the side-by-side comparison table. */
export function comparisonRows(products) {
  const row = (label, value) => ({
    label,
    values: products.map((p) => value(p) || "—"),
  });
  return [
    row("Price", (p) =>
      p.price ? `Rs. ${p.price.toLocaleString("en-US")}` : "",
    ),
    row("Category", (p) => p.category),
    row("Condition", (p) => p.condition),
    row("Processor", (p) => p.processor || processorFamily(p)),
    row("Memory", (p) =>
      ramOptions(p)
        .map((n) => `${n}GB`)
        .join(" / "),
    ),
    row("Storage", (p) => {
      const gb = Number(p.storage_gb);
      if (!gb) return "";
      return gb >= 1024 ? `${gb / 1024}TB SSD` : `${gb}GB SSD`;
    }),
    row("Graphics", (p) => graphicsLabel(p)),
    row("Screen", (p) => (screenInches(p) ? `${screenInches(p)}″` : "")),
    row("Stock", (p) =>
      p.stock === 0
        ? "Sold out"
        : typeof p.stock === "number"
          ? `${p.stock} available`
          : "Check with shop",
    ),
  ];
}
