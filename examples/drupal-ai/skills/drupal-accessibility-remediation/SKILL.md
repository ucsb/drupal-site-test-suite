---
name: drupal-accessibility-remediation
description: Fix accessibility (WCAG) findings in the site's own custom code on a Drupal 10 or 11 site that runs the site test suite, then re-verify. Consumes the audit (envelope or enrichment delta) from drupal-accessibility-audit, traces each page finding (CSS selector, Alfa XPath or reflow URL) to the custom Twig template, theme SCSS/CSS, content or config behind it, summarizes the issues with a recommended fix for each, asks before writing, dry-runs, and applies only approved changes; legally required (WCAG 2.0/2.1 A/AA) first. Common code from a shared upstream is reported for its maintainers, not edited, on downstream sites. Working tree only; never commits or pushes. Use for "fix the accessibility issues", "remediate the WCAG/axe/pa11y findings".
metadata:
  version: "2026.12.18"
---

# Drupal Accessibility Remediation

Fixes accessibility findings in a Drupal site's **own custom code**, then re-verifies. `drupal-accessibility-audit`
decides what's wrong, its tier and who owns it; this skill traces each finding to source, recommends a fix, **asks**,
and applies only what the developer approves, in the working tree. It never commits or pushes. Tested with suite
1.4.0.

Accessibility findings are page-located (URL + selector), and most fixes need judgment (alt text, ARIA, contrast), so
this skill is **guided**, not batch-automated.

## Guardrails (read before doing anything)

Follow `remediation-safety.md` in `cms-fix-reference`. In short:

1. **Never commit, push, stash, restore or reset.** Working tree only. Changes stay uncommitted for the developer.
2. **Summarize, recommend, then ask.** No file is written before the developer approves that fix or batch.
3. **Site code only.** Skip `upstream`, `third-party`, `generated` locations. **Common code** (custom code from the
   shared upstream) on a downstream site: don't edit; tell the developer the upstream's maintainers fix it and offer an
   issue text. In the upstream repository itself, common code is fixable like site code. `content` findings go to the
   content owner, with the exact change.
4. **Usable evidence only.** No fixes from incomplete or stale lanes, and none when the site's suite is older than the
   latest (the audit says so): recommend updating the suite and re-auditing first.
5. **Never edit compiled or vendored files.** A `.css` with a `.css.map` sibling, `dist/`, `build/`, `*.min.*`,
   vendored libraries: fix the `.scss` source and say how to rebuild. Never edit the suite's own files (`tests/**`,
   `.github/**`, the suite's Drush command) on a downstream site.
6. **Dry runs never touch the user's work.** Show diffs from a scratch copy; never apply-then-`git restore`. If a file
   already has uncommitted changes, name it and ask first.
7. **Native HTML before ARIA; tokens, not new colors; keep meaning.** Patterns in `a11y-fix-patterns.md`.
8. **Never claim the result is "accessible" or "compliant".** End with the human-testing requirement.

## Prerequisites

- The audit from `drupal-accessibility-audit`: the enriched envelope, or the original lane files plus the enrichment
  delta. If you have neither, run the audit first.
- A writable working tree of the site, a reachable `BASE_URL`, and `drush` for `drush cr` and the re-run.

## When To Use

- Applying fixes after an accessibility audit on a suite site.
- "Fix the accessibility / WCAG / axe / pa11y issues" in one module or theme, or in all site code.

For seeing the issues, use `drupal-accessibility-audit`. For code quality, use `drupal-code-quality-remediation`.

## Read these first

Load the **`cms-fix-reference`** skill: the shared contract and fix guidance, written once for this skill and the `cms-*` skills. If your runtime can't load a skill by name, read the files directly (skills are installed side by side):

- `../cms-fix-reference/information/finding-format.md`: the envelope, `fix`, `attribution`, `owner` and the enrichment delta. **Required.**
- `../cms-fix-reference/information/severity-levels.md`: severity and gating. **Required.**
- `../cms-fix-reference/information/a11y-fix-patterns.md`: fix patterns per issue and source tracing. **Required.**
- `../cms-fix-reference/information/ownership-and-scope.md`: what may be edited. **Required.**
- `../cms-fix-reference/information/remediation-safety.md`: ask before fixing, dry runs, verification outcomes. **Required.**

## Pipeline

```text
[audit envelope or lane files + enrichment delta]
        ↓
  [merge + check]   → delta merged (stop if generated_at differs); stale/incomplete/old-suite → audit only
        ↓
  [scope filter]    → site code in scope; common, upstream, third-party, content listed separately
        ↓
  [prioritize]      → legal (A/AA) → recommended (2.2) → aspirational; needs-review last
        ↓
  [source-map]      → selector / XPath / URL → Twig, SCSS, content, config
        ↓
  [summary + ask]   → issues, recommended fix, files, confidence → developer approves
        ↓
  [dry run → apply] → scratch-copy diff → working tree only
        ↓
  [re-verify]       → drush cr (+ asset build) → re-run affected lanes → outcomes per location
        ↓
  [report]          → fixed · remaining · common code · out of our code · human testing · uncommitted
```

## Step 1: Load the audit and filter

1. If you got a delta, re-read the lane files at its `report_path` and merge it; stop if `generated_at` differs.
2. Check the audit's coverage banner: if the suite is behind the latest, or the lanes you'd fix from are incomplete or
   stale, stop here and say what to re-run.
3. Keep locations with `attribution: custom` and `owner: site` (or any custom code when working in the upstream
   repository). `owner: null`: ask the developer once which custom code is common, then continue.
4. **Single target:** keep only locations whose source traces into the named module or theme. If scope is unclear,
   ask once.
5. Order by tier, then severity.

## Step 2: Trace each finding to source

Use `a11y-fix-patterns.md` "Tracing a page finding to source":

- **CSS selector** (axe, pa11y): search custom themes and modules for its classes and IDs.
- **XPath** (Alfa, `/html[1]/body[1]/…`): use the snippet's classes, IDs or text; if needed, open the page and
  resolve the node.
- **URL only** (reflow): the whole page overflows at 320 px. Find the widest element (tables, embeds, fixed widths)
  in the theme's layout CSS and the page's components.
- Template: Twig debug comments name it; otherwise use the theme-hook suggestion order (`html.html.twig` for `<head>`
  and viewport, `page.html.twig` for regions and skip links, `node--*`, `field--*`, `block--*`, `views-view-*`,
  `paragraph--*`, single-directory components).
- Markup vs CSS vs content: structure, names and ARIA → Twig; contrast, focus, reflow → SCSS tokens; alt and link
  text typed by editors → content (propose a template fallback too).
- Can't locate custom source → human review. Never guess-edit.

## Step 3: Summarize, recommend and ask

Show the developer, grouped by issue type:

- the pages and the traced file, the criterion and tier;
- the recommended fix (from `a11y-fix-patterns.md`) and its confidence;
- what stays for a person (wording, design, content) and why;
- common-code findings with the issue text for the upstream maintainers;
- content findings with the exact change for the content owner.

Ask which fixes to apply. Default to none. Only the viewport-meta fix in site code is `confidence: high`; everything
else needs a per-fix or per-batch yes.

## Step 4: Dry run, then apply

Write the proposed change to a scratch copy in `$TMPDIR`, show the diff, and on approval apply it to the working tree.
Stay in site code. Don't commit.

## Step 5: Re-verify

1. `<DRUSH> cr`; rebuild theme assets if the theme has a build step (otherwise SCSS edits won't show; tell the
   developer the build command and don't edit the compiled CSS).
2. Re-run the lanes that reported the fixed findings (`utest:axe`, `utest:alfa`, `utest:pa11y`, `utest:reflow`,
   `utest:meta-viewport`) with the same profile, flags and environment the audit used.
3. Check each re-run lane is complete and newer than your edits, then compare by `id` + `location_key`:
   `resolved`, `unchanged`, `regression`, `new-elsewhere`, `incomplete`, `not-verifiable`. A lower count from an
   incomplete or stale lane is not verification.
4. Stop after 2–3 attempts on one finding; move it to human review.

## Step 6: Report

- **Fixed** (verified outcomes), by criterion.
- **Remaining:** each with its suggestion and why it needs a person.
- **Common code:** for the shared upstream's maintainers, with issue text.
- **Out of our code:** upstream, third-party; **content:** for the content owner.
- **HUMAN TESTING REQUIRED:** screen reader (VoiceOver, NVDA), keyboard only (order, visible focus, no traps), 200%
  zoom and 320 px reflow. Never say the site is "accessible" or "compliant".
- **Uncommitted:** changes are in the working tree; review with `git diff` and commit them yourself, separately from
  code-quality fixes.

## Portability note

Plain structured markdown; works in Claude Code, Copilot and Codex. Re-verification can use the
`drupal-accessibility-diagnostic` agent where registered, or `drupal-accessibility-audit/diagnostic.md` inline.
