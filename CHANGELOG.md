# Changelog

All notable changes to this test suite are documented in this file.

<!--
Workflow:
- Accumulate changes under Unreleased as you merge them.
- To cut a release, move the Unreleased entries under a new version heading
  (e.g. ## 1.1.0), then leave Unreleased empty above it.
- Bump the matching "version" field in package.json in the same commit.
-->

## Unreleased

*Nothing yet. Changes accumulate here until the next release.*

## 1.4.0

From this release on, the version number matches the upstream test suite
this repo is synced from. 1.4.0 brings in the upstream 1.3.0 and 1.4.0
changes, so there is no separate 1.3.0 here.

### Added

- `drush utest:playwright` (`utplaywright`): a Functional / Regression lane
  that runs the Playwright specs custom modules, themes, and profiles ship
  under `tests/playwright`. It runs only the extensions enabled on the site,
  reads site settings a spec declares in `tests/playwright/env.yml`, lists
  every spec run per extension with the reason for any skip, and reports a
  failed spec as `serious`. It honors `--modules` / `--themes` /
  `--profiles` and `UTEST_CUSTOM_*`, and is part of `utest:all` and the CI
  examples.
- The lint lane lints TypeScript (`.ts`) in custom code, including browser
  specs, and its JSON report now includes editorconfig, Twig, YAML, CSS, and
  stylelint findings.
- New `utest:check-config` checks: browser specs found under custom code,
  sitemap size (suggests a background run at 100+ URLs), and whether Node
  trusts the site's HTTPS certificate, with a fix hint for Lando, DDEV, WSL,
  or the host.
- `accessibility/meta/alfa-rule-metadata.spec.ts` checks that
  `rule-titles.json` lists exactly the rules Alfa ships and that only WCAG
  criteria decide which rules a profile runs.
- `tests/.lando.example.yml`: a Lando configuration that installs everything
  the suite needs inside the app container.
- `tests/.node-version` (pins Node 24), `tests/tsconfig.specs.json`, and the
  `web/tsconfig.json` editor pointer for browser specs.
- Findings schema: `test` value `browser`; optional `summary` fields
  `extensions_scanned`, `extensions`, `extensions_with_specs`,
  `extensions_not_enabled`, `note`, and `specs[]`. `schema_version` stays
  `1.0`; every change is additive.

### Changed

- The CI examples scan with the `custom` profile and
  `A11Y_CUSTOM_TAGS=wcag2a,wcag2aa,wcag21a,wcag21aa,best-practice`: WCAG 2.0
  and 2.1 Levels A and AA plus best-practice rules. AAA and WCAG 2.2 are no
  longer tested in CI. Local runs still default to `comprehensive`.
- Node 22.22.2+ on Node 22, or 24.15+, is required (stylelint 18's minimum);
  Node 24 LTS is recommended. `package.json` declares it under `engines` and
  `utest:check-config` checks it. The CI examples run Node 24 and stop early
  on an older Node.
- ESLint 10 with a flat config, `code-quality/linting/eslint.config.js`. It
  keeps the ESLint 8 recommended rules, so the lane reports the same issues,
  except that `max-nested-callbacks` now counts nesting correctly.
- Tool upgrades: Playwright 1.65, axe-core and `@axe-core/playwright` 4.14,
  `@axe-core/watcher` 4.7, Siteimprove Alfa 0.84 with `alfa-rules` 0.121
  (SIA-R3 and SIA-R83 removed), pa11y-ci 5, stylelint 18 with
  `stylelint-config-standard-scss` 18, cspell 10, markdownlint-cli2 0.24
  (new rules MD059 and MD060 can report new findings), htmlhint 1.9.2,
  editorconfig-checker 6, TypeScript 5.9, and npm overrides for deprecated
  transitive packages.
- `utest:js-install` reinstalls with `npm ci` when installed packages differ
  from `package-lock.json`, not only when one is missing. `utest:browsers`
  reinstalls when Playwright needs a newer browser build.
- `utest:pa11y` streams pa11y-ci errors as they happen and prints a progress
  heartbeat during long crawls.
- Lane output shows report web URLs and repo-relative paths instead of local
  filesystem paths.
- stylelint checks class names (`selector-class-pattern`: kebab-case, BEM, or
  Drupal machine names). PHPStan ignores a false `attribute.nonRepeatable`
  error on the drush commands under PHP 8.6. gitleaks skips minified
  `js/build` output in custom code.
- The CI examples use `actions/checkout@v7`, `setup-node@v7`, `cache@v6`,
  `upload-artifact@v7`, `download-artifact@v8`, `github-script@v9`, pin PHP
  8.3 in Composer jobs, and pin `push-to-pantheon` 0.9.7 to its commit SHA.
- `ci-profile-parity.spec.ts` reads the CI config named by
  `UTEST_CI_WORKFLOW` (default `.github/workflows/pr-tests.yml`) and skips
  the workflow checks when that file does not exist, so it no longer fails on
  sites that use GitLab, CircleCI, or no CI.

### Fixed

- Lanes and the unified report no longer read findings left by an earlier
  run: a findings file older than the current run or lane counts as
  incomplete. A Playwright runner or global-setup error marks the browser
  lane incomplete.
- The Alfa lane follows the profile's rule tags. Alfa ignored them and ran
  every rule, so every profile reported AAA and WCAG 2.2 findings.
- The pa11y lane reads the sitemap through cURL, so it no longer stops as
  incomplete on a local HTTPS site with a development CA.
- The lint lane skips compiled CSS (a `.css` with a `.css.map`; its `.scss`
  source is linted instead), `build/` and `dist/` folders, and Playwright
  output. The EditorConfig lane skips the same vendored and compiled files.
- The drush commands release cURL handles with `unset()` instead of the
  deprecated `curl_close()` (PHP 8.5).
- `generate-rule-titles.mjs` parses `<title>` tags with attributes and no
  longer overwrites `rule-titles.json` with an empty map.

### Removed

- `tests/code-quality/linting/.eslintrc.json` and `.eslintignore`, replaced
  by `eslint.config.js`. Delete them when you update a copied suite.

### Documentation

- README: browser specs lane, "Running inside Lando", "Suite self-checks",
  "Local HTTPS certificates" (trusting a local CA instead of disabling TLS
  verification), the files the lint lanes skip, and an update note for
  copied suites.
- Not brought over from upstream: its dependency advisory and drift lane
  (`utest:deps` and the scripts under `.github/scripts/`).

## 1.2.0

### Added

- One command per accessibility lane, replacing `drush utest:a11y`:
  - `drush utest:alfa`
  - `drush utest:axe`
  - `drush utest:axe-watcher`
  - `drush utest:pa11y`
  - `drush utest:reflow`
  - `drush utest:meta-viewport`
- `drush utest:all` runs every lane plus lint and PHPUnit, then renders the
  unified report.
- Incomplete-run reporting: a lane that crawls 0 pages or errors on pages is
  marked `INCOMPLETE` instead of passing. Shown in the reports and usable in
  CI via the new `tests/accessibility/utils/lane-result.js` helper (prints
  `passed` / `findings` / `failed` / `incomplete` per lane).
- Scoped lint and PHPUnit runs for faster local feedback:
  - `drush utest:lint --modules=module_one,module_two`
  - `drush utest:phpunit --themes=theme_one`
  - `UTEST_CUSTOM_*` env vars set a reusable scope; CLI options win over them.
  - `--ignore-scope` runs everything for one run. `drush utest:all` always
    runs the full suite.
- PHPCS now checks PHPUnit test classes under each component's `tests/src/`.
- The PHPUnit lane discovers tests in custom themes.
- `drush utest:check-config` verifies more prerequisites, from PHP and npm
  dependencies to a writable report directory, and validates the sitemap.
- Sitemap validation reports unreachable or invalid sitemaps, wrong-host
  URLs, and installer redirects. URLs containing `index.php` are allowed.

### Changed

- Every accessibility lane now uses the same gate: critical and serious
  findings fail the run; moderate and minor findings are advisory.
- `drush utest:all` ends with a per-lane summary table. Statuses: PASSED,
  PASSED (advisory), FAILED, INCOMPLETE. The GitHub Actions example shows the
  same table on the Actions run page.
- Every lane renders its own HTML report, including pa11y and PHPUnit. The
  unified report links each one.
- The per-site cspell dictionary (`site-words.txt`) is no longer tracked in
  this repo. Sites commit their copy in their own repo (`git add -f`), so
  suite updates never touch it. The lint lane creates an empty one when the
  file is missing.
- The pa11y-ci config (`tests/.pa11yci.json`) is now generated at runtime;
  an optional site-owned `tests/accessibility/pa11y/.pa11yci.base.json` can
  override its defaults.
- Added two dependencies: `fast-glob` finds custom-code files for the scoped
  lint and PHPUnit runs; `js-yaml` parses YAML files in the lint checks.

### Removed

- `drush utest:a11y` (replaced by the per-lane commands above).
- `drush utest:report-index` (superseded by `drush utest:report-render`).
- Unused npm scripts in `tests/package.json` (`install:browsers` and
  `lint:upstream` remain); drush and CI call the tools directly.
- Superseded suite files: the key-page Alfa/axe specs
  (`alfa-accessibility.spec.js`, `a11y.spec.ts`, `a11y-watcher.spec.ts`),
  `alfa-config.js`, the legacy `report-generator.js` (replaced by the shared
  `findings-report.js` renderer), the tracked `tests/.pa11yci.json`, and the
  unused `.yamllint` config.

## 1.1.0

### Added

- **Drupal AI tooling examples:** copy-in Claude Code / GitHub Copilot **skills**,
  **agents**, and **prompts** for auditing and remediating a site's custom code,
  scaffolding modules/themes, writing PHPUnit tests, and managing config/secrets,
  under `examples/drupal-ai/` with a README covering install (no external CLI
  required) and usage. They pair with the `drush utest:*` suite: the suite
  produces findings, the skills read, prioritize, and remediate them.

### Changed

- Converted the `drush utest:*` commandfiles from annotated-command docblocks
  (`@command`, `@option`, `@usage`, `@bootstrap`) to PHP attributes
  (`#[CLI\Command]` etc.). No change to command names, aliases, options, or
  behavior; removes the Drush 12 deprecation and keeps the suite compatible
  with Drush 13.
- Replaced the deprecated `FileSystemInterface::EXISTS_REPLACE` constant with
  the `FileExists::Replace` enum in the report commands (deprecated in
  Drupal 10.3, removed in Drupal 12). No behavior change.

## 1.0.0

### Added

- Initial release of the Drupal 10/11 test suite, with every check exposed
  as a `drush utest:*` command and aggregated into one unified report. The suite
  groups its checks into four areas: Accessibility, Code Quality, Security, and
  Functional / Regression.
- **Orchestration & commands:** `drush utest:all` runs the full suite (lint →
  PHPUnit → accessibility lanes → report render) in order; `utest:lint` runs all
  code-quality engines in one pass (with `--module` / `--theme` narrowing);
  setup commands `utest:js-install`, `utest:browsers`, and `utest:check-config`
  (PASS / WARN / FAIL pre-flight); and `utest:report-render` to refresh the
  unified report after a single-lane run.
- **Accessibility lanes:** Siteimprove Alfa (key pages + full-site sitemap walk),
  axe-core (key pages + full-site), optional axe Developer Hub watcher,
  pa11y, reflow at 320 px (WCAG 2.1 SC 1.4.10), and meta-viewport zoom-blocking
  check (WCAG 2.0 SC 1.4.4). These lanes crawl public-facing pages reachable
  without logging in; pages behind a login are not covered in this version.
- **Accessibility profiles & gating:** selectable `strict` / `standard` /
  `comprehensive` / `custom` profiles (`comprehensive` is the CI default for
  full visibility) plus severity filtering; merge gating blocks on
  `critical` + `serious` only.
- **Code-quality lanes:** PHPCS (Drupal + DrupalPractice), PHPStan (baseline-managed),
  ESLint (Drupal Core config), cspell, TwigCS + HTMLHint, Stylelint
  (+ `stylelint-plugin-a11y`), yaml-lint, editorconfig-checker, markdownlint-cli2,
  and actionlint (+ shellcheck), orchestrated in one pass via `drush utest:lint`.
- **Compatibility / hygiene lanes:** deprecation + next-major readiness
  (`@deprecated` usage, `core_version_requirement`), reference resolution
  (library assets, `attach_library()` refs, Twig asset paths), config-install
  hygiene (no `uuid` / `_core` in shipped config), and permission baseline
  (security-sensitive permissions declare `restrict access: true`).
- **Functional / regression lane:** custom-module PHPUnit (Unit + Kernel) via
  `drush utest:phpunit` over `web/modules/custom` + `web/profiles/custom` test
  classes; core and contrib are never run. Report-only and fail-soft: skips
  when dev dependencies are absent, runs Unit-only without `pdo_sqlite`, and
  runs the same way in CI via `node tests/phpunit/run.js` (no Drupal bootstrap).
- **Security lanes:** `composer validate --strict` (composer.json schema +
  lock drift), `composer audit` (known CVEs in PHP dependencies), gitleaks
  committed-secret scanning, and Dependabot (grouped weekly/monthly dependency
  PRs, configured in `.github/dependabot.yml`).
- **Unified report:** aggregates every engine into one filterable view (Rules /
  Impact / Severity chips, collapsible groups, per-finding accordions), links to
  per-tool detail reports, and shows friendly Alfa rule titles resolved in-process
  from the official `@siteimprove/alfa-rules` SDK, with no network calls or API key.
- **Portability & configuration:** three-layer custom-code path discovery
  (`composer.json` installer-paths → `custom-paths.json` → `*.info.yml`
  autodiscovery), per-site cspell additions via `site-words.txt`, and graceful
  degradation: a missing tool skips only its own lane with a warning while the
  rest of the run continues. Contrib, core, `vendor`, and `node_modules` are
  never scanned.
- **Example CI integration:** ready-to-copy pipelines for GitHub Actions, GitLab
  CI, and CircleCI, plus a full Pantheon multidev reference, under
  `examples/ci/`. CI is optional and host-agnostic: it runs the lanes directly
  against a reachable site URL (`drush utest:*` is the local entry point).
