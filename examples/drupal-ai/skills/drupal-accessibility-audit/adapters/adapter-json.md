# Adapter: json (existing a11y report files)

Ingests **existing** accessibility report JSON: no drush, no lane runs. Use it when the user gives findings from CI
(a pipeline artifact), a path or URL, or lanes that already ran. Produces **one aggregated** envelope; expect several
files and merge them.

## Step 1: Locate the reports

Accept a file, URL or directory. Layouts:

- Local site: `…/test-reports/<lane>/test-suite-findings.json` (`axe-full`, `alfa-full`, `pa11y`, `reflow`,
  `meta-viewport`). A scoped browser run sits under `test-reports/scoped/browser/custom/browser/`.
- CI artifacts: the suite's workflow uploads `tests/reports/<lane>/`. Check the artifact names in the downloaded
  folder rather than assuming them.

Read every a11y lane you find and record which were present and which were missing.

## Step 2: Detect the format

1. **Suite envelope** (`test-suite-findings.json`): pass-through; version-gate on `schema_version` major (`1`).
2. **Raw engine JSON** (axe-core, pa11y-ci, Alfa output): map it with `../../cms-fix-reference/information/severity-levels.md`
   (accessibility direct-run table): each violation or issue → a finding with a `page` location; keep the engine's
   WCAG tags. pa11y `warning` → `moderate` + `needs-review`. Build IDs as `finding-format.md` describes.
3. A raw `pa11y-report.json` next to a suite pa11y file: use it only to recover each issue's `type`.

## Step 3: Aggregate and normalize

Same target as the drush adapter (`adapter-drush.md` Step 5): one envelope, `suite: "accessibility"`, ground-truth
fields verbatim, `engine` from `tool`, `fix` all `null`, locations normalized (`url` → `page`, XPath marked), per-lane
coverage. Read the suite version from the envelope's context if the user can give it (the site's `tests/package.json`
or the CI run); otherwise say it is unknown and apply the most cautious version notes (tier Alfa per finding).

## Step 4: Coverage

- **Freshness:** surface each lane's `generated_at`. A report older than the code under review is incomplete for that
  code; say so and offer a fresh run.
- **Lane status:** a lane missing from the files is unknown, not clean. If the CI run log or `index.html` shows a lane
  INCOMPLETE without a file, record it.
- **Profiles:** read each lane's `profile.key` and `tags`; pa11y has none (read the standard from its rule prefix).
  Suite CI runs `custom` (A/AA 2.0/2.1 + best practice).
- **Severity:** lanes report all severities; `profile.severity_levels` is the gate set.
- **Partial:** per-lane `pages_tested`; capped crawls (`--max-pages` default 50).

## Step 5: Hand off

Emit the envelope and hand it to **`drupal-accessibility-diagnostic`** (or `../diagnostic.md`).

## Failure modes

| Symptom | Do |
| --- | --- |
| Path or URL not found | Stop; say what you looked for |
| JSON won't parse | Report the error; don't fabricate |
| `schema_version` major unknown | Refuse that file; report the version |
| Only one lane present | Normalize it; scope coverage to that lane |
| Suite version unknown and Alfa holds AAA or 2.2 findings under `standard` | Treat as a pre-1.4.0 report: tier per finding |
