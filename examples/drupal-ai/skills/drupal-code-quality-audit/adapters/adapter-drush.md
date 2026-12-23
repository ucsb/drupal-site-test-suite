# Adapter: drush (default runtime path)

Produces a findings envelope (`../../cms-fix-reference/information/finding-format.md`) by running the site test
suite's lint lane and reading the `test-suite-findings.json` it writes. Default adapter when the checkout has the suite
and drush works. Near pass-through: the suite already writes the ground-truth schema.

## Step 1: Resolve drush (ordered probe)

Probe in order; use the first that answers, and call it directly afterwards (a `drush` on `PATH` is often just a shell
alias):

1. `vendor/bin/drush`
2. `ddev drush` (`.ddev/` present and running)
3. `lando drush` (`.lando.yml` present and running)
4. `drush` on `PATH`

```bash
<candidate> version --format=string
```

Record the winner as `DRUSH`. None respond → stop; offer the folder adapter. In DDEV or Lando, paths resolve inside the
container: use Step 4's resolution, not a guessed host path.

## Step 2: Preflight and discovery

```bash
<DRUSH> utest:check-config
<DRUSH> list --format=json     # confirm utest:lint exists; don't hard-code the command set
```

Show each FAIL with its hint: `tests/node_modules` missing or out of date → `<DRUSH> utest:js-install`; Node too old
(1.4.0 needs 22.22.2+ on Node 22, or 24.15+); invalid `UTEST_CUSTOM_*` names. `check-config` prints every scanned
path and the active scope variables: keep both for the coverage banner. No `utest:lint` → folder adapter.

## Step 3: Run the lint lane

```bash
<DRUSH> utest:lint                                   # all custom code (unless UTEST_CUSTOM_* is set!)
<DRUSH> utest:lint --ignore-scope                    # all custom code, ignoring UTEST_CUSTOM_*
<DRUSH> utest:lint --modules=<a,b> --themes=<t>      # scoped (also --profiles=)
```

- **Scope precedence:** flags > `UTEST_CUSTOM_MODULES/THEMES/PROFILES` environment > all. Check the environment
  first; if a variable is set and the developer asked for all custom code, use `--ignore-scope`.
- **Exit code is not pass/fail.** `utest:lint` exits 0 with findings. Read `summary.status`.
- **`utest:all`** runs `lint --ignore-scope` among its lanes (then `phpunit --ignore-scope`, `deps` where the suite ships it, the a11y lanes,
  `playwright`, `report-render`). Lint never makes it fail. If it just ran, read its lint file instead of re-running.
- **Secret scanning is not in this lane.** gitleaks runs in CI, not in `utest:lint`. Record "secret scanning not
  performed" unless a gitleaks report is also read (json adapter). Locally:
  `gitleaks detect --config=tests/code-quality/security/.gitleaks.toml --redact` (read-only).

## Step 4: Locate the findings JSON

```bash
<DRUSH> php:eval "echo \Drupal::service('file_system')->realpath('public://test-reports');"
```

| Run | File |
| --- | --- |
| All custom code | `<resolved>/lint/test-suite-findings.json` |
| Scoped (flags **or** environment) | `<resolved>/scoped/lint/custom/lint/test-suite-findings.json` |

The scoped run leaves `lint/` untouched, so reading `lint/` after a scoped run gives the **old full report**. Record
the path you read in `scope.report_path`. Fallbacks: `web/sites/default/files/test-reports/…`, then the path printed
on stdout. No file → the lane didn't finish: record it as `incomplete` with the reason, never as clean.

**Freshness:** `generated_at` must be newer than the run you just started (or, for an existing file, than the last
change under audit). Older → incomplete; re-run.

## Step 5: Validate and normalize

1. **Version gate:** `schema_version` major `1`.
2. **Envelope:** copy `test`, `tool`, `surface`, `profile`, `generated_at`, `duration_ms`, `summary`, `gate` (`null`
   for lint). Add `suite: "linting"`, `source { adapter: "drush", command, base_url, captured_at, cms: "drupal",
   cms_version, suite_version }`, `scope { kind, targets, report_path }`.
3. **Coverage:** `engines_run` = the `tool` string split on `+`. Engines the suite can emit (1.4.0): `phpcs`,
   `phpstan`, `deprecations`, `references`, `config`, `permissions`, `eslint`, `cspell`, `composer`, `markdownlint`,
   `actionlint`, `editorconfig`, `twig` (twigcs **and** htmlhint), `yaml`, `css`, `stylelint`. An engine absent from
   `tool` was skipped (the lane skips tools that aren't installed). Engines listed in a top-level **`lane_errors`**
   object crashed: move them to `engines_skipped` with the error. Add gitleaks to `engines_skipped`
   ("not part of utest:lint").
4. **Per finding:** copy ground-truth fields verbatim. Add `suite`, `engine` from the `id` prefix
   (`lint:<engine>:…`), `fix` all `null`, `data_sensitivity`/`requires_auth` `null`. Trust the emitted `severity`.
5. **Paths:** use each `file` path as-is when it resolves from the repository root. Older suites emitted paths relative
   to `web/modules`, `web/themes` or `web/profiles`: probe those. A path that still doesn't resolve (1.3.0
   `scripts/ (custom code)/…`) keeps its location with `status: "unresolved"`; count it in coverage; never edit it.
6. **Set aside, don't silently drop** (record each in coverage with the reason; the diagnostic confirms):
   - Locations under core, contrib, `vendor/`, `node_modules/`, libraries → drop (out of scope).
   - Git-ignored paths (`git check-ignore -q <path>`), e.g. `tests/test-results/**` → `drop: git-ignored`.
   - `lint:eslint:parsing-error` whose description says "File ignored because of a matching ignore pattern" →
     `drop: not-linted` (vendored or minified JS the config ignores).
   - Compiled CSS (a `.css` with a `.css.map` sibling, `dist/`, `build/`, `*.min.*`) → `drop: generated` (1.3.0 reports).
7. **Scoped runs:** keep locations inside the target paths; move repository-wide findings (markdownlint, cspell,
   composer, editorconfig outside the target) to a "repository-level" list.

## Step 6: Hand off

Emit the envelope. Surface skipped and crashed engines now. Then hand it to the **`drupal-code-quality-diagnostic`**
agent (or `../diagnostic.md`), with the suite version, the preflight result, the scanned-path list and the scope.

## Failure modes

| Symptom | Likely cause | Do |
| --- | --- | --- |
| No drush candidate responds | No Composer install, container down | Stop; offer the folder adapter |
| `utest:lint` missing | No suite | Folder adapter |
| `php:eval` fails | No DB, broken settings | Use the fallbacks; if none, incomplete |
| No findings file after the run | `npm` install or orchestrator failed | `incomplete`; suggest `utest:js-install` |
| Scoped audit shows findings outside the target | Repository-wide engines | Filter to the target; list the rest as repository-level |
| `lane_errors` present | An engine crashed | Engine skipped with the error; others still count |
| `schema_version` major unknown | Contract changed | Refuse; report the version |
