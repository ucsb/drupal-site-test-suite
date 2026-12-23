# Adapter: folder (no test suite; run a11y engines directly)

Audits accessibility when the site test suite is **not installed**, by running engines directly against the site and
normalizing their output. It is best-effort: it needs a reachable site and a browser engine, and covers less than the
suite. Say plainly what didn't run.

Use it when the developer chose the direct path at the start of the run (`../SKILL.md` Step 0). It installs nothing
into the site.

## Step 1: Require a reachable site

Resolve `BASE_URL` (flag → env → ask) and check it responds. A `sitemap.xml` lets you cover more than a few pages.
Local HTTPS with a private CA: Node tools need `NODE_EXTRA_CA_CERTS=<ca file>`; as a last resort for local sites only,
the engine's ignore-HTTPS-errors option (pa11y-ci `"chromeLaunchConfig": {"ignoreHTTPSErrors": true}` in its config).
Say which you used.

## Step 2: Find an engine (nothing is installed into the site)

| Engine | Look for | If missing |
| --- | --- | --- |
| pa11y-ci | `node_modules/.bin/pa11y-ci` | Ask, then `npx --yes pa11y-ci` (downloads to the npm cache, not the site) |
| axe CLI | `node_modules/.bin/axe` | Ask, then `npx --yes @axe-core/cli`; needs a browser |
| Playwright + axe | `node_modules/.bin/playwright` + `@axe-core/playwright` | Report skipped |

Never run `npm install` in the site. Offline or declined: report the engine as skipped, with the command that would
run it. One engine is enough for a baseline.

## Step 3: Pick the standard (default: the legal bar)

Default to WCAG 2.0/2.1 A + AA: pa11y `--standard WCAG2AA`; axe tags `wcag2a,wcag2aa,wcag21a,wcag21aa`. Add
`best-practice` (axe) only if the developer asks. Record the standard in coverage.

## Step 4: Run against pages

- **Page list:** the sitemap URLs, capped (default 50; record the cap), or a list the developer gives. pa11y-ci has no
  page-cap option: write the capped list into a temporary config (`$TMPDIR/pa11y-ci.json`, `{"urls": [...]}`). No
  sitemap: `/`, `/user/login` and a few known routes; record thin coverage.
- **pa11y-ci reports errors only by default.** Say "errors only" in coverage. Recommended: also run with
  `"includeWarnings": true` and keep warnings as `moderate` + `needs-review` in a separate list (they are manual-check
  prompts, mostly contrast; they never gate).
- Capture JSON (`pa11y-ci --json`, axe JSON).
- **Single target:** run normally, then keep only findings whose source traces into the target (Step 6); record that
  pages were crawled site-wide.

## Step 5: Static fallback (weak, clearly labeled)

If no engine can run, scan custom Twig only: `<img>` without `alt`, inputs without a `<label>`, missing `lang` in
`html.html.twig`, `user-scalable=no` in a viewport meta. It cannot see contrast, focus, reflow or the rendered DOM.
Set `source.adapter: "folder"` with the note `static-template-scan`, and say it is not a real accessibility audit.

## Step 6: Normalize

Map native output with `../../cms-fix-reference/information/severity-levels.md` (accessibility direct-run table):

- Locations: `kind: page`, `path` = URL path, `url`, `selector`, `selector_kind: "css"`.
- IDs in the suite's form (`finding-format.md`): `pa11y:<code>`, `axe:<rule>`.
- Severity from the engine (pa11y error → `serious`, warning → `moderate` + `needs-review`); `impact_category` by
  disability when derivable.
- WCAG: keep axe tags; pa11y codes carry the criterion. Tiering is the diagnostic's job.
- `suite: "accessibility"`, `engine`, `fix` all `null`, `source { adapter: "folder", cms: "drupal", cms_version,
  suite_version: null }`.

## Step 7: Coverage (be honest)

- `engines_run`, `engines_skipped` (with the command), `coverage.lanes` per engine with status and pages; an engine
  with errored pages is `incomplete`.
- `not_tested`: what the suite would have added and this run didn't: reflow at 320 px (1.4.10), meta-viewport zoom
  (1.4.4), Alfa rules, the suite's browser specs, and pa11y warnings if not included.
- The standard used, the page cap, errors-only or with warnings.

## Step 8: Hand off

Emit the envelope and hand it to **`drupal-accessibility-diagnostic`** (or `../diagnostic.md`). Recommend installing
the suite for profile-aware, multi-engine runs. Always add: automated checks ≠ accessible; **human testing required**.

## Failure modes

| Symptom | Do |
| --- | --- |
| Site not reachable | Stop (or static fallback, clearly labeled) |
| TLS errors on a local site | `NODE_EXTRA_CA_CERTS`, else ignore-HTTPS-errors for local only; say which |
| No engine and no browser | Static fallback only; coverage says not a real audit |
| Default pa11y-ci run shows 0 issues | Errors only: say so; offer the warnings run |
| Engine errors on a page | Keep what you got; mark that engine `incomplete` |
