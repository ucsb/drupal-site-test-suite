---
name: drupal-accessibility-audit
description: 'Evaluate and summarize accessibility (WCAG) findings on a Drupal 10 or 11 site that has the site test suite (tests/, drush utest:*); reads the reports of the a11y lanes (axe-core, Siteimprove Alfa, pa11y, reflow at 320px, meta-viewport) from a fresh drush run or existing JSON/HTML reports, merges them, tiers each finding (legally required WCAG 2.0/2.1 A/AA, recommended WCAG 2.2, aspirational AAA/best practice, needs review), labels it site code, common code from a shared upstream, core/contrib, content or third-party, and produces a prioritized audit. Use for "audit accessibility", "what WCAG issues does the site have", "summarize the axe/pa11y/Alfa report". Read-only; hand off to drupal-accessibility-remediation to fix. Never claims full conformance.'
metadata:
  version: "2026.12.18"
---

# Drupal Accessibility Audit

Evaluates a Drupal site for accessibility (WCAG) issues from the site test suite's reports and produces a grouped,
prioritized, tiered audit. It is **read-only**: it never edits source and never claims the site is "accessible";
automated tools check only a fraction of WCAG. Fixing is `drupal-accessibility-remediation`; full assurance still
needs human testing.

Tested with suite **1.4.0**; reads reports from suite 1.2.0 and later, with the version notes below.

You are the **router**: (0) start the run, (1) resolve where the findings come from, (2) pick the adapter, (3) hand
the aggregated envelope to the diagnostic, then (4) present the audit and stop.

## Prerequisites

- A Drupal 10/11 site **reachable over HTTP** with a `BASE_URL` (a11y engines test rendered pages) and a `sitemap.xml`.
- For a fresh run: the site test suite (`tests/package.json`) and a working `drush` (probe in `adapters/adapter-drush.md`).
- The shared reference loaded (below).

## When To Use

- Auditing or summarizing accessibility (WCAG) results on a Drupal site that runs the test suite.
- Triaging an existing axe, Alfa, pa11y, reflow or meta-viewport report (local, CI artifact or hosted).
- Producing a read-only compliance picture before any change.

For fixes, use **drupal-accessibility-remediation**. For code quality, use the `drupal-code-quality-*` skills.

## Usage

```text
"Audit accessibility on this site"            → Step 0, drush adapter, diagnostic, audit
"Summarize this axe report: <path or URL>"    → json or html adapter, diagnostic, audit
"Accessibility issues in theme <name> only"   → same, filtered to that theme's source
```

## The pipeline

```text
[start of run: suite present? check-config, suite version, fresh reports?]
        ↓
[input: drush a11y lanes | existing JSON | hosted HTML report | no suite: direct engines]
        ↓
  [input adapter]   → ONE aggregated findings envelope (cms-fix-reference: finding-format.md)
        ↓
  [diagnostic: drupal-accessibility-diagnostic agent, or diagnostic.md inline]
        → grouped, tiered, attributed (site / common / upstream / content / third-party), prioritized audit
        ↓
  [present audit] ── hand off to drupal-accessibility-remediation to fix
```

## Read these first

Load the **`cms-fix-reference`** skill: the shared contract and fix guidance, written once for this skill and the `cms-*` skills. If your runtime can't load a skill by name, read the files directly (skills are installed side by side):

- `../cms-fix-reference/information/finding-format.md`: the normalized finding + envelope. **Required.**
- `../cms-fix-reference/information/severity-levels.md`: severity, gating, per-engine mapping. **Required.**
- `../cms-fix-reference/information/wcag-tiers.md`: WCAG tiers (legal, recommended, aspirational, needs-review), axe and Alfa lookups, profiles. **Required.**
- `../cms-fix-reference/information/ownership-and-scope.md`: attribution, common code vs site code, what is out of scope. **Required.**

The site's own `tests/README.md` (and `tests/README_cheatsheet.md`, `tests/accessibility/config/README.md`) is the
authoritative reference for that suite version's commands and report locations; defer to it for detail.

## Step 0: Start of run

1. **Is the suite there?** Look for `tests/package.json`.
   - **No suite:** offer two paths and let the developer choose: (a) install the suite from the shared upstream and
     run it (full, CI-equivalent coverage; recommended), or (b) audit **directly** without a suite report:
     `adapters/adapter-folder.md`, with its coverage limits stated.
2. **Suite version.** Read `version` from `tests/package.json` (else the top entry of `tests/CHANGELOG.md`). These
   skills were tested with 1.4.0. If the developer has the shared upstream checked out or names its version, compare
   with that; otherwise compare with 1.4.0.
   - **Older than the latest:** say so, recommend syncing `tests/` from the upstream and re-running. Continue the audit
     with the version notes below, but **offer no fixes** until the suite is updated: old reports can point at the
     wrong files (compiled CSS, removed rules).
   - **Newer than 1.4.0:** continue; say the skills were tested with 1.4.0 and unknown fields are passed through.
3. **Preflight first.** Before running any lane, run `drush utest:check-config --base-url=<BASE_URL>`. Show every FAIL
   with its fix hint (Node version, `tests/node_modules` missing → `drush utest:js-install`, Playwright browsers →
   `drush utest:browsers`, TLS trust → `NODE_EXTRA_CA_CERTS`, BASE_URL, sitemap, `A11Y_*` and `UTEST_CUSTOM_*`
   values). If tooling is missing, offer: (a) set it up with those commands and the README setup sections
   (recommended), or (b) the direct path (`adapters/adapter-folder.md`).
4. **Fresh reports?** If the lanes already ran for the current code (`generated_at` newer than the last change you're
   auditing) and every lane completed, read them instead of re-running. A stale or incomplete lane is re-run, never
   reported as a result.

### Suite version notes

| Suite | What differs in the reports |
| --- | --- |
| 1.4.0 | Main target. Alfa honors the profile; SIA-R3 and SIA-R83 removed |
| 1.3.0 | Alfa ignores the profile (AAA and 2.2 findings in any profile); SIA-R3 (4.1.1) present; the `browser` lane exists; a lane can be INCOMPLETE with no file (pa11y "Sitemap not accessible") |
| 1.2.0 | As 1.3.0, without the `browser` and `deps` lanes and without the freshness rule |

## Profiles: what ran vs what a finding is

- The **profile** says what a lane tested. Presets: `strict`, `standard`, `comprehensive` (the local default),
  `custom`. The suite's **CI runs `custom`** with tags `wcag2a,wcag2aa,wcag21a,wcag21aa,best-practice` and severity
  levels `critical,serious`: no AAA, no WCAG 2.2.
- The **tier** says what a finding is, from its own criterion (`wcag-tiers.md`): **legal** (WCAG 2.0/2.1 A/AA),
  **recommended** (new in 2.2), **aspirational** (AAA, best practice), **needs-review**. Only legal findings at the
  gate severities gate.
- To match CI locally, see `adapters/adapter-drush.md` Step 3: the flags and the environment variables are both needed,
  because pa11y reads only the environment and Alfa/axe read only the flags.
- Say which profile (or pa11y standard) each lane ran, per lane.

## Scope

Pages are always crawled site-wide. The audit reports all findings, attributed to who can fix them:

- **Site code:** custom modules and themes this site added. Fixable here.
- **Common code:** custom code that comes from a shared upstream and is synced into this site. Reported as custom;
  fixed by the upstream's maintainers, not on this site. How to tell: `ownership-and-scope.md` (declared list, else
  ask once). In the upstream repository itself, common code is fixable like site code.
- **Upstream** (core, contrib), **content** (editor-entered), **third-party** (embeds): reported, out of our code.

**Single target.** If the caller names one module or theme, run normally, then keep only findings whose source traces
into that target, and say pages were crawled site-wide. If the scope is unclear, ask once.

## Step 1: Resolve the input source

| If the user… | Adapter | Read |
| --- | --- | --- |
| has the suite, a reachable site and `drush`, wants a fresh run or the local reports | drush | `adapters/adapter-drush.md` |
| gives existing a11y JSON (local files or a CI artifact) | json | `adapters/adapter-json.md` |
| gives a hosted HTML report URL | html | `adapters/adapter-html.md` |
| has a reachable site but **no** suite | folder | `adapters/adapter-folder.md` |

## Step 2: Get normalized findings

The adapter produces **one aggregated envelope** merging every a11y lane read. Sanity-check `coverage` before moving on:

- Lane status comes from the suite (`utest:all` lane table or `test-reports/index.html`), not from whether a file
  exists. A missing or stale file is "incomplete / unknown", never clean.
- Lanes report all four severities; `profile.severity_levels` is the gate set, not a reporting filter.
- Pages per lane differ (`--max-pages` defaults to 50; pa11y has no cap). Report coverage per lane.
- Point to the **`browser`** lane: it gates the build and its specs can include axe checks on custom components. List
  its failed specs under "also blocking" (they are read by `drupal-ready`, not merged into this envelope).
- Point to **file-located accessibility findings in lint** (stylelint `a11y/*`, htmlhint `alt-require`, markdownlint
  MD059): list them as "accessibility defects found by the linter", with file and line.

## Step 3: Diagnose

Dispatch to the **`drupal-accessibility-diagnostic`** agent (registered, read-only). On a runtime without registered
subagents (Copilot, Codex), follow this skill's `diagnostic.md` inline: same logic. Large envelopes come back as an
enrichment delta (`finding-format.md`), which remediation merges.

## Step 4: Present and hand off

Present: the start-of-run results (suite version, preflight), coverage per lane and profile caveats, totals by tier,
severity and disability, the gating verdict, top legal issues with attribution, common-code findings for the upstream
maintainers, and what's out of our code. Then **stop**: this skill changes nothing.

To fix, invoke **drupal-accessibility-remediation** with the envelope (and delta). Always remind the user: a passing
automated run is **not** proof of accessibility; **human testing** (screen reader, keyboard only, 200% zoom, 320 px
reflow) is still required.

## Portability note

Plain structured markdown. The diagnose step dispatches to the `drupal-accessibility-diagnostic` subagent where
registered (Claude Code, Copilot); elsewhere (Codex) follow `diagnostic.md` inline.
