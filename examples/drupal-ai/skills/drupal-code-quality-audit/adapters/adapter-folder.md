# Adapter: folder (no test suite; run tools directly)

Audits a Drupal site's **custom code** when the site test suite is **not installed**, by running the standard tools
directly and normalizing their output. Best-effort: coverage depends on which tools are present. Say loudly what
couldn't run. It only reads and analyzes; it installs nothing into the site.

Use it when the developer chose the direct path at the start of the run (`../SKILL.md` Step 0).

## Step 1: Find the web root and the custom scope

1. **Web root:** `web/`, `docroot/` or the repository root (look for `index.php` + `core/`).
2. **`composer.json` → `extra.installer-paths`:** paths for `type:drupal-custom-module`, `-custom-theme`,
   `-custom-profile` are custom; `type:drupal-module`, `-theme`, `-profile`, `-core`, `-library`, `*-asset`, contrib
   drush are not.
3. **Modules, themes and profiles are identified by `*.info.yml`, not by folder name.** Custom code often sits in
   grouping folders (`modules/custom/<group>/<module>/`): the `{$name}` in an installer path can be a group, not a
   module. Walk the custom paths and list each folder that holds a `*.info.yml` (its `type:` says module, theme or
   profile).
4. **Extras**, if `tests/code-quality/config/custom-paths.json` exists without the rest of the suite: use its extras
   and `exclude` list.
5. **Safety net:** any `*.info.yml` outside `core/`, `*/contrib/`, `vendor/`, `node_modules/`, libraries is custom
   (for example a theme committed at `web/themes/<theme>/`). Include it and note it sits outside the installer paths.
6. **Exclude** compiled and vendored files inside custom code: `dist/`, `build/`, `bootstrap/`, `*.min.js`,
   `*.min.css`, any `.css` with a `.css.map` sibling (lint its `.scss`), vendored JS libraries, git-ignored files.
7. **Owner:** label common code vs site code per `ownership-and-scope.md` (declared list, else ask once).

**Single target:** a named module, theme or profile → resolve its folder by `*.info.yml` and run the tools only there.
State the resolved scope before running anything.

## Step 2: Detect tools (never install into the site)

Probe `vendor/bin/` → `node_modules/.bin/` → `PATH`. Record each tool as available or skipped with the command that
would run it.

| Engine | Looks for | If missing |
| --- | --- | --- |
| phpcs / phpcbf | `vendor/bin/phpcs`; standards via `phpcs -i` (`Drupal`, `DrupalPractice` from `drupal/coder`) | Skip; say `drupal/coder` is needed |
| phpstan | `vendor/bin/phpstan`, plus `mglaman/phpstan-drupal` and `phpstan/phpstan-deprecation-rules` (often loaded through `phpstan/extension-installer`) | Skip |
| deprecations | phpstan with `phpstan-deprecation-rules`, else `vendor/bin/drupal-check` | Skip; say deprecations were not checked |
| eslint, stylelint, markdownlint, cspell, htmlhint | `node_modules/.bin/*` | Ask, then run with `npx --yes <tool>` (downloads to the npm cache, does not change the site). Offline or declined: skip with the command. Never `npm i` in the site |
| twigcs | `vendor/bin/twigcs` | Skip |
| editorconfig-checker, actionlint, shellcheck | on `PATH` | Skip (actionlint only matters with `.github/workflows/`) |
| composer | `composer` on `PATH` | Run `composer validate`; `composer audit` needs network to `packagist.org` and, for Drupal packages, `packages.drupal.org` |
| gitleaks | `gitleaks` on `PATH` | Run it (`--redact`): this path can cover secrets, which `utest:lint` doesn't |

## Step 3: Configurations

Use the project's own configs first (`phpcs.xml(.dist)`, `phpstan.neon(.dist)`, `eslint.config.js` or older
`.eslintrc*`, `.stylelintrc*`, `.markdownlint*`, `.cspell.json`). Without them, match the suite's defaults so results
compare with a suite run:

- phpcs: `--standard=Drupal,DrupalPractice --extensions=php,module,inc,install,test,profile,theme,info,yml`.
- phpstan: **level 2**, with phpstan-drupal and the deprecation rules when installed. Say the level in coverage.
- Node tools: their recommended presets. No usable config and no sane default → skip, recorded.

## Step 4: Run over the scope (machine-readable output)

`phpcs --report=json <scope>` · `phpstan analyse --level=2 --error-format=json <scope>` · `eslint -f json <scope>` ·
`stylelint -f json "<scope>/**/*.scss"` · `markdownlint --json` · `composer validate` · `composer audit --format=json`
· `gitleaks detect --no-git --source <scope> --report-format json --redact` · etc. All read-only.

## Step 5: Normalize

Map native output with `../../cms-fix-reference/information/severity-levels.md` (direct-run tables):

- IDs in the suite's form, one finding per rule: `lint:<engine>:<rule_id>`, one location per file and line
  (`finding-format.md` "IDs for direct tool runs").
- `locations`: `kind: file`, repository-relative `path`, `line`, `column`.
- `impact_category`: `security` for gitleaks and `composer audit`, else `code-quality`.
- **Native fixability:** phpcs JSON `fixable`, ESLint `fix` objects → tag `autofix:available` or `autofix:none`.
- `suite: "linting"`, `engine`, `fix` all `null`, `source { adapter: "folder", cms: "drupal", cms_version,
  suite_version: null }`.
- **Dependency advisories** (`composer audit`) point at core and contrib packages: keep them, as their own
  "dependencies" section (tag `dependency`), not filtered out by the custom-only rule.

## Step 6: Coverage

- `engines_run`, `engines_skipped` (with the command), the phpstan level, the configs used (project or default).
- Say this is a **direct run**: it approximates `utest:lint` but can't reproduce the suite's own checks
  (`references`, `config`, `permissions`, its exact configs). Name them in `not_tested`.

## Step 7: Hand off

Emit the envelope and hand it to **`drupal-code-quality-diagnostic`** (or `../diagnostic.md`). If coverage is thin,
recommend installing the suite.

## Failure modes

| Symptom | Do |
| --- | --- |
| No `*.info.yml` found in custom paths | Report it; confirm the web root; don't scan everything |
| phpcs present, no Drupal standard | Say `drupal/coder` is missing; skip phpcs |
| `composer audit` fails | Network to packagist or packages.drupal.org blocked: record skipped with the reason |
| A tool errors mid-run | Keep its output; mark the engine incomplete |
| Almost nothing installed | Emit what you have; make thin coverage unmissable |
