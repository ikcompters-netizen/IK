import { readFileSync, existsSync } from "node:fs";
import { dirname, join, normalize } from "node:path";
import { describe, expect, it } from "vitest";

/*
 * Everything the first paint needs must arrive with the entry bundle.
 *
 * The mobile bar bug: its `display: none` rule lived in a stylesheet that only
 * the lazily loaded /account page imported, so on desktop — and on every other
 * page — the bar rendered as a bare list of links until someone opened the
 * portal. This test walks the *static* import graph from the entry and fails if
 * a class used by a shell component is styled only in a lazily loaded chunk.
 */

const ROOT = process.cwd();
const ENTRY = "src/main.jsx";

/** Resolve a relative specifier to a file on disk, or null. */
function resolve(fromFile, spec) {
  if (!spec.startsWith(".")) return null;
  const base = normalize(join(dirname(fromFile), spec));
  for (const candidate of [
    base,
    `${base}.js`,
    `${base}.jsx`,
    `${base}.css`,
    join(base, "index.js"),
    join(base, "index.jsx"),
  ]) {
    if (existsSync(candidate) && !candidate.endsWith("/")) {
      try {
        if (readFileSync(candidate)) return candidate;
      } catch {
        /* directory */
      }
    }
  }
  return null;
}

/** Static imports only: `import x from "…"` and `import "…"`. Never import(). */
function staticImports(source) {
  const specs = [];
  const patterns = [
    /(?:^|\n)\s*import\s+[^;]*?from\s*["']([^"']+)["']/g,
    /(?:^|\n)\s*import\s*["']([^"']+)["']/g,
  ];
  for (const pattern of patterns) {
    for (const match of source.matchAll(pattern)) specs.push(match[1]);
  }
  return specs;
}

function graphFrom(file) {
  const modules = new Map();
  const queue = [file];
  while (queue.length) {
    const current = queue.shift();
    if (modules.has(current)) continue;
    const source = readFileSync(current, "utf8");
    modules.set(current, source);
    for (const spec of staticImports(source)) {
      const resolved = resolve(current, spec);
      if (resolved && /\.(jsx?|css)$/.test(resolved)) queue.push(resolved);
    }
  }
  return modules;
}

/** Class names applied in a module, including inside template literals. */
function classesUsed(source) {
  const found = new Set();
  const pattern = /className\s*=\s*(?:"([^"]*)"|\{([\s\S]*?)\}|`([^`]*)`)/g;
  for (const match of source.matchAll(pattern)) {
    const body = match[2] ?? match[3] ?? match[1] ?? "";
    // Template expressions become blank so `${on ? "active" : ""}` still
    // contributes "active" from the quoted literal inside it.
    const literals = /[?&]\s*["']([^"']*)["']|^\s*["']([^"']*)["']/g;
    for (const literal of body.matchAll(literals)) {
      for (const name of (literal[1] ?? literal[2] ?? "").split(/\s+/)) {
        if (/^[a-zA-Z][\w-]*$/.test(name)) found.add(name);
      }
    }
    for (const name of (match[1] ?? "").split(/\s+/)) {
      if (/^[a-zA-Z][\w-]*$/.test(name)) found.add(name);
    }
  }
  return found;
}

function classSelectors(css) {
  const found = new Set();
  const stripped = css.replace(/\/\*[\s\S]*?\*\//g, "");
  for (const match of stripped.matchAll(/\.([a-zA-Z][\w-]*)/g))
    found.add(match[1]);
  return found;
}

// Classes that come from markup outside our components or from third-party
// sheets, so they are not ours to guarantee in the entry bundle.
const IGNORED = new Set([
  "leaflet",
  "container",
  "leaflet-container",
  // A mount point for Cloudflare's widget; the iframe inside is styled by
  // Cloudflare, so the empty div needs no rules of its own.
  "turnstile",
]);

const modules = graphFrom(join(ROOT, ENTRY));
const entryCss = [...modules]
  .filter(([file]) => file.endsWith(".css"))
  .map(([, source]) => source)
  .join("\n");
const entryClasses = classSelectors(entryCss);

const used = new Set();
for (const [file, source] of modules) {
  if (!/\.jsx?$/.test(file) || file.includes(".test.")) continue;
  for (const name of classesUsed(source)) used.add(`${name}\t${file}`);
}

describe("shell CSS coverage", () => {
  it("walks a real entry graph", () => {
    const css = [...modules.keys()].filter((file) => file.endsWith(".css"));
    expect(css.length).toBeGreaterThanOrEqual(6);
    expect(css.map((file) => file.slice(ROOT.length + 1))).toContain(
      "src/styles/business.css",
    );
  });

  it("styles every class the shell renders without visiting a lazy page", () => {
    const unstyled = [...used]
      .map((line) => line.split("\t"))
      .filter(([name]) => !IGNORED.has(name) && !entryClasses.has(name))
      .map(([name, file]) => `${file.slice(ROOT.length + 1)}: ${name}`);
    expect(unstyled).toEqual([]);
  });

  it("hides the mobile bar on desktop from the entry bundle", () => {
    const business = modules.get(join(ROOT, "src/styles/business.css"));
    expect(business).toMatch(/\.mobileBar\s*\{\s*display:\s*none/);
    // ...and the portal no longer carries the only copy of that rule.
    const account = readFileSync(join(ROOT, "src/pages/Account.jsx"), "utf8");
    expect(account).not.toContain("business.css");
  });
});
