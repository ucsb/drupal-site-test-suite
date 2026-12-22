#!/usr/bin/env node
/**
 * Writes browser-scan.json: every custom extension scanned, and which of
 * them ship specs. The drush lane writes the same file itself; CI uses this.
 *
 * Usage: SPECS="<newline-separated spec paths>" NOT_ENABLED="<newline-separated extension names>" node functional/browser-scan.mjs <outputDir>
 *
 * SPECS lists every spec discovered (before any enabled-extension filter);
 * NOT_ENABLED names the extensions whose specs were skipped as not enabled.
 */
import { existsSync, readdirSync, writeFileSync, mkdirSync } from "fs";
import { basename, dirname, join } from "path";

const outputDir = process.argv[2];
if (!outputDir) {
  console.error("Usage: browser-scan.mjs <outputDir>");
  process.exit(2);
}
const roots = ["../web/modules/custom", "../web/themes/custom", "../web/profiles/custom"];
const names = [];
const walk = (dir) => {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory() && entry.name !== "node_modules") walk(full);
    else if (entry.isFile() && entry.name.endsWith(".info.yml") && entry.name.slice(0, -9) === basename(dir)) names.push(entry.name.slice(0, -9));
  }
};
for (const root of roots) if (existsSync(root)) walk(root);

const withSpecs = {};
for (const spec of (process.env.SPECS || "").split("\n").filter(Boolean)) {
  const ext = basename(dirname(dirname(dirname(spec))));
  withSpecs[ext] = (withSpecs[ext] || 0) + 1;
}
const notEnabled = [...new Set((process.env.NOT_ENABLED || "").split("\n").filter(Boolean))].sort();
mkdirSync(outputDir, { recursive: true });
writeFileSync(join(outputDir, "browser-scan.json"), JSON.stringify({ extensions: names.sort(), with_specs: withSpecs, not_enabled: notEnabled }, null, 2));
console.log(`Scanned ${names.length} custom extension(s); ${Object.keys(withSpecs).length} ship specs${notEnabled.length ? `; not enabled on this site: ${notEnabled.join(", ")}` : ""}.`);
