import { catalogURL, publishableKey, productPath } from "../src/lib/catalog.js";
export default async function sitemap(req, res) {
  const paths = [
    "/",
    "/return-policy.html",
    "/guides/",
    "/guides/choosing-a-laptop-for-university.html",
    "/guides/checking-a-used-laptop.html",
    "/guides/gaming-laptop-buying-guide.html",
  ];
  try {
    for (let offset = 0; ; offset += 500) {
      const response = await fetch(
        `${catalogURL}/rest/v1/ik_products?select=id,name,category&published=eq.true&order=id.asc&offset=${offset}&limit=500`,
        {
          headers: { apikey: publishableKey },
          signal: AbortSignal.timeout(7000),
        },
      );
      if (!response.ok) throw Error("Catalogue unavailable");
      const rows = await response.json();
      paths.push(...rows.map(productPath));
      if (rows.length < 500) break;
    }
    res.setHeader("Content-Type", "application/xml; charset=utf-8");
    res.setHeader(
      "Cache-Control",
      "public, max-age=60, s-maxage=600, stale-while-revalidate=3600",
    );
    res
      .status(200)
      .send(
        `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${paths.map((path) => `  <url><loc>https://www.iklaptops.com${path}</loc></url>`).join("\n")}\n</urlset>\n`,
      );
  } catch {
    res.status(503).send("Sitemap temporarily unavailable");
  }
}
