import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";

/*
 * Inline the entry stylesheet into dist/index.html.
 *
 * A document and the assets it names are deployed together, but they are cached
 * separately. If an HTML cached from an earlier build is ever served next to a
 * newer asset set, its <link rel="stylesheet"> points at a file that no longer
 * exists and the whole page renders unstyled — which is exactly what happened
 * on iklaptops.com. Carrying the CSS inside the document removes that failure
 * mode: a stale document is still a styled document.
 *
 * Route-level CSS (checkout, admin) stays as separate files; those pages load
 * their own styles with their chunk.
 */
export function inlineEntryCss(dist = "dist") {
  const htmlPath = join(dist, "index.html");

  if (!existsSync(htmlPath)) {
    throw new Error(
      "inline-css: dist/index.html is missing. Run vite build first.",
    );
  }

  const html = readFileSync(htmlPath, "utf8");
  const linkPattern = /<link[^>]*rel="stylesheet"[^>]*>/i;
  const match = html.match(linkPattern);

  if (!match) {
    console.log("inline-css: no stylesheet link found, nothing to do");
    return 0;
  }

  const href = match[0].match(/href="([^"]+)"/)?.[1];
  if (!href) throw new Error("inline-css: stylesheet link has no href");

  const cssPath = join(dist, href.replace(/^\//, ""));
  if (!existsSync(cssPath)) {
    throw new Error(`inline-css: ${cssPath} does not exist`);
  }

  const css = readFileSync(cssPath, "utf8");
  if (css.length < 500) {
    throw new Error(`inline-css: refused to inline ${css.length} bytes of CSS`);
  }
  if (css.includes("</style")) {
    throw new Error("inline-css: CSS contains a closing style tag");
  }

  writeFileSync(htmlPath, html.replace(match[0], `<style>${css}</style>`));

  const kb = (bytes) => (bytes / 1024).toFixed(1) + " kB";
  console.log(`inline-css: inlined ${kb(css.length)} of CSS into index.html`);
  return css.length;
}

/** Vite plugin so the inlining cannot be skipped by a custom build command. */
export function inlineEntryCssPlugin() {
  return {
    name: "ik-inline-entry-css",
    apply: "build",
    enforce: "post",
    closeBundle() {
      inlineEntryCss("dist");
    },
  };
}

if (import.meta.url === pathToFileURL(process.argv[1] || "").href) {
  inlineEntryCss("dist");
}
