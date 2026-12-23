/**
 * CI profile-parity regression guard.
 *
 * CI uses the `custom` profile so the workflow controls exactly which rules
 * run: WCAG 2.0/2.1 A + AA plus best-practice rules, with no AAA and no
 * WCAG 2.2. A named preset is not used because changing a preset has, in the
 * past, silently changed CI. This test asserts:
 *
 *   1. Every `A11Y_PROFILE` assignment in the CI config is `custom` (CI doesn't
 *      inherit a stricter or laxer profile via a per-step override).
 *   2. Every `A11Y_CUSTOM_TAGS` assignment in the CI config is the expected tag
 *      list.
 *   3. Those tags resolve to the expected scope for shared, axe, and Alfa.
 *   4. Alfa, which filters by predicate rather than tag, runs no AAA or
 *      WCAG 2.2-only rule under those tags.
 *
 * Checks 1 and 2 read the CI config named by UTEST_CI_WORKFLOW (a path from
 * the repo root; default `.github/workflows/pr-tests.yml`), so a GitLab or
 * CircleCI site can point it at `.gitlab-ci.yml` or `.circleci/config.yml`.
 * When that file does not exist, checks 1 and 2 are skipped; 3 and 4 still
 * run.
 *
 * If you intentionally change CI's scope, update EXPECTED_* below.
 */

import { test, expect } from "@playwright/test";
import { existsSync, readFileSync } from "fs";
import { createRequire } from "module";
import { resolve, dirname } from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const REPO_ROOT = resolve(__dirname, "..", "..", "..");
const WORKFLOW_PATH = resolve(REPO_ROOT, process.env.UTEST_CI_WORKFLOW || ".github/workflows/pr-tests.yml");
const HAS_WORKFLOW = existsSync(WORKFLOW_PATH);
const NO_WORKFLOW = `no CI config at ${WORKFLOW_PATH}; set UTEST_CI_WORKFLOW to check yours`;

const EXPECTED_CI_PROFILE = "custom";
const EXPECTED_TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "best-practice"];
const FORBIDDEN_TAGS = ["wcag2aaa", "wcag21aaa", "wcag22a", "wcag22aa"];

/**
 * Collects literal values assigned to an env var in the workflow.
 */
function workflowAssignments(yaml: string, name: string) {
  const assignments: Array<{ raw: string; value: string }> = [];
  // YAML env / step `env:` blocks. Skip `${{ env.X }}` forwards of the
  // top-level env into step scopes; they are not new assignments.
  for (const m of yaml.matchAll(new RegExp(`^\\s*${name}:\\s*(\\S+)`, "gm"))) {
    if (m[1].startsWith("${{")) continue;
    assignments.push({ raw: m[0].trim(), value: m[1] });
  }
  // Inline shell exports inside `run:` blocks.
  for (const m of yaml.matchAll(new RegExp(`export\\s+${name}=(\\S+)`, "g"))) {
    assignments.push({ raw: m[0].trim(), value: m[1] });
  }
  // JS fallbacks in inline scripts.
  for (const m of yaml.matchAll(new RegExp(`process\\.env\\.${name}\\s*\\|\\|\\s*['"]([^'"]+)['"]`, "g"))) {
    assignments.push({ raw: m[0].trim(), value: m[1] });
  }
  return assignments;
}

test.describe("CI profile parity", () => {
  const yaml = HAS_WORKFLOW ? readFileSync(WORKFLOW_PATH, "utf8") : "";

  test("every A11Y_PROFILE assignment in the CI config is custom", () => {
    test.skip(!HAS_WORKFLOW, NO_WORKFLOW);
    const assignments = workflowAssignments(yaml, "A11Y_PROFILE");
    expect(assignments.length, "no A11Y_PROFILE assignments found in workflow; regex drifted?").toBeGreaterThan(0);
    for (const a of assignments) {
      expect(a.value, `${a.raw} must equal "${EXPECTED_CI_PROFILE}"`).toBe(EXPECTED_CI_PROFILE);
    }
  });

  test("every A11Y_CUSTOM_TAGS assignment in the CI config is the expected list", () => {
    test.skip(!HAS_WORKFLOW, NO_WORKFLOW);
    const assignments = workflowAssignments(yaml, "A11Y_CUSTOM_TAGS");
    expect(assignments.length, "no A11Y_CUSTOM_TAGS assignments found in workflow").toBeGreaterThan(0);
    for (const a of assignments) {
      expect(a.value.replace(/['"]/g, "").split(",").sort(), a.raw).toEqual([...EXPECTED_TAGS].sort());
    }
  });

  test("the CI tags resolve to the expected WCAG scope", async () => {
    // Pin the env so getAccessibilityConfig returns the CI scope, not whatever
    // the local shell happened to have set.
    process.env.A11Y_PROFILE = EXPECTED_CI_PROFILE;
    process.env.A11Y_CUSTOM_TAGS = EXPECTED_TAGS.join(",");
    delete process.env.A11Y_SEVERITY_LEVELS;

    const { getAccessibilityConfig } = await import("../config/a11y-profiles.js");

    // axe's runOnly.values is what actually filters axe at runtime, so a
    // mismatch there is the most likely silent-drift vector.
    const surfaces = [
      { name: "shared", tags: getAccessibilityConfig("shared").tags },
      { name: "axe.tags", tags: getAccessibilityConfig("axe").tags },
      { name: "axe.runOnly.values", tags: getAccessibilityConfig("axe").options.runOnly.values },
      { name: "alfa.tags", tags: getAccessibilityConfig("alfa").tags },
    ];

    for (const surface of surfaces) {
      for (const required of EXPECTED_TAGS) {
        expect(surface.tags, `${surface.name} must include "${required}"`).toContain(required);
      }
      for (const forbidden of FORBIDDEN_TAGS) {
        expect(surface.tags, `${surface.name} must not include "${forbidden}"`).not.toContain(forbidden);
      }
    }
  });

  test("Alfa runs no AAA or WCAG 2.2-only rule under the CI tags", async () => {
    const require = createRequire(import.meta.url);
    const { Rules } = require("@siteimprove/alfa-test-utils");
    const { buildAlfaExclude, rulePairs } = await import("../alfa/rule-filter.js");

    const exclude = buildAlfaExclude(EXPECTED_TAGS, EXPECTED_TAGS.includes("best-practice"));
    const allowed = new Set(["2.0:A", "2.0:AA", "2.1:A", "2.1:AA"]);

    for (const rule of Rules.allRules) {
      if (exclude(rule)) continue;
      const pairs: Set<string> = rulePairs(rule);
      if (pairs.size === 0) continue;
      const inScope = [...pairs].some((pair) => allowed.has(pair));
      expect(inScope, `${rule.uri} runs but has no WCAG 2.0/2.1 A or AA criterion`).toBe(true);
    }
  });
});
