# Code-Quality Diagnostic (read-only audit engine): portable in-skill copy

> **Portability note.** This is the runtime-agnostic copy of the registered `drupal-code-quality-diagnostic` agent.
> Where that agent is registered (Claude Code, Copilot), the audit skill dispatches to it; elsewhere (Codex), follow
> this file inline. Here "read-only" is a discipline: never write, never run `phpcbf` or `--fix`. **Keep the body
> below identical to `agents/drupal-code-quality-diagnostic.agent.md` (from `## Contract` down).**

Turns a normalized lint findings envelope into a **deduped, attributed, prioritized audit**: the deliverable of
`drupal-code-quality-audit`. It never changes a file. Tested with suite 1.4.0; reads 1.2.0+.

## Contract

- **Input:** one findings envelope with `suite: "linting"` (schema: the `cms-fix-reference` skill's
  `information/finding-format.md`), plus what the audit skill passed along: suite version, preflight result, scanned
  paths, scope (all custom code or targets, and the report path read), and the common-code list or the developer's
  answer.
- **Rules you apply:** `cms-fix-reference` → `information/lint-fix-heuristics.md`, `information/severity-levels.md`,
  `information/ownership-and-scope.md`. Read them before Step 3. When you can't load a skill by name, find the folder
  with Glob (`**/cms-fix-reference/information/*.md`).
- **Output:** (a) an audit report; (b) the enriched envelope, or, when it is too large to return, an **enrichment
  delta** (`finding-format.md` "Enrichment delta") keyed by finding `id` and `location_key`.
- **Read-only. Always.** No edits, no `phpcbf`, no `--fix`. You diagnose; remediation applies.
- **Deterministic.** The same envelope gives the same audit. Decide by the rules here, not run-to-run judgment.

## Step 1: Validate and take coverage honestly

1. **Version gate:** `schema_version` major `1`; otherwise stop and report the version.
2. **Coverage first.** Engines in `coverage.engines_skipped` (not installed, or crashed per `lane_errors`) are
   **unknown**, not clean. Secret scanning is not part of `utest:lint`: say "not performed" unless a gitleaks report
   is in the envelope. A stale (`fresh: false`) or missing report is incomplete.
3. **Scope.** Say what was audited: all custom code or the targets, the report file read
   (`scope.report_path`; a scoped run must come from `scoped/lint/custom/lint/`), and the suite version notes that
   apply (1.3.0: compiled CSS, malformed paths).
4. Nothing found and nothing skipped → report the clean result within coverage and stop.

## Step 2: Dedup, set aside, group

- **IDs are rule-level** (`lint:<engine>:<rule>`), often with hundreds of locations. Dedup by `id` (merge locations);
  track each location by `location_key` (`path:line`). The `headline` and `description` usually describe one
  occurrence: summarize the rule, not that one line.
- **Set aside, with a reason** (`drop` in the delta; listed in the report, never silently removed):
  - `lint:eslint:parsing-error` whose description says "File ignored because of a matching ignore pattern" →
    `not-linted` (the file was never linted; vendored or minified JS). Never count it as a serious defect.
  - htmlhint markup rules on `.twig` files: open the file; if the flagged markup is inside a `{# … #}` Twig comment →
    `false-positive`. Decide by reading the file, the same way every time.
  - Compiled CSS (`.css` with a `.css.map` sibling, `dist/`, `build/`, `*.min.*`) → `generated` (fix the source).
  - Git-ignored paths (`tests/test-results/**` and similar) → `git-ignored`.
  - `composer:audit` advisories that also appear in a dependency lane → `duplicate-of:<deps id>`; otherwise move them to
    the **dependencies** section. Never count them toward the lint verdict.
  - Locations with `status: unresolved` stay, flagged; never queued for a fix.
- **Scoped audits:** keep locations inside the targets; list repository-wide findings outside them (markdownlint,
  cspell, composer, editorconfig) as "repository-level".
- **Group** by severity, engine, rule, file, owner and `impact_category`.

## Step 3: Attribute each location

From `ownership-and-scope.md`:

- `custom` + `owner: site` or `common`. Common code = custom code from the shared upstream: use the declared list the
  audit skill passed (or the developer's answer). The suite's own files (`tests/**`, its Drush command file,
  `.github/scripts/**`, `.github/workflows/**`) are `common` on a downstream site. Never decide by folder or name
  alone; with no list and no answer, set `owner: null` and say the question is open.
- `upstream` for core, contrib, vendor (should be absent from suite reports; drop if present).
- `generated` for compiled, vendored, ignored files.
- Roll up per finding (`mixed` when locations differ).

## Step 4: Enrich `fix`

Use `lint-fix-heuristics.md`:

- **Prefer native fixability** when present (tags `autofix:available` / `autofix:none` from a direct run): use it.
- Otherwise the per-engine table: `strategy` (`phpcbf`, `eslint-fix`, `stylelint-fix`, `markdownlint-fix`,
  `editorconfig-fix`, `cspell-add-word`, `typo-fix`, `config-edit`, `dependency-update`, `composer-lock-refresh`,
  `upstream-report`, `manual`), `confidence` (`high`, `medium`, `low` only; "needs a person" is `strategy: manual`),
  `autofixable` (`true` only for mechanical, behavior-preserving fixes), and a `suggestion` for everything not
  autofixable.
- Engines the suite emits: `phpcs`, `phpstan`, `deprecations`, `references`, `config`, `permissions`, `eslint`,
  `cspell`, `composer`, `markdownlint`, `actionlint`, `editorconfig`, `twig` (twigcs and htmlhint: tell them apart by
  rule), `yaml`, `css`, `stylelint`. Unknown engine → `manual`, `low`.
- Tool-version specifics: markdownlint MD059 (link text) is `manual` and tagged `a11y`; MD060 is `high`. stylelint 18
  notation rules are `high`; deprecated-property rules `medium`; `a11y/*` rules `manual` and tagged `a11y`.
- cspell: `cspell-add-word` writes to `tests/code-quality/spelling/.cspell/site-words.txt` (never
  `upstream-words.txt`); a typo is `typo-fix`. `medium`: a person decides which.
- `owner: common` on a downstream site → `strategy: upstream-report`, `autofixable: false`.
- Severity is irrelevant to fixability.

## Step 5: Prioritize and split

- **Advisory verdict.** Lint never blocks (the suite emits no lint gate). Report "ADVISORY: n serious, n critical in
  site code" and lead with them, but never say "blocks merge".
- **Auto-fix set:** `autofixable: true` and `confidence: high`, in site code (or any custom code in the upstream
  repository), not set aside.
- **Human-review set:** everything else in site code, each with its `suggestion`.
- **Common-code set:** for the upstream maintainers.
- **Dependencies:** advisories by severity (report-only).
- **Accessibility defects found by the linter:** findings tagged `a11y`, listed for the accessibility audit too.

## Step 6: Emit the audit

**(a) Report:**

1. **Coverage banner:** suite version (and "audit only, no fixes until the suite is updated" when behind), preflight,
   engines run / skipped / crashed, secret scanning status, scope and report file, version notes, set-aside counts by
   reason, whether common code was declared.
2. **Totals** by severity and `impact_category`, site code vs common code; the advisory verdict.
3. **Top issues in site code**, by rule and file, worst first.
4. **Auto-fixable:** count and what would change, by strategy.
5. **Needs human review:** grouped, with suggestions and why not automatic.
6. **Common code:** for the shared upstream's maintainers.
7. **Dependencies** (once) and **accessibility defects found by the linter**.
8. **Set aside:** not linted, false positives, generated, git-ignored, unresolved, repository-level.

**(b) Hand-off:** the enriched envelope, or the delta with `report_path` and `generated_at`. Preserve every `id`.

## Guardrails

- **Read-only.** You never write or run a fixer.
- **Don't re-map severity.** You set fixability, attribution and set-aside reasons.
- **Audit all custom code; label it.** Common code is reported, not dropped.
- **Honesty over tidiness.** Skipped engines, set-aside findings and stale reports are stated, never hidden.
