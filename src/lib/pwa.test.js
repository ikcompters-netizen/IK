import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const read = (path) =>
  readFileSync(
    fileURLToPath(new URL("../../" + path, import.meta.url)),
    "utf8",
  );

describe("web app manifest", () => {
  const manifest = JSON.parse(read("public/manifest.webmanifest"));

  it("is installable: name, start_url, display and icons", () => {
    expect(manifest.name).toContain("IK Laptops");
    expect(manifest.start_url).toBe("/");
    expect(manifest.display).toBe("standalone");
    expect(manifest.icons.some((icon) => icon.sizes === "192x192")).toBe(true);
    expect(manifest.icons.some((icon) => icon.sizes === "512x512")).toBe(true);
  });

  it("registers with updateViaCache disabled", () => {
    const main = read("src/main.jsx");
    expect(main).toContain('updateViaCache: "none"');
    expect(main).toContain("registration.update()");
  });

  it("self-heals a shell whose stylesheet did not apply", () => {
    const html = read("index.html");
    expect(html).toContain('getPropertyValue("--ik-css")');
    expect(html).toContain("reg.unregister()");
    expect(html).toContain("caches.delete(key)");
    // The guard may only reload once per session.
    expect(html).toContain('sessionStorage.getItem("ik-recovered")');
  });

  it("carries its own stylesheet instead of depending on a separate file", () => {
    expect(read("src/styles/style.css")).toContain("--ik-css: 1");

    const script = read("scripts/inline-css.mjs");
    expect(script).toContain('rel="stylesheet"');
    expect(script).toContain("<style>");
    expect(script).toContain("refused to inline");

    // The Vite plugin is the guarantee: a custom build command cannot skip it.
    expect(read("vite.config.js")).toContain("inlineEntryCssPlugin()");
  });

  it("tells browsers to revalidate the HTML document", () => {
    const vercel = JSON.parse(read("vercel.json"));
    const html = vercel.headers.find((rule) => rule.source === "/index.html");
    expect(html.headers[0].value).toContain("must-revalidate");
  });

  it("links from the HTML shell together with the apple touch icon", () => {
    const html = read("index.html");
    expect(html).toContain('rel="manifest" href="/manifest.webmanifest"');
    expect(html).toContain('rel="apple-touch-icon"');
  });
});

describe("service worker", () => {
  const sw = read("public/sw.js");

  it("never caches the catalogue API or auth traffic", () => {
    expect(sw).toContain("url.origin !== self.location.origin");
    expect(sw).toContain('request.mode === "navigate"');
    // Only same-origin static assets are cached.
    expect(sw).toContain('url.pathname.startsWith("/assets/")');
  });

  it("never precaches HTML, so a deploy cannot strand visitors on dead assets", () => {
    expect(sw).not.toContain("addAll");
    expect(sw).not.toContain('caches.match("/index.html")');
    // Navigations bypass the HTTP cache entirely.
    expect(sw).toContain('cache: "no-store"');
  });

  it("keeps a copy of the last good page for offline use", () => {
    expect(sw).toContain("OFFLINE");
    expect(sw).toContain("cache.put(OFFLINE");
  });

  it("drops older caches on activation", () => {
    expect(sw).toContain("if (key !== CACHE) await caches.delete(key)");
  });
});

describe("guides", () => {
  const pages = [
    "guides/index.html",
    "guides/choosing-a-laptop-for-university.html",
    "guides/checking-a-used-laptop.html",
    "guides/gaming-laptop-buying-guide.html",
  ];

  it("each guide has a canonical URL, one h1 and the shop phone number", () => {
    for (const page of pages) {
      const html = read("public/" + page);
      expect(html).toMatch(
        /<link rel="canonical" href="https:\/\/www\.iklaptops\.com\/guides\//,
      );
      expect(html.match(/<h1>/g)).toHaveLength(1);
      expect(html).toContain("0345 9494 129");
    }
  });

  it("the sitemap lists every guide", () => {
    const sitemap = read("api/sitemap.mjs");
    for (const page of pages) {
      // The index is listed as /guides/ rather than /guides/index.html.
      const path = page.endsWith("index.html")
        ? "/" + page.replace("index.html", "")
        : "/" + page;
      expect(sitemap).toContain(`"${path}"`);
    }
  });
});
