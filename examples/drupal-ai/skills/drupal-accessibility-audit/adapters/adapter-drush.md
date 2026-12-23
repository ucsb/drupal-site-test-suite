# Adapter: drush (default a11y runtime path)

Produces **one aggregated** findings envelope (`../../cms-fix-reference/information/finding-format.md`) by running
the site test suite's a11y lanes and merging the per-lane `test-suite-findings.json` files. Default adapter when a
reachable Drupal site has the suite (`tests/package.json`).

A11y is **one file per lane**: this adapter reads several and merges them.

## Step 1: Resolve drush (ordered probe)

`vendor/bin/drush` → `ddev drush` → `lando drush` → global `drush`; use the first that answers `version`, and call it
directly. Record as `DRUSH`.

## Step 2: Preflight (required, before any lane)

Resolve `BASE_URL` (flag → `BASE_URL` env → ask). Then:

```bash
<DRUSH> utest:check-config --base-url=<BASE_URL>
```

Show every FAIL with its fix hint and stop until it is fixed or the developer chooses the direct path
(`adapter-folder.md`). The common ones:

| FAIL | Fix |
| --- | --- |
| `tests/node_modules` not found, or packages out of date | `<DRUSH> utest:js-install` |
| Playwright browsers missing or out of date | `<DRUSH> utest:browsers` |
| Node too old (1.4.0 needs 22.22.2+ on Node 22, or 24.15+) | Upgrade Node in the environment that runs drush |
| Node rejects the site's TLS certificate (local CA) | Set `NODE_EXTRA_CA_CERTS` to the local CA file (see the README's Lando, DDEV and WSL sections). Without it every a11y lane is incomplete |
| BASE_URL or `sitemap.xml` not reachable | Start the site / fix the URL. Without a sitemap the lanes test almost nothing |
| `A11Y_PROFILE` / `A11Y_CUSTOM_TAGS` / `UTEST_CUSTOM_*` invalid | Fix or unset the variable |

Note: `check-config` validates `A11Y_PROFILE` from the environment, but `utest:alfa` and `utest:axe` ignore that
variable (Step 3). A PASS there does not mean the lanes will use it.

## Step 3: Run the lanes

Discover command names with `<DRUSH> list --format=json`; don't hard-code. Lanes and options in suite 1.4.0:

| Command | Output folder | Options that matter |
| --- | --- | --- |
| `utest:alfa` | `alfa-full/` | `--base-url`, `--max-pages` (default **50**; `all` or `0` = no cap), `--a11y-profile` |
| `utest:axe` | `axe-full/` | `--base-url`, `--max-pages` (default 50), `--a11y-profile` |
| `utest:pa11y` | `pa11y/` | `--base-url` only. No page cap; **requires `sitemap.xml`**. WCAG level comes **only** from the `A11Y_PROFILE` environment variable (unset → `comprehensive` → WCAG2AAA; `standard` or `custom` → WCAG2AA; `strict` → WCAG2A) |
| `utest:reflow` | `reflow/` | `--base-url`, `--max-pages`. No profile (SC 1.4.10) |
| `utest:meta-viewport` | `meta-viewport/` | `--base-url`, `--max-pages`. No profile (SC 1.4.4) |
| `utest:axe-watcher` | `axe-watcher-full/` | Only with `AXE_API_KEY`; otherwise skipped (record it). Not run by `utest:all` |
| `utest:playwright` | `browser/` (scoped: `scoped/browser/custom/browser/`) | Functional browser specs; **gating**. Not merged here: list its failed specs as "also blocking" |

Per-lane commands accept only `--a11y-profile` for the profile; there is no per-lane `--a11y-custom-tags`.

**`utest:all`** runs, in order: `lint --ignore-scope`, `phpunit --ignore-scope`, `deps` (only where the suite ships it), `alfa`, `pa11y`, `axe`,
`reflow`, `meta-viewport`, `playwright`, then `report-render`. It exits non-zero only when an a11y lane, `browser` or
the report is FAILED or INCOMPLETE; lint and PHPUnit never block. It prints a lane table with each lane's status:
**keep that output**; it is the lane status of record.

**CI-equivalent run** (the suite's CI uses the `custom` profile). Set both the flags (Alfa, axe) and the environment
(pa11y):

```bash
A11Y_PROFILE=custom \
A11Y_CUSTOM_TAGS=wcag2a,wcag2aa,wcag21a,wcag21aa,best-practice \
A11Y_SEVERITY_LEVELS=critical,serious \
<DRUSH> utest:all --base-url=<BASE_URL> \
  --a11y-profile=custom \
  --a11y-custom-tags=wcag2a,wcag2aa,wcag21a,wcag21aa,best-practice \
  --a11y-severity-levels=critical,serious
```

Without the environment variables, pa11y runs at WCAG2AAA and fails on AAA-only criteria. For a single lane, the
closest to CI is `--a11y-profile=standard` (no best-practice rules); say so in coverage.

**Exit codes:** a11y lanes exit non-zero on critical/serious findings or an incomplete run. Read the JSON regardless;
`summary.status` says which.

## Step 4: Locate each lane's JSON

Resolve the report folder through drush:

```bash
<DRUSH> php:eval "echo \Drupal::service('file_system')->realpath('public://test-reports');"
```

Read `<resolved>/<lane>/test-suite-findings.json` for `alfa-full`, `axe-full`, `pa11y`, `reflow`, `meta-viewport`
(and `axe-watcher-full` when it ran). Fallback: `web/sites/default/files/test-reports/<lane>/`. Next to the pa11y
file, read the raw `pa11y-report.json` when present: it keeps each issue's `type` (error, warning, notice), which the
findings file drops.

**Lane status, not file presence.** For each lane, take the status from the `utest:all` lane table (or the unified
`test-reports/index.html`). A lane can be INCOMPLETE and have **no file** (for example pa11y "Sitemap not accessible").
Record it as `incomplete` with the reason, never as skipped or clean.

**Freshness.** Compare each file's `generated_at` with the run you just made (or, when reading existing reports, with
the last change under audit). Older → the lane is **incomplete** (`fresh: false`), never a result.

## Step 5: Aggregate and normalize into one envelope

Validate each file's `schema_version` major (`1`), then:

1. **Envelope:** `suite: "accessibility"`, `source { adapter: "drush", command, base_url, captured_at, cms: "drupal",
   cms_version, suite_version }`. Re-aggregate `summary` totals. Do **not** set a single `pages_tested` from the max
   across lanes: keep pages per lane in `coverage.lanes`. Top-level `gate` from the lanes; each lane's own `gate` in
   `coverage.lanes`. Keep each lane's `surface` (branch label).
2. **`coverage.lanes`:** per lane `{ test, engine, profile_key, profile_tags, pa11y_standard, status, pages_tested,
   pages_errored, note, generated_at, fresh, gate, n_findings }`. `pages_errored` absent = 0 only when `status` is not
   `incomplete`. For pa11y, compare `pages_tested` with the sitemap URL count and name missing pages (redirects can
   drop a page without marking the lane incomplete).
3. **Per finding:** copy ground-truth fields verbatim, then add `suite`, `engine` (from `tool`: `axe-core` → `axe`,
   `siteimprove-alfa` → `alfa`, `pa11y-ci` → `pa11y`, `playwright-reflow` → `reflow`, `playwright-meta-viewport` →
   `meta-viewport`), `fix` all `null`, `data_sensitivity`/`requires_auth` `null`, `tags` default `[]`.
4. **Locations:** normalize per `finding-format.md`: reflow's `kind: "url"` → `page` with `path` from the URL; Alfa
   selectors are XPath (`selector_kind: "xpath"`); axe and pa11y are CSS.
5. **WCAG data:** leave the tiering to the diagnostic, but carry what it needs: Alfa `wcag_criteria` as given (names,
   mixed levels, `Unknown`); pa11y `rule_id` (encodes the criterion and the standard that ran); reflow and
   meta-viewport IDs (encode the criterion); for pa11y `moderate` findings, tag `needs-review` (they are warnings),
   using the raw report's `type` when available.

## Step 6: Hand off

Emit the envelope and hand it to the **`drupal-accessibility-diagnostic`** agent (or `../diagnostic.md` inline).
Include: the suite version, the preflight result, the lane table, the `browser` lane's failed specs, and which
version notes apply.

## Failure modes

| Symptom | Likely cause | Do |
| --- | --- | --- |
| Site not reachable / no `BASE_URL` | Site down, wrong URL | Stop; a11y needs a live site |
| Every a11y lane incomplete | Node TLS trust, missing browsers | Re-run `check-config`; apply its fix |
| Lane exits non-zero | Findings at gate severities, or incomplete | Read the JSON; `summary.status` says which |
| `status: incomplete` / `pages_errored` > 0 | Pages timed out or errored | Partial lane; never a pass |
| No findings file for a lane that ran | Lane INCOMPLETE before writing (sitemap, Playwright install) | Mark `incomplete` with the reason from the lane table or log |
| File older than the run | Stale report | `fresh: false`; re-run that lane |
| pa11y failing on AAA criteria (1.4.6 etc.) | `A11Y_PROFILE` not set in the environment | Re-run with the CI-equivalent command |
| `utest:axe-watcher` produced nothing | No `AXE_API_KEY` | Expected; record skipped |
| `schema_version` major unknown | Suite contract changed | Refuse that lane; report the version |
