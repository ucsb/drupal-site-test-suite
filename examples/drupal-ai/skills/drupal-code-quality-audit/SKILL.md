---
name: drupal-code-quality-audit
description: 'Evaluate and summarize code-quality / static-analysis findings on the custom code of a Drupal 10 or 11 site that has the site test suite (tests/, drush utest:lint); PHPCS, PHPStan, deprecations, ESLint, stylelint, Twig (twigcs, htmlhint), YAML, cspell, composer, markdownlint, actionlint, editorconfig and the suite''s config, permissions and references checks. Read-only: it reads the lint lane''s report (fresh drush run, scoped run, existing JSON or hosted HTML), or runs the tools directly when the suite is missing, then dedups, labels site code vs common code from a shared upstream, and prioritizes into an advisory audit split into auto-fixable and human-review sets. Use for "audit the lint results", "what coding-standards issues does my custom module have", "summarize the static-analysis report". Hand off to drupal-code-quality-remediation to fix.'
metadata:
  version: "2026.12.18"
---

# Drupal Code-Quality Audit

Evaluates the **custom code** of a Drupal project for code-quality and static-analysis issues from the site test
suite's lint lane, and produces a grouped, prioritized **audit**: what's wrong, how much, who owns it and what it
would take to fix. It is **read-only**. Fixing is `drupal-code-quality-remediation`.

Tested with suite **1.4.0**; reads reports from 1.2.0 and later, with the version notes below. **Lint is advisory:**
the suite never blocks a merge on lint, and neither does this audit.

You are the **router**: (0) start the run, (1) pick the adapter, (2) hand the envelope to the diagnostic, (3) present
the audit and stop.

## Prerequisites

- A Drupal 10/11 checkout with the site test suite (`tests/package.json`), or an existing lint report (JSON or HTML).
- For a fresh run: a working `drush` (probe in `adapters/adapter-drush.md`).
- The shared reference loaded (below).

## When To Use

- Auditing or summarizing lint and static-analysis results on a Drupal site.
- Checking one custom module, theme or profile.
- Triaging a CI artifact or hosted report.
- A site without the suite whose custom code still needs checking (direct path).

For fixes, use **drupal-code-quality-remediation**. For accessibility, use the `drupal-accessibility-*` skills.

## Usage

```text
"Audit code quality"                          → Step 0, utest:lint, diagnostic, audit
"Lint issues in module <name>"                → scoped utest:lint, scoped report, target filter
"Triage this lint report: <path or URL>"      → json or html adapter, diagnostic, audit
```

## The pipeline

```text
[start of run: suite present? check-config, suite version, fresh report?]
        ↓
[input: drush utest:lint (all or scoped) | JSON | HTML URL | no suite: tools run directly]
        ↓
  [input adapter]      → findings envelope (cms-fix-reference: finding-format.md)
        ↓
  [diagnostic]         → deduped, attributed, fix-enriched, prioritized audit (read-only)
        ↓
  [present audit] ──── hand off to drupal-code-quality-remediation
```

## Read these first

Load the **`cms-fix-reference`** skill: the shared contract and fix guidance, written once for this skill and the `cms-*` skills. If your runtime can't load a skill by name, read the files directly (skills are installed side by side):

- `../cms-fix-reference/information/finding-format.md`: the normalized finding schema + envelope. Aligned to the project's own emitted contract. **Required.**
- `../cms-fix-reference/information/severity-levels.md`: severity (4 levels) + impact taxonomy + per-engine mapping. **Required.**
- `../cms-fix-reference/information/lint-fix-heuristics.md`: fixability per engine and known false positives. **Required.**
- `../cms-fix-reference/information/ownership-and-scope.md`: attribution, common code vs site code, what is out of scope. **Required.**

The site's own `tests/README.md` (and `tests/README_cheatsheet.md`) is the authoritative reference for that suite
version's commands, scope model and report locations.

## Step 0: Start of run

1. **Is the suite there?** Look for `tests/package.json`. **No suite:** offer (a) installing the suite from the shared
   upstream and running it (recommended: CI-equivalent engines and configs), or (b) the direct path
   (`adapters/adapter-folder.md`) with its coverage limits stated.
2. **Suite version.** Read `version` from `tests/package.json` (else `tests/CHANGELOG.md`). Compare with the shared
   upstream's version when the developer has it, else with 1.4.0. **Older:** say so, recommend syncing `tests/` and
   re-running; continue the audit with the version notes, but **offer no fixes** until the suite is updated (1.3.0
   lints compiled CSS, so fixes would target build output). **Newer than 1.4.0:** continue; unknown fields pass through.
3. **Preflight first:** `drush utest:check-config`. Show each FAIL with its fix hint (`utest:js-install`,
   `utest:browsers`, Node version, `UTEST_CUSTOM_*` names). It also prints every path the lint lane scans: keep that
   list for the coverage banner. Missing tooling: offer setup (recommended) or the direct path.
4. **Fresh report?** If `lint/test-suite-findings.json` (or the scoped file, Scope below) is newer than the last change
   under audit and the lane finished, read it instead of re-running. Older → re-run; never report a stale file.

### Suite version notes

| Suite | What differs in the lint report |
| --- | --- |
| 1.4.0 | Main target. Compiled CSS (with `.css.map`), `bootstrap/`, `build/`, `dist/`, `*.min.js` and the jQuery plugins in `eslint.config.js` are not scanned. ESLint flat config, stylelint 18, markdownlint 0.42 |
| 1.3.0 | Lints compiled CSS next to `scss/` (thousands of stylelint findings, incl. `no-descending-specificity`); can emit malformed paths `scripts/ (custom code)/…` |
| 1.2.0 | Before the scoped-report folder and the freshness rule; engine set may differ: read `tool` |

## Scope: all custom code, labeled by owner

- **Scanned (by the suite):** custom modules, themes and profiles (from `composer.json` `installer-paths`, the
  `custom-paths.json` overrides and `*.info.yml` discovery, including grouping folders such as
  `modules/custom/<group>/<module>`), plus the extras in `tests/code-quality/config/custom-paths.json`: custom Drush
  commands (`drush/Commands/**`), `scripts/**/*.php`, `.github/scripts/**/*.js`, `.github/workflows/**`,
  `.github/actions/**/action.yml`, repository Markdown, other CSS, minus its `exclude` list.
- **Labeled:** each location is **site code**, **common code** (custom code from the shared upstream, reported for its
  maintainers) or set aside (`generated`, `git-ignored`, `not-linted`). The suite's own files (`tests/**`, its Drush
  command, `.github/scripts/**`, `.github/workflows/**`) are common code on a downstream site. See
  `ownership-and-scope.md`.
- **Never in scope:** core, contrib, `vendor/`, `node_modules/`, libraries.

**Single target.** `drush utest:lint --modules=<a,b>` / `--themes=` / `--profiles=` (or `UTEST_CUSTOM_MODULES`,
`UTEST_CUSTOM_THEMES`, `UTEST_CUSTOM_PROFILES` in the environment). A scoped run writes
`test-reports/scoped/lint/custom/lint/test-suite-findings.json` and leaves `lint/` untouched: read the scoped file.
Repository-wide engines (markdownlint, cspell, composer, editorconfig) still report the whole repository in a scoped
run, so **filter locations to the target path** and list the rest as "repository-level". If the scope is unclear, ask
once.

**Watch the environment:** if `UTEST_CUSTOM_*` is set in the shell, a plain `utest:lint` is silently scoped. Precedence:
flags > environment > all; `--ignore-scope` forces all custom code; `utest:all` always ignores the environment scope.
Say which scope ran.

## Step 1: Resolve the input source

| If the user… | Adapter | Read |
| --- | --- | --- |
| has the suite and `drush`, wants a fresh or local run (all or scoped) | drush | `adapters/adapter-drush.md` |
| has **no** suite (run tools directly) | folder | `adapters/adapter-folder.md` |
| gives a JSON report (suite file, CI artifact, raw tool JSON, SARIF) | json | `adapters/adapter-json.md` |
| gives a hosted HTML report URL | html | `adapters/adapter-html.md` |

## Step 2: Get normalized findings

Check `coverage` before going on: engines skipped or crashed (`lane_errors`) are unknown, not clean. Secret scanning
(gitleaks) is **not** part of `utest:lint`: say "secret scanning not performed" unless a gitleaks report was read.

## Step 3: Diagnose

Dispatch to the **`drupal-code-quality-diagnostic`** agent (registered, read-only). On a runtime without registered
subagents (Copilot, Codex), follow this skill's `diagnostic.md` inline. Large envelopes come back as an enrichment
delta, which remediation merges.

## Step 4: Present and hand off

Present: start-of-run results, coverage and scope, totals, the advisory verdict, top issues in site code, the
auto-fixable set (by strategy) and the review set, common-code findings for the upstream maintainers, dependency
advisories (once, as their own section), and accessibility defects the linter found (tagged `a11y`). Then **stop**.
To act, invoke **drupal-code-quality-remediation** with the envelope (and delta).

## Portability note

Plain structured markdown. The diagnose step dispatches to the `drupal-code-quality-diagnostic` subagent where
registered (Claude Code, Copilot); elsewhere (Codex) follow `diagnostic.md` inline.
