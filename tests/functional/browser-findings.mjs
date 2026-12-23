#!/usr/bin/env node
/**
 * Converts a Playwright JSON report into the unified findings format.
 *
 * Usage: node functional/browser-findings.mjs <playwright.json|-> <outputDir> <specsDiscovered>
 *
 * Pass "-" as the report path when no specs were discovered, so the lane
 * still writes a payload and reports a clean pass.
 */
import { existsSync, readFileSync, mkdirSync } from "fs";
import { join } from "path";
import { writeBrowserFindings } from "../accessibility/utils/findings-emitter.js";

const [reportPath, outputDir, discoveredRaw] = process.argv.slice(2);
if (!outputDir) {
  console.error("Usage: browser-findings.mjs <playwright.json|-> <outputDir> <specsDiscovered>");
  process.exit(2);
}
const specsDiscovered = Number.parseInt(discoveredRaw ?? "0", 10) || 0;
mkdirSync(outputDir, { recursive: true });

/** Flattens Playwright's nested suites into one row per test. */
function collect(suite, file, rows, describes = []) {
  const specFile = suite.file || file;
  // Playwright wraps each file in a suite named after the file; only the
  // describe blocks inside it belong in the title.
  const titles = suite.title && suite.title !== suite.file ? [...describes, suite.title] : describes;
  for (const spec of suite.specs || []) {
    for (const test of spec.tests || []) {
      const last = (test.results || []).at(-1) || {};
      rows.push({
        file: specFile,
        line: spec.line,
        title: [...titles, spec.title].join(" \u203a "),
        status: test.status,
        error: last.error?.message || "",
        duration_ms: (test.results || []).reduce((sum, r) => sum + (r.duration || 0), 0),
        // Why a spec skipped (test.skip(condition, reason)), so the report
        // says what the site lacked instead of only that nothing ran.
        note: (test.annotations || [])
          .filter((a) => ["skip", "fixme"].includes(a.type) && a.description)
          .map((a) => a.description)
          .join("; "),
      });
    }
  }
  for (const child of suite.suites || []) collect(child, specFile, rows, titles);
}

const rows = [];
let reportRead = false;
let runnerErrors = [];
if (reportPath && reportPath !== "-" && existsSync(reportPath)) {
  const report = JSON.parse(readFileSync(reportPath, "utf8"));
  for (const suite of report.suites || []) collect(suite, suite.file, rows);
  // Runner, global setup, and teardown failures land here, not on a test.
  runnerErrors = (report.errors || []).map((e) => String(e.message || e.value || "").split("\n")[0]).filter(Boolean);
  reportRead = true;
}

// Specs were discovered but Playwright produced no results (it failed to
// start, or the report is missing or empty), or the runner itself failed:
// the specs were not fully verified.
let incompleteReason = null;
if (specsDiscovered > 0) {
  if (!reportRead || rows.length === 0) {
    incompleteReason = "Specs were discovered but Playwright produced no results; nothing was verified.";
  } else if (runnerErrors.length) {
    incompleteReason = `Playwright reported a runner error: ${runnerErrors[0]}`;
  }
}
const incomplete = incompleteReason !== null;
// The lane writes which custom extensions it scanned next to the report.
const scanPath = join(outputDir, "browser-scan.json");
const scan = existsSync(scanPath) ? JSON.parse(readFileSync(scanPath, "utf8")) : null;
const target = writeBrowserFindings(rows, outputDir, { specs_discovered: specsDiscovered, incomplete, incomplete_reason: incompleteReason, scan });
console.log(`Wrote ${target}`);
