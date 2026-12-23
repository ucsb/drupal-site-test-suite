---
name: drupal-audit
description: Run a read-only audit (code-quality and/or accessibility) on a Drupal 10/11 site and produce a prioritized findings report. Reads the site test suite's reports when the site has the suite, or runs the tools directly when it doesn't. Makes no code changes.
argument-hint: "Optional: a target (module/theme/profile name or path), a domain (linting | accessibility | both), and/or an input (report path/URL). Defaults: ask for the target, both domains, fresh or current reports."
---

Run a **read-only audit** of this Drupal 10/11 site and present a prioritized report. Do **not** change any code;
auditing only. Arguments: `{{args}}`.

The audit skills hold the detailed rules (adapters, suite version notes, scope, ownership). This prompt sets the order
and the hand-offs. Tested with site test suite **1.4.0**; reports from 1.2.0 and later are read with version notes.

## 1. Start of run

Follow Step 0 of the audit skills; in short:

1. **Is the suite there?** Look for `tests/package.json`.
   - **No suite:** offer two paths and let the developer choose: (a) set up the suite from the shared upstream and run
     it (recommended: CI-equivalent tools and configs), or (b) audit **directly** with the folder adapters, with the
     coverage limits stated (what the suite would have added).
2. **Suite version.** Read `version` from `tests/package.json`. If it is older than the shared upstream's suite (or
   than 1.4.0 when the upstream isn't known), say so and recommend syncing `tests/` and re-running. The audit still
   runs, with the version notes.
3. **Preflight first:** `drush utest:check-config --base-url=<BASE_URL>`. Show every FAIL with its fix hint (Node
   version, `drush utest:js-install`, `drush utest:browsers`, TLS trust via `NODE_EXTRA_CA_CERTS`, `BASE_URL`,
   sitemap, `A11Y_*` and `UTEST_CUSTOM_*` values) before any lane runs. Missing tooling: offer setup (recommended) or
   the direct path.
4. **Fresh reports?** A report whose `generated_at` is newer than the code being audited, from a lane that completed,
   is used as is. A missing or older file is not a result: re-run the lane.

## 2. Scope the target (ask first; don't default to everything)

If `{{args}}` already names a target (a module, theme or profile machine name, or a path), use it. Otherwise **ask the
developer** which scope they want; do **not** silently scan all custom code:

1. A specific **custom module** (e.g. `my_module`).
2. A specific **custom theme / subtheme** (e.g. `my_theme`).
3. A specific **custom profile** (e.g. `my_profile`).
4. The **full custom code** (all custom modules, themes and profiles, plus the suite's extra paths).

Find the target by its `*.info.yml`, not by folder name: custom code can sit in grouping folders
(`modules/custom/<group>/<module>`). Then pass the scope down:

- **Suite (drush)** → `drush utest:lint --modules=<a,b>` / `--themes=<a,b>` / `--profiles=<a,b>`. A scoped run writes
  `test-reports/scoped/lint/custom/lint/test-suite-findings.json` and leaves `test-reports/lint/` untouched: read the
  **scoped** file. Repository-wide engines (markdownlint, cspell, composer, editorconfig) still report the whole
  repository: keep only locations inside the target and list the rest as "repository-level".
- **Watch the environment:** `UTEST_CUSTOM_MODULES`, `UTEST_CUSTOM_THEMES` and `UTEST_CUSTOM_PROFILES` scope a plain
  `utest:lint` silently. Precedence: flags > environment > all custom code. `--ignore-scope` forces all custom code.
  `utest:all` always ignores the environment scope. Say which scope actually ran.
- **No suite (folder adapter)** → run the tools on the target directory only.
- **Accessibility** → pages are crawled site-wide (no per-module flag). Run it, then keep only findings whose source
  traces into the target's Twig, CSS or config, and say the pages themselves were site-wide.

## 3. Decide domain and input

- **Domain** from `{{args}}`: `linting` (code-quality), `accessibility`, or `both` (default).
- **Input**: each audit skill picks its adapter by what's available:
  - the suite and a working `drush` → the **drush** adapter (preferred);
  - **no** suite → the **folder** adapter (tools run directly);
  - a JSON report (suite file, CI artifact under `tests/reports/<lane>/`, raw tool JSON, SARIF) → **json**;
  - a hosted HTML report URL → **html**.
- Accessibility needs a reachable site (`BASE_URL`); linting does not.

## 4. Run the audit(s)

- Code-quality → invoke **drupal-code-quality-audit**.
- Accessibility → invoke **drupal-accessibility-audit**.

Each routes input → normalized envelope → its read-only diagnostic → a grouped, prioritized audit.

## 5. Present and stop

Report, then stop (no changes):

- **Start-of-run results**: suite present or not, suite version (and whether it is behind), `check-config` FAILs.
- **Coverage first**: per lane, completed / incomplete / not run, with reasons; engines run, skipped or crashed
  (`lane_errors`); pages tested per lane; scope that ran. A lane with no findings file, or an old one, is
  **incomplete**, never clean. A near-empty result because tools didn't run is **not** a clean pass.
- **Linting (advisory):** totals by severity, critical and serious first, with the note "advisory: the suite does not
  block a merge on lint". Auto-fixable vs human-review counts, top issues. Dependency advisories that lint's
  `composer` engine reports are shown once, as their own section. Secret scanning (gitleaks) is not part of the lint
  lane: say "not performed" unless a gitleaks report was read.
- **Accessibility:** for each lane, the profile it ran. Split findings into **legally required (WCAG 2.0/2.1 A/AA)**,
  **recommended (new in WCAG 2.2)**, **aspirational (AAA, best practice)** and **needs review**. Say which ones gate
  (legal findings at the lane's gate severities). Group by disability. Point to failed `browser` (Playwright) specs
  when that lane ran. Never claim full conformance.
- **Who fixes what:** label every finding **site code** (this site's own custom code), **common code** (custom code
  from a shared upstream: reported here, fixed by the upstream's maintainers), or **upstream** (core, contrib),
  **content** or **third-party** (accessibility only). In the upstream repository itself, common code is site code.

To fix anything, use **/drupal-remediate** (or the matching remediation skill). This prompt never writes, commits or
pushes.

## Skills Required

- drupal-code-quality-audit
- drupal-accessibility-audit
