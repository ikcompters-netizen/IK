#!/usr/bin/env node
// Converts the large photos in public/ to WebP so phones download less.
//
//   npm run images:optimise            # writes .webp next to each large image
//   npm run images:optimise -- --replace   # also deletes the source file
//
// Requires ImageMagick (`magick` or `convert`) on PATH. Update any references
// in CSS/JSX from .jpg to .webp before using --replace.

import { execFileSync } from "node:child_process";
import { readdirSync, statSync, unlinkSync } from "node:fs";
import { extname, join, relative } from "node:path";

const ROOT = "public";
const MIN_BYTES = 60 * 1024;
const MAX_EDGE = 1600;
const QUALITY = 78;
const replace = process.argv.includes("--replace");

const tool = (() => {
  for (const candidate of ["magick", "convert"]) {
    try {
      execFileSync(candidate, ["-version"], { stdio: "ignore" });
      return candidate;
    } catch {
      /* try the next one */
    }
  }
  console.error("ImageMagick is required (magick or convert).");
  process.exit(1);
})();

function walk(dir) {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    return entry.isDirectory() ? walk(path) : [path];
  });
}

let before = 0;
let after = 0;
let converted = 0;

for (const file of walk(ROOT)) {
  const ext = extname(file).toLowerCase();
  if (![".jpg", ".jpeg", ".png"].includes(ext)) continue;
  const size = statSync(file).size;
  if (size < MIN_BYTES) continue;

  const target = file.slice(0, -ext.length) + ".webp";
  const args = [
    file,
    "-resize",
    `${MAX_EDGE}x${MAX_EDGE}>`,
    "-quality",
    String(QUALITY),
  ];
  if (tool === "magick") args.unshift("convert");
  execFileSync(tool, [...args, target]);

  const smaller = statSync(target).size;
  before += size;
  after += smaller;
  converted += 1;
  console.log(
    `${relative(".", file)} ${(size / 1024).toFixed(0)} KB -> ` +
      `${relative(".", target)} ${(smaller / 1024).toFixed(0)} KB`,
  );
  if (replace) unlinkSync(file);
}

if (!converted) console.log("Nothing to do — no large JPEG/PNG files found.");
else
  console.log(
    `\n${converted} file(s): ${(before / 1024).toFixed(0)} KB -> ${(after / 1024).toFixed(0)} KB` +
      (replace
        ? ""
        : "\nSource files kept. Re-run with --replace after updating references."),
  );
