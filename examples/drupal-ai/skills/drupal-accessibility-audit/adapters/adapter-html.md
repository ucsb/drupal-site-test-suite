# Adapter: html (hosted a11y report URL)

Ingests a **hosted HTML report** URL. Don't scrape the HTML: fetch the structured JSON behind it. The unified report
renders the same per-lane `test-suite-findings.json` files, which sit beside it.

## Step 1: Derive the per-lane JSON URLs

Reports live under `…/sites/default/files/test-reports/` (or the site's public files path):

- **Unified report** `…/test-reports/index.html`: fetch `…/test-reports/<lane>/test-suite-findings.json` for
  `axe-full`, `alfa-full`, `pa11y`, `reflow`, `meta-viewport`. The unified report also shows each lane's **status**:
  read it, because a lane can be INCOMPLETE with no JSON file.
- **Per-lane report** `…/test-reports/<lane>/<lane>-report.html`: the sibling `test-suite-findings.json`.

## Step 2: Fetch and delegate

Fetch the lane JSONs and run them through the **json adapter** (`adapter-json.md`): same aggregation, normalization,
version and freshness handling. This adapter only resolves URLs and lane status.

## Step 3: Fallback (scrape only if JSON is unreachable)

If only HTML is served, parse the unified report as **degraded** input: selectors, criteria and per-engine detail may
be missing, which weakens attribution and tiering. Set `source.adapter: "html"` with a note `html-scrape`, and ask the
user for the JSON or artifact folder.

## Step 4: Hand off

Emit the envelope and hand it to **`drupal-accessibility-diagnostic`** (or `../diagnostic.md`). Record whether you
used the JSON or scraped.

## Failure modes

| Symptom | Do |
| --- | --- |
| URL unreachable | Stop; report it |
| `index.html` reachable, lane JSON 404 | Take the lane's status from `index.html`; INCOMPLETE stays incomplete. Scrape only if nothing else |
| Scrape loses selectors or profile | Say attribution and tiering are weakened |
| Report is old | Surface `generated_at`; treat lanes older than the code under review as incomplete; offer a fresh run (`adapter-drush.md`) |
