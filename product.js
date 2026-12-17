import { productPath } from "./catalog.mjs";
export { productPath };
export const currentRoute = () =>
  location.hash ||
  location.pathname
    .replace(/^\/(?:laptops|accessories)\/(\d+).*/, "#/laptop/p$1")
    .replace(/^\/$/, "");
export function metadata(p) {
  if (!p) return;
  const canonical = document.querySelector("link[rel=canonical]"),
    description = document.querySelector("meta[name=description]"),
    before = [document.title, canonical.href, description.content];
  document.title = p.name + " Price in Pakistan | IK Laptops";
  canonical.href = new URL(productPath(p), canonical.href).href;
  description.content = !p.price
    ? `${p.name} · ${p.spec} · Contact IK Computers for price and availability.`
    : `${p.name} · ${p.spec} · From Rs. ${p.price.toLocaleString()} at IK Computers, Lahore.`;
  const image = new URL(p.photo || "/share.jpg", canonical.href).href;
  const tags = {
    "og:title": document.title,
    "og:description": description.content,
    "og:url": canonical.href,
    "og:image": image,
    "og:image:alt": p.name,
    "twitter:title": document.title,
    "twitter:description": description.content,
    "twitter:image": image,
    "twitter:image:alt": p.name,
  };
  const reset = Object.entries(tags).map(([key, value]) => {
    const el = document.querySelector(
      `meta[property="${key}"],meta[name="${key}"]`,
    );
    const original = el.content;
    el.content = value;
    return () => (el.content = original);
  });
  const script = document.createElement("script");
  script.type = "application/ld+json";
  script.textContent = JSON.stringify({
    "@context": "https://schema.org",
    "@type": "Product",
    name: p.name,
    image,
    sku: `IK-${p.id}`,
    brand: { "@type": "Brand", name: p.name.split(" ")[0] },
    description: p.spec,
    offers: !p.price
      ? undefined
      : {
          "@type": "Offer",
          url: canonical.href,
          itemCondition: `https://schema.org/${p.condition === "Used" ? "Used" : "New"}Condition`,
          priceCurrency: "PKR",
          price: p.price,
          availability:
            p.stock == null
              ? undefined
              : "https://schema.org/" + (p.stock ? "InStock" : "OutOfStock"),
        },
  });
  document.head.append(script);
  return () => {
    reset.forEach((fn) => fn());
    script.remove();
    [document.title, canonical.href, description.content] = before;
  };
}
