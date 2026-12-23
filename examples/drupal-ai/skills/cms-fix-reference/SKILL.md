---
name: cms-fix-reference
description: Shared reference for the CMS accessibility and code-quality skills (cms-* and drupal-*); the findings envelope and finding format, severity and gating, WCAG tiers (legal, recommended, aspirational), common-code vs site-code ownership and edit scope, accessibility fix patterns, lint fix heuristics and remediation safety rules. Load it when another audit, remediation or verification skill says to; it runs nothing on its own.
metadata:
  version: "2026.12.18"
---

# cms-fix-reference

The fix guidance written once for both skill sets: the `cms-*` skills (any CMS site without the test suite) and the `drupal-*` test suite skills (Drupal 10/11 sites that run the suite and read its reports). It defines the data every audit produces and every remediation consumes, how findings are tiered and gated, who owns the code a finding points to, and how to fix the common issues safely. It is reference only: it never runs a tool, reads a site or edits a file.

## Prerequisites

- Loaded by another skill: `cms-discovery`, `cms-accessibility-audit`, `cms-accessibility-remediation`, `cms-code-quality-audit`, `cms-code-quality-remediation`, `cms-fix-verification`, or a `drupal-*` audit or remediation skill, agent or prompt.
- When a runtime cannot load a skill by name, read the files directly. Skills are installed side by side, so from another skill folder the path is `../cms-fix-reference/information/<file>.md`.

## When To Use

- Building or reading a findings envelope (any adapter, any CMS, suite report or direct tool run).
- Deciding severity, WCAG tier or whether a finding gates.
- Deciding whether a file may be edited (site code, common code, core, contrib, vendored, compiled, content).
- Proposing an accessibility or code-quality fix, or checking a fix is safe to apply.
- Comparing before and after runs.

## Usage

A calling skill loads this skill, then reads only the files its current step needs:

1. An audit adapter builds the envelope -> `finding-format.md`, `severity-levels.md`.
2. The diagnostic step tiers and attributes findings -> `wcag-tiers.md`, `ownership-and-scope.md`, then fills `fix` from `a11y-fix-patterns.md` or `lint-fix-heuristics.md`.
3. Remediation proposes, asks, applies and re-checks -> `remediation-safety.md`, plus the fix pattern file.

Example: an axe finding `color-contrast` on `/about` with selector `.hero .btn`. `wcag-tiers.md` gives SC 1.4.3 (AA, WCAG 2.0) so it is **legal**; `severity-levels.md` keeps it `serious`; `ownership-and-scope.md` traces `.hero` to a site theme, so `owner: site`; `a11y-fix-patterns.md` says change the colour token, not the single rule, with `confidence: medium`.

## Function Instructions (Load these through Progressive Disclosure)

- Envelope, finding object, locations, ownership fields, IDs, enrichment delta and report tolerances -> information/finding-format.md
- Severity scale, gating, per-engine mapping for direct tool runs and tags -> information/severity-levels.md
- WCAG success criteria by version and level, legal / recommended / aspirational tiers, axe and Alfa lookups, profiles -> information/wcag-tiers.md
- Who owns the code (site, common, upstream, third-party, content), what is never edited, per-CMS paths -> information/ownership-and-scope.md
- Accessibility fix patterns by issue, with source-tracing hints per CMS -> information/a11y-fix-patterns.md
- Code-quality fixability per engine, fixer commands, known false positives -> information/lint-fix-heuristics.md
- Ask-before-fix flow, dry runs, working-tree rules, verification outcomes, human testing -> information/remediation-safety.md

## Development (Load these through Progressive Disclosure)

How to change this reference without breaking either skill set, and what to check -> development/development-instructions.md
