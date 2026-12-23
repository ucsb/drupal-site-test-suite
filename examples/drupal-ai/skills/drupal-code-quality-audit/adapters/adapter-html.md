# Adapter: html (hosted report URL)

Ingests a **hosted HTML report** URL. Don't scrape the HTML: fetch the structured JSON behind it, which sits next to it.

## Step 1: Derive the JSON URL

Reports live under `…/sites/default/files/test-reports/` (or the site's public files path):

- **Unified report** `…/test-reports/index.html` → `…/test-reports/lint/test-suite-findings.json` (the full
  custom-code run). A scoped run's report is not part of the unified report; it sits at
  `…/test-reports/scoped/lint/custom/lint/test-suite-findings.json`: ask for that URL when the audit is scoped.
- **Per-lane report** `…/test-reports/lint/lint-report.html` → the sibling `test-suite-findings.json`.

## Step 2: Fetch and delegate

Fetch the JSON and run it through the **json adapter** (`adapter-json.md`): same validation, normalization,
freshness and coverage.

## Step 3: Fallback (scrape only if JSON is unreachable)

Parse the HTML findings table as **degraded** input (occurrences, exact locations and hints may be lost). Note
`html-scrape` in `source` and ask for the JSON or artifact folder.

## Step 4: Hand off

Emit the envelope and hand it to **`drupal-code-quality-diagnostic`** (or `../diagnostic.md`). Record whether you used
the JSON or scraped.

## Failure modes

| Symptom | Do |
| --- | --- |
| URL unreachable | Stop; report it |
| Sibling JSON 404 | Try the per-lane path; else scrape (degraded) and say so |
| Report is old | Surface `generated_at`; treat as incomplete for newer code; offer a fresh `drush utest:lint` run |
