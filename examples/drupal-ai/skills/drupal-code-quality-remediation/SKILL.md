---
name: drupal-code-quality-remediation
description: Apply safe fixes to code-quality / lint findings in the site's own custom code on a Drupal 10 or 11 site that runs the site test suite, then re-verify. Consumes the audit (envelope or enrichment delta) from drupal-code-quality-audit, summarizes the issues with a recommended fix for each, asks before writing, dry-runs on a scratch copy, and applies only approved high-confidence mechanical fixes (phpcbf, eslint --fix, stylelint --fix, markdownlint --fix, editorconfig) with the suite's own configurations; PHPStan, logic, security, deprecations and dependency findings go to human review. Common code from a shared upstream is reported for its maintainers, not edited, on downstream sites. Working tree only; never commits or pushes. Use for "fix the lint errors", "apply the safe coding-standards fixes".
metadata:
  version: "2026.12.18"
---

# Drupal Code-Quality Remediation

Fixes code-quality findings in a Drupal site's **own custom code**, then re-verifies. `drupal-code-quality-audit`
decides what's wrong, who owns it and what is safe; this skill summarizes, **asks**, dry-runs and applies only what the
developer approves, in the working tree. It never commits or pushes. Tested with suite 1.4.0.

## Guardrails (read before doing anything)

Follow `remediation-safety.md` in `cms-fix-reference`. In short:

1. **Never commit, push, stash, restore or reset.** Working tree only. Changes stay uncommitted for the developer.
2. **Summarize, recommend, then ask.** No file is written before the developer approves that batch or fix.
3. **Auto-apply only `autofixable: true` + `confidence: high`**, and only after the developer approves the batch.
   Everything else (PHPStan, logic, security, deprecations, dependency updates, `medium`/`low`, `manual`) is proposed
   for human review.
4. **Site code only.** On a downstream site, **common code** (custom code from the shared upstream, including the
   suite's own `tests/**`, its Drush command, `.github/scripts/**`, `.github/workflows/**`) is not edited: tell the
   developer the upstream's maintainers fix it and offer an issue text. In the upstream repository itself it is fixable.
   Never edit core, contrib, `vendor/`, `node_modules/`.
5. **Never edit generated or ignored files.** Compiled CSS (a `.css.map` sibling), `dist/`, `build/`, `*.min.*`,
   vendored JS (ESLint "file ignored" findings), git-ignored paths: fix the source (`.scss`) or nothing.
6. **Usable evidence only.** No fixes from a stale or incomplete report, or when the site's suite is older than the
   latest (the audit says so): recommend updating the suite and re-auditing first.
7. **Dry runs never touch the user's work.** Use the tool's preview or a scratch copy in `$TMPDIR`. **Never**
   apply-then-`git restore`/`git checkout --`: that discards the developer's own uncommitted edits. If a file to fix
   already has uncommitted changes, name it and ask first.
8. **Fix the code, don't silence the check.** No baselines, ignores, inline suppressions or weaker configs unless the
   developer explicitly asks.
9. **Behavior-preserving only.** A fix that could change behavior is not high confidence.

## Prerequisites

- The audit from `drupal-code-quality-audit`: the enriched envelope, or the original report plus the enrichment
  delta. Without it, run the audit first; fixability is the diagnostic's decision.
- A writable working tree of the site, with the site test suite (its configs are used by the fixers).

## When To Use

- Applying safe fixes after a code-quality audit on a suite site.
- "Fix the lint errors / coding-standards issues" in one module or theme, or in all site code.

For seeing the issues, use `drupal-code-quality-audit`. For accessibility, `drupal-accessibility-remediation`.

## Read these first

Load the **`cms-fix-reference`** skill: the shared contract and fix guidance, written once for this skill and the `cms-*` skills. If your runtime can't load a skill by name, read the files directly (skills are installed side by side):

- `../cms-fix-reference/information/finding-format.md`: the envelope, `fix` block, ownership fields and enrichment delta. **Required.**
- `../cms-fix-reference/information/severity-levels.md`: severity + gating. **Required.**
- `../cms-fix-reference/information/lint-fix-heuristics.md`: fixer commands and configurations. **Required.**
- `../cms-fix-reference/information/ownership-and-scope.md`: what may be edited. **Required.**
- `../cms-fix-reference/information/remediation-safety.md`: ask before fixing, dry runs, verification outcomes. **Required.**

## Pipeline

```text
[audit envelope or report + enrichment delta]
        ↓
  [merge + check]  → delta merged (stop if generated_at differs); stale / old suite → audit only
        ↓
  [partition]      → auto-fix set · review set · common code · set aside · dependencies
        ↓
  [summary + ask]  → issues, recommended fixes, files, strategies → developer approves
        ↓
  [dry run]        → tool preview or scratch copy → diffs
        ↓
  [apply]          → fixers with the suite configs, working tree only, site code only
        ↓
  [re-verify]      → same-scope utest:lint → fresh report → outcomes per location
        ↓
  [report]         → fixed · review items · common code · uncommitted
```

## Step 1: Load the audit and check it

1. If you got a delta, re-read the report at its `report_path` and merge; stop if `generated_at` differs.
2. Check the coverage banner: suite behind the latest, stale or incomplete report → stop and say what to re-run.
3. Note the scope the audit used (all custom code or targets, and the report file). Fix only inside that scope; if the
   developer named a different target, ask once.

## Step 2: Partition

- **Auto-fix set:** `autofixable: true` + `confidence: high`, locations with `owner: site` (or any custom code in the
  upstream repository), not set aside.
- **Review set:** everything else in site code, with `suggestion`.
- **Common code** (`owner: common`, `strategy: upstream-report`): for the upstream maintainers.
- **Set aside:** not linted, false positives, generated, git-ignored, unresolved paths: list, never fix.
- **Dependencies:** advisories; propose updates only.
- `owner: null`: ask once which custom code is common, then partition.

## Step 3: Summarize, recommend and ask

Show, grouped by strategy and file: what each fix changes, how many locations, the confidence, and what stays for
review and why. List common-code findings with issue text. Ask which batches to apply (for example "apply phpcbf and
markdownlint, hold stylelint"). Default to none.

## Step 4: Dry run

Produce diffs without touching the working tree:

- `phpcs --standard=<config> --report=diff <files>`; `eslint --fix-dry-run --format json <files>`.
- stylelint, markdownlint, editorconfig: copy the files to `$TMPDIR`, run the fixer on the copies, diff against the
  originals.

Show the diffs grouped by file and strategy.

## Step 5: Apply (working tree only)

Run the approved fixers **with the suite's configurations**, on the approved files only:

| Fixer | Configuration |
| --- | --- |
| `vendor/bin/phpcbf` | `tests/code-quality/static-analysis/phpcs.xml.dist` |
| `eslint --fix` | `tests/code-quality/linting/eslint.config.js` (flat config) |
| `stylelint --fix` | `tests/code-quality/linting/.stylelintrc.json` (on `.scss` sources, not compiled CSS) |
| `markdownlint --fix` | `tests/code-quality/linting/.markdownlint.json` |
| cspell words | add to `tests/code-quality/spelling/.cspell/site-words.txt` (sorted, one per line); never `upstream-words.txt`. Tell the developer the file may need `git add -f` |

Run Node tools from `tests/` (its `node_modules`). Stay in site code. Don't commit.

## Step 6: Re-verify

Re-run the lint lane with the **same scope** as the audit (`drush utest:lint` with the same flags, or
`--ignore-scope`), read the matching report (`lint/` or `scoped/lint/custom/lint/`), check its `generated_at` is newer
than your edits, then compare by `id` + `location_key`: `resolved`, `unchanged`, `regression`, `new-elsewhere`,
`incomplete`. A fix that introduces a finding is reverted by re-applying the original content from your scratch copy
(not `git restore`). Stop after 2–3 passes on one rule and move it to review.

## Step 7: Report

- **Fixed:** by strategy and engine, with verified outcomes.
- **Needs human review:** grouped, with suggestions and why they weren't automatic.
- **Common code:** for the shared upstream's maintainers, with issue text.
- **Dependencies:** advisories and proposed updates (report-only).
- **Verification caveat:** a clean lint run doesn't prove behavior is unchanged; recommend `drush utest:phpunit` and
  exercising the affected features.
- **Uncommitted:** changes are in the working tree; review with `git diff` and commit them yourself, separately from
  accessibility fixes.

## Scope note: lint only

Acts only on `suite: "linting"`. Accessibility is `drupal-accessibility-remediation`; failing PHPUnit tests are
behavior bugs, not mechanical fixes.

## Portability note

Plain structured markdown; works in Claude Code, Copilot and Codex. Re-verification can use the
`drupal-code-quality-diagnostic` agent where registered, or `drupal-code-quality-audit/diagnostic.md` inline.
