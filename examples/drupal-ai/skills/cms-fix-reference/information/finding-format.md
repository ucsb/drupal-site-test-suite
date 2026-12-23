# Finding Format

The one data shape every audit adapter emits and every diagnostic, remediation and verification step consumes. A PHPCS
violation, an axe violation and a dependency advisory all arrive in the same shape, so no later step special-cases where
a finding came from. Read this when you build, read or hand off a findings envelope.

## Ground truth

Drupal sites that run the site test suite (`tests/`, `drush utest:*`) already write this contract: each lane writes
`test-suite-findings.json`, described by `tests/reports/_shell/findings.schema.json`. This format is a **superset** of
that schema: the same field names where the schema has them, plus fields the skills own. Never rename a ground-truth
field. Direct tool runs (no suite, any CMS) build the same shape, so suite and non-suite results can be compared.

**Version gate.** Refuse a `schema_version` whose major you don't know (current `1.0`). Pass unknown `test`, `tool` and
engine values through with best-effort normalization; never hard-validate against the enums.

## Envelope

```json
{
  "schema_version": "1.0",
  "suite": "accessibility",
  "source": {
    "adapter": "drush",
    "command": "drush utest:axe --a11y-profile=custom",
    "base_url": "https://site.example",
    "captured_at": "2026-12-18T17:00:00Z",
    "cms": "drupal",
    "cms_version": "11.1.0",
    "suite_version": "1.4.0"
  },
  "scope": { "kind": "all-custom", "targets": [], "report_path": "test-reports/axe-full/test-suite-findings.json" },
  "test": "axe-full",
  "tool": "axe-core",
  "surface": { "context": "local", "label": "feature branch", "base_url": "https://site.example" },
  "profile": { "key": "custom", "tags": ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "best-practice"], "severity_levels": ["critical", "serious"] },
  "generated_at": "2026-12-18T16:58:41.000Z",
  "duration_ms": 78330,
  "summary": {
    "totals_by_severity": { "critical": 0, "serious": 5, "moderate": 2, "minor": 0 },
    "totals_by_impact": { "low-vision": 3, "screen-reader": 4 },
    "status": "findings-found",
    "files_scanned": null,
    "pages_tested": 50,
    "pages_errored": null,
    "note": null
  },
  "gate": { "fails_build": true, "severities": ["critical", "serious"] },
  "lane_errors": null,
  "coverage": {
    "engines_run": ["axe"],
    "engines_skipped": [],
    "lanes": [ { "test": "axe-full", "status": "findings-found", "pages_tested": 50, "generated_at": "2026-12-18T16:58:41.000Z", "fresh": true } ],
    "not_tested": ["reflow (1.4.10)", "meta-viewport (1.4.4)"]
  },
  "findings": []
}
```

| Field | Owner | Notes |
| --- | --- | --- |
| `schema_version`, `test`, `tool`, `surface`, `profile`, `generated_at`, `duration_ms`, `summary`, `gate` | report | Copy from the lane file. Keep `surface`: it is the only record of which branch a report came from. |
| `suite` | skills | `linting` or `accessibility`. Dependency (`deps`), `browser` and `phpunit` lanes are not merged into either envelope; the readiness and remediation prompts read them directly. |
| `source` | skills | `adapter`: `drush`, `json`, `html`, `folder`, `studio`, `direct`. Add `cms`, `cms_version` and `suite_version` (`null` when there is no suite). |
| `scope` | skills | `kind`: `all-custom` or `target`. `targets`: module, theme, plugin or path names. `report_path`: the file actually read. A scoped suite run writes to `test-reports/scoped/<lane>/custom/<lane>/`, not the normal lane folder. |
| `lane_errors` | report | Lint only: engine -> error message when an engine crashed. A crashed engine goes in `coverage.engines_skipped` with the error, never in `engines_run`. |
| `coverage` | skills | `engines_run`, `engines_skipped` (`{engine, reason}`), `lanes` (one row per lane read, with its own status, page count and freshness), `not_tested` (checks nobody ran, named by SC or engine). |

### Summary and status

- `summary.status`: `pass`, `fail`, `findings-found`, `skipped`, `incomplete`, `error`. Read `passed` as `pass` (the
  `deps` lane writes `passed`). **`incomplete` and `error` are never a pass.**
- `summary.pages_errored`: present only when nonzero; when present the lane is `incomplete`. Absent means 0 only when
  `status` is not `incomplete`.
- `summary.note`: explains an incomplete status; show it.
- Other summary keys the suite may write, all optional: `extensions_scanned`, `extensions`, `extensions_with_specs`,
  `extensions_not_enabled`, `specs[]` (browser lane: `{name, status, note}`).

### Lane status is not file presence

- A lane can be INCOMPLETE and write **no file** (for example a lane that could not reach the sitemap). Take lane status
  from the run's own summary (the `utest:all` lane table, or `test-reports/index.html`) when available. A missing file
  is "status unknown", never "skipped" or "clean".
- **Freshness.** A findings file whose `generated_at` is older than the run you expect (the command you just ran, or the
  commit under review) is **incomplete**, not a result. Record `fresh: false` in `coverage.lanes` and say so.

### Gate

`gate` is `{fails_build, severities}` from the lane. Copy it verbatim. Accessibility lanes and the `browser` lane gate
(`fails_build: true`, `critical` + `serious`). Lint has no `gate` (`null`) and PHPUnit and `deps` are report-only: they
never block. See `severity-levels.md`.

## Finding

One finding = one rule from one engine, with one or more locations.

```json
{
  "id": "axe-full:color-contrast",
  "suite": "accessibility",
  "engine": "axe",
  "rule_id": "color-contrast",
  "rule_url": "https://dequeuniversity.com/rules/axe/4.10/color-contrast",
  "severity": "serious",
  "impact_category": "low-vision",
  "headline": "Text does not have enough contrast with its background",
  "description": "Element has insufficient color contrast of 3.2:1",
  "fix_hint": null,
  "wcag_criteria": ["1.4.3"],
  "tier": "legal",
  "occurrences": 2,
  "locations": [
    {
      "kind": "page",
      "path": "/about",
      "url": "https://site.example/about",
      "line": null,
      "column": null,
      "selector": ".hero .btn",
      "selector_kind": "css",
      "snippet": "<a class=\"btn\" href=\"/apply\">Apply</a>",
      "occurrences": 1,
      "location_key": "/about|.hero .btn",
      "attribution": "custom",
      "owner": "site",
      "source": "themes/custom/example/css/components/button.css"
    }
  ],
  "tags": ["wcag2aa"],
  "attribution": "custom",
  "fix": { "autofixable": false, "strategy": "css-edit", "confidence": "medium", "suggestion": "Darken the button colour token to reach 4.5:1.", "diff": null },
  "data_sensitivity": null,
  "requires_auth": null
}
```

### Ground-truth fields

| Field | Notes |
| --- | --- |
| `id` | Stable identity. **Reuse the report `id` verbatim.** Suite IDs are rule-level: `lint:<engine>:<rule>`, `axe-full:<rule>`, `alfa:<SIA-Rn>`, `reflow:1.4.10:<path>`, `meta-viewport:1.4.4:<reason>`, `deps:…`, `browser:…`. |
| `rule_id` | Engine-native rule ID, verbatim. Lookup key for fix knowledge. |
| `rule_url` | Rule docs link, or `null`. |
| `severity` | `critical`, `serious`, `moderate`, `minor`. See `severity-levels.md`. |
| `impact_category` | `screen-reader`, `keyboard`, `low-vision`, `content`, `code-quality`, `security`, `uncategorized`. |
| `headline`, `description`, `fix_hint` | From the report. For rule-level IDs they often describe **one** occurrence only; don't present them as the whole finding. `fix_hint` is the tool's hint, not the fix decision. |
| `wcag_criteria` | SC numbers (`["1.4.3"]`). Reports may give names (`"2.4.4 Link Purpose (In Context)"`), mixed levels, `["Unknown"]` or `[]`: normalize with `wcag-tiers.md`. |
| `occurrences` | Total across all locations. |
| `locations` | Where it happened. `[]` for a project-wide finding. |
| `tags` | Free-form filters: `wcag2aa`, `best-practice`, `needs-review`, `inconclusive`, `a11y`, `coding-standard`, `security`, `dependency`, `false-positive`. |

### Fields the skills own

| Field | Set by | Notes |
| --- | --- | --- |
| `suite` | adapter | `linting` or `accessibility`. |
| `engine` | adapter | From the `id` prefix or `tool`. Lint engines the suite emits: `phpcs`, `phpstan`, `deprecations`, `references`, `config`, `permissions`, `eslint`, `cspell`, `composer`, `markdownlint`, `actionlint`, `editorconfig`, `twig` (twigcs and htmlhint), `yaml`, `css`, `stylelint`. A11y: `axe`, `alfa`, `pa11y`, `reflow`, `meta-viewport` (the suite's `playwright-reflow` and `playwright-meta-viewport` map to these). Direct runs may add `gitleaks`, `shellcheck`, `htmlhint`, `twigcs`. |
| `tier` | diagnostic | `legal`, `recommended`, `aspirational`, `needs-review`, or `n/a` (code quality). See `wcag-tiers.md`. |
| `attribution` | diagnostic | Roll-up of the location values: one value when all agree, else `mixed`. |
| `fix` | diagnostic | Adapters emit all fields `null`. See below. |
| `data_sensitivity`, `requires_auth` | adapter | Reserved; `null` today. |

### Locations

Adapters normalize every location to `kind: file` or `kind: page` and keep the original keys too.

| Field | Applies to | Notes |
| --- | --- | --- |
| `kind` | all | `file`: a source file (fixable in source). `page`: a rendered URL and DOM node, to be traced back to source. Normalize the suite's `kind: url` (reflow, which has a full `url` and no `path`) to `page`, with `path` = the URL path. |
| `path` | all | `file`: repository-relative POSIX path. The browser lane writes the key `file` relative to the web root (`web/`): rebuild a repository-relative `path`. `page`: URL path. |
| `url` | page | Full URL when the report has it. |
| `line`, `column` | file | 1-based. |
| `selector`, `selector_kind` | page | `selector_kind`: `css` (axe, pa11y), `xpath` (Alfa: `/html[1]/body[1]/…`) or `null` (reflow has none: the whole page overflows). |
| `snippet` | both | Offending markup or source. |
| `occurrences` | both | Count at this location. |
| `location_key` | diagnostic | Stable per-location key for tracking across runs: `path:line` for files, `path\|selector` for pages, `path` when there is no selector. Needed because IDs are rule-level. |
| `attribution` | diagnostic | `custom`, `upstream` (core, contrib, vendor packages), `third-party` (embeds, widgets, external scripts), `content` (editor-entered content stored in the database), `generated` (compiled, vendored or ignored files), `unknown`. See `ownership-and-scope.md`. |
| `owner` | diagnostic | For `custom` only: `site` (this site's own code) or `common` (custom code from a shared upstream). `null` otherwise or when unknown. |
| `source` | diagnostic | Traced source file for a page location, or `null`. |
| `status` | adapter | `unresolved` when a file path can't be resolved (for example the 1.3.0 suite's `scripts/ (custom code)/…` paths). Keep the location, count it in coverage, never edit it. |

### `fix`

| Field | Notes |
| --- | --- |
| `autofixable` | `true` only for a mechanical, behavior-preserving fix. When unsure, `false`. Independent of severity. |
| `strategy` | `phpcbf`, `eslint-fix`, `stylelint-fix`, `markdownlint-fix`, `editorconfig-fix`, `cspell-add-word`, `typo-fix`, `template-edit`, `css-edit`, `config-edit`, `content-edit`, `dependency-update`, `composer-lock-refresh`, `upstream-report`, `manual`. |
| `confidence` | `high`, `medium`, `low` only. "Needs a person" is `strategy: manual`, not a confidence value. Remediation applies without a per-fix question only `autofixable: true` + `confidence: high`, and still after the user approves the batch. |
| `suggestion` | Concrete change in prose or pseudo-diff. |
| `diff` | Unified diff from a dry run, when computed. |

## IDs for direct tool runs

Build IDs in the suite's form so a direct run and a suite run of the same code produce the same IDs:

- Code: `lint:<engine>:<rule_id>`, one finding per rule, one location per file and line.
- Accessibility: `<engine>:<rule_id>` (`axe:image-alt`, `pa11y:WCAG2AA.Principle1.Guideline1_1.1_1_1.H37`), one location
  per page and node.
- Never put severity or message text in an ID.

## Enrichment delta

A diagnostic step that cannot write files, or whose envelope is too large to return, returns only what it added:

```json
{
  "envelope": { "report_path": "test-reports/lint/test-suite-findings.json", "generated_at": "2026-12-18T16:58:41.000Z" },
  "enrichment": {
    "lint:stylelint:color-hex-length": {
      "tier": "n/a",
      "attribution": "custom",
      "fix": { "autofixable": true, "strategy": "stylelint-fix", "confidence": "high", "suggestion": null, "diff": null },
      "locations": { "themes/custom/example/scss/_base.scss:12": { "attribution": "custom", "owner": "site" } },
      "drop": null
    }
  }
}
```

Remediation merges the delta into the envelope it re-reads from `report_path`, and stops if `generated_at` differs.
`drop` gives a reason when the diagnostic set a finding or location aside (`false-positive`, `not-linted`,
`generated`, `git-ignored`, `duplicate-of:<id>`).

## Rules for adapters

1. Pass ground-truth fields through. Don't drop findings you don't recognize.
2. Never fill `fix`, `tier`, `attribution` or `owner`: that is the diagnostic step.
3. Repository-relative file paths, always.
4. Trust the report's `severity`; map severity only for direct tool runs (`severity-levels.md`).
5. Fill `coverage` honestly: skipped engines with reasons, crashed engines from `lane_errors`, stale or missing lanes,
   checks not run.
6. Scope: see `ownership-and-scope.md`. Never silently drop a finding; set it aside with a reason that appears in coverage.
7. Dependency advisories are site-level: keep them in their own section even though they point at core or contrib
   packages. When lint's `composer:audit` and a dependency lane report the same advisory, show it once, as a dependency
   finding.
