# Adapter: json (existing report file)

Ingests an **existing** code-quality report: no drush, no runs. Use it for a CI artifact, a path or URL to a report, or
CI-only checks the drush path can't produce, such as **gitleaks or other SARIF scans**. It reads and normalizes only.

## Step 1: Locate the report

Accept a file, URL or directory.

- Local site: `…/test-reports/lint/test-suite-findings.json`, or the scoped
  `…/test-reports/scoped/lint/custom/lint/test-suite-findings.json`.
- CI artifacts: the suite's workflow uploads `tests/reports/lint/` (artifact `lint-report`) plus `lint-totals.json`.
  Check the names in the downloaded folder rather than assuming them.

Read every relevant report in a directory and say which.

## Step 2: Detect the format

1. **Suite envelope** (`schema_version`, `summary`, `findings[]`): near pass-through; version-gate major `1`.
2. **Raw tool output or SARIF** (phpcs JSON, ESLint JSON, gitleaks/CodeQL SARIF): map severity yourself with
   `../../cms-fix-reference/information/severity-levels.md` (direct-run tables). SARIF: each `result` → a finding;
   `ruleId` → `rule_id`; `level` → severity; `artifactLocation.uri` + `region.startLine` → a `file` location. Group
   results per rule and build IDs as `finding-format.md` "IDs for direct tool runs" says (`lint:<engine>:<rule_id>`).

Unrecognized shape: normalize best-effort and flag it in coverage.

## Step 3: Normalize

Same target as `adapter-drush.md` Step 5: ground-truth fields verbatim (or mapped), `suite: "linting"`, `engine`,
`fix` all `null`, `lane_errors` handling, path normalization, set-aside rules (out of scope, git-ignored, ESLint
"file ignored", compiled CSS, unresolved paths). Set `scope.report_path` and, if the file is the scoped one,
`scope.kind: "target"`.

## Step 4: Coverage

- Suite envelope → `engines_run` from `tool`; crashed engines from `lane_errors`.
- A single raw or SARIF file → `engines_run` is that one engine. Don't imply the others are clean.
- **Freshness:** show `generated_at`; a report older than the code under review is incomplete for it. Offer a fresh run.
- **Suite version:** ask for it or read it from the site's `tests/package.json`; unknown → apply the most cautious
  version notes (compiled CSS and malformed paths possible).

## Step 5: Hand off

Emit the envelope and hand it to **`drupal-code-quality-diagnostic`** (or `../diagnostic.md`).

## Failure modes

| Symptom | Do |
| --- | --- |
| Path or URL not found | Stop; say what you looked for |
| JSON won't parse | Report the error; don't fabricate |
| `schema_version` major unknown | Refuse that file; report the version |
| Single-engine file presented as a full audit | Normalize it; scope coverage loudly to that engine |
| SARIF paths not repository-relative | Map best-effort; mark unresolved locations |
