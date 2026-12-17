export const productPath = (p) =>
  "/laptops/" +
  p.id +
  "-" +
  p.name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
export const currentRoute = () =>
  location.hash ||
  location.pathname
    .replace(/^\/laptops\/(\d+).*/, "#/laptop/p$1")
    .replace(/^\/$/, "");
export function metadata(p) {
  if (!p) return;
  const canonical = document.querySelector("link[rel=canonical]"),
    description = document.querySelector("meta[name=description]"),
    before = [document.title, canonical.href, description.content];
  document.title = p.name + " Price in Pakistan | IK Laptops";
  canonical.href = new URL(productPath(p), canonical.href).href;
  description.content = `${p.name} · ${p.spec} · From Rs. ${p.price.toLocaleString()} at IK Computers, Lahore.`;
  const script = document.createElement("script");
  script.type = "application/ld+json";
  script.textContent = JSON.stringify({
    "@context": "https://schema.org",
    "@type": "Product",
    name: p.name,
    image: new URL(p.photo, canonical.href).href,
    description: p.spec,
    offers: {
      "@type": "Offer",
      url: canonical.href,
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
    script.remove();
    [document.title, canonical.href, description.content] = before;
  };
}
