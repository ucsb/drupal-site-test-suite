---
name: drupal-remediate
description: Audit a Drupal 10/11 site's custom code, summarize the issues with a recommendation per fix, ask, then apply only the approved fixes to site code; dry-run first, working tree only, never commit or push. Re-verifies, and requires human testing for accessibility.
argument-hint: "Optional: a target (module/theme/profile name or path) and/or a domain (linting | accessibility | both)."
---

Audit this Drupal 10/11 site and then **remediate** its custom code, conservatively. Arguments: `{{args}}`.

The audit and remediation skills hold the detailed rules. This prompt sets the order and the hand-offs. Tested with
site test suite **1.4.0**; reports from 1.2.0 and later are read with version notes.

## Guardrails (MUST)

- **Never commit, push, stash, restore or reset.** All changes stay in the **working tree** for the developer to review
  (`git diff`) and commit themselves.
- **Summarize, recommend, then ask.** No file is written before the developer approves that fix or batch. Apply a
  subset if they ask.
- **Dry runs never touch the developer's work.** Use the tool's own preview or a scratch copy in `$TMPDIR`; never
  apply-then-`git restore`. If a file to fix already has uncommitted changes, name it and ask first.
- **Auto-apply only high-confidence, mechanical, behavior-preserving fixes.** Everything else (PHPStan/logic,
  security/secrets, deprecations, dependency updates and almost all accessibility fixes) is proposed for human review.
- **Site code only.** On a downstream site, never edit **common code** (custom code from a shared upstream, including
  the suite's own `tests/**`, its Drush command, `.github/scripts/**` and `.github/workflows/**`): report it, say the
  upstream's maintainers fix it there, and offer an issue text. In the upstream repository itself, common code is
  fixable like site code. Never edit core, contrib, `vendor/` or `node_modules/`; accessibility findings in core,
  contrib, content or third-party embeds are reported, not fixed in code.
- **Never edit generated or ignored files**: compiled CSS (with a `.css.map` sibling), `dist/`, `build/`, `*.min.*`,
  vendored JS, git-ignored paths. Fix the source (`.scss`) or nothing.
- **Usable evidence only.** No fixes from a stale or incomplete report, or when the site's suite is older than the
  shared upstream's: recommend syncing `tests/` and re-auditing first.
- **Don't silence checks** (baselines, ignores, suppressions, weaker configs) unless explicitly asked.

## 1. Start of run

1. **Is the suite there?** Look for `tests/package.json`.
   - **No suite:** offer two paths and let the developer choose: (a) set up the suite from the shared upstream and run
     it (recommended), or (b) audit and fix **directly** with the folder adapters, with the coverage limits stated.
2. **Suite version.** Read `version` from `tests/package.json`. If it is older than the shared upstream's suite (or than
   1.4.0 when the upstream isn't known), say so: the audit still runs, but **no fixes are offered** until the suite is
   updated, because old reports can point at the wrong files (1.3.0 lints compiled CSS).
3. **Preflight first:** `drush utest:check-config --base-url=<BASE_URL>`. Show every FAIL with its fix hint before any
   lane runs. Missing tooling: offer setup (recommended) or the direct path.
4. **Fresh reports?** A report newer than the code to fix, from a lane that completed, is used as is. A missing or
   older file is re-run, never fixed from.

## 2. Scope the target (ask first; don't default to everything)

If `{{args}}` already names a target (a module, theme or profile machine name, or a path), use it. Otherwise **ask the
developer** which scope they want; do **not** silently run across all custom code:

1. A specific **custom module** (e.g. `my_module`).
2. A specific **custom theme / subtheme** (e.g. `my_theme`).
3. A specific **custom profile** (e.g. `my_profile`).
4. The **full custom code** (all custom modules, themes and profiles).

Find the target by its `*.info.yml` (custom code can sit in grouping folders). Carry the scope through **both** the
audit and the remediation:

- **Suite (drush)** → `drush utest:lint --modules=<a,b>` / `--themes=<a,b>` / `--profiles=<a,b>`, and read the scoped
  report `test-reports/scoped/lint/custom/lint/test-suite-findings.json` (a scoped run leaves `lint/` untouched).
  Repository-wide engines still report the whole repository: keep only locations inside the target.
- **Watch the environment:** `UTEST_CUSTOM_MODULES` / `_THEMES` / `_PROFILES` scope a plain run silently. Precedence:
  flags > environment > all custom code; `--ignore-scope` forces all. Say which scope ran.
- **No suite (folder adapter)** → restrict tool runs (and any fixer passes) to the target directory.
- **Accessibility** → pages are crawled site-wide (no per-module flag); only source-map and fix findings that trace to
  the target's Twig, CSS (`.scss`) or config.
- When applying fixes, **never write outside the chosen target**: report findings elsewhere separately.

## 3. Audit first

Get an enriched audit (fixability and ownership decided by the read-only diagnostic):

- Code-quality → **drupal-code-quality-audit**.
- Accessibility → **drupal-accessibility-audit**.

Choose the domain from `{{args}}` (default: whichever has findings; ask if ambiguous).

## 4. Summarize, recommend and ask

Before any change, give the developer:

- **Coverage and evidence**: suite version, scope that ran, lanes completed / incomplete.
- **Site code to fix**: per finding or batch, what's wrong, the recommended fix and its confidence (auto-fixable,
  needs review, judgment call).
- **Common code** (downstream site): listed separately with "don't edit here; fixed by the upstream's maintainers",
  with an issue text to send them.
- **Not fixed in code**: core/contrib, content (editor-entered), third-party embeds, generated files.

Then **ask** which fixes to apply. Lint is advisory in the suite: say so, so the developer can weigh lint fixes
against accessibility blockers.

## 5. Remediate (approved fixes only)

- Code-quality → **drupal-code-quality-remediation**: partition → dry run → apply `phpcbf` / `eslint --fix` /
  `stylelint --fix` / etc. with the suite's configs (working tree only).
- Accessibility → **drupal-accessibility-remediation**: source-map each page or selector finding to site code (Twig,
  `.scss`, config), propose WCAG-correct fixes (reusing the `a11y` agent), confirm per fix (most are judgment calls).

## 6. Re-verify and report

- **Offer to re-run** the affected lanes (same scope) and compare before → after; read the scoped report path again
  and check its `generated_at` is newer than the fixes. For accessibility, run `drush cr` (and rebuild theme assets)
  **before** re-running, or the changes won't be visible.
- **Behavior-safety check: run the target's PHPUnit tests after fixing.** Even "mechanical" fixes can shift behavior,
  so if the target has tests (`<module>/tests/src/{Unit,Kernel}`), run them and report before → after:
  - **Suite present** → `drush utest:phpunit` with the target flags (scoped report under
    `test-reports/scoped/phpunit/custom/phpunit/`); Unit + Kernel, same as CI.
  - **No suite** → run directly **without writing any file into the site**, with core's shipped config and the
    database in the environment:

    ```bash
    SIMPLETEST_DB="sqlite://localhost/$(mktemp -d)/phpunit.sqlite" \
      vendor/bin/phpunit -c web/core/phpunit.xml.dist <target>/tests
    ```

    Unit always; Kernel needs `pdo_sqlite`. If the site has its own PHPUnit config, use that. See
    **drupal-phpunit-tests**.
  - A test that now *fails* means the fix changed behavior: surface it and reconsider that fix. An *infra* skip
    (missing dev deps, no `pdo_sqlite`) is not a pass: say tests couldn't run. If the target has no tests, say so and
    lean harder on the caveat below.
- **Verification caveat:** a clean re-run confirms the automated checks pass; it does **not** prove behavior is
  unchanged or that the site is accessible. Recommend `/drupal-ready` and exercising the affected functionality.
- **Accessibility, human testing required (always):** screen reader, keyboard-only, and 200% zoom / 320px reflow.
  Never state the site is "accessible" or "WCAG compliant".
- **End by reminding:** the changes are **uncommitted**: review with `git diff`, then commit and push yourself. Common
  code findings go to the upstream's maintainers. This prompt does not commit or push.

## Skills Required

- drupal-code-quality-audit
- drupal-code-quality-remediation
- drupal-accessibility-audit
- drupal-accessibility-remediation
- drupal-phpunit-tests
