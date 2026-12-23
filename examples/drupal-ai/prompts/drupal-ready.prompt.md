---
name: drupal-ready
description: Pre-merge readiness check for a Drupal 10/11 site; verifies the branch passes the automated gate the site test suite and CI enforce (accessibility lanes, browser specs, secret scanning), reports the advisory checks (code quality, PHPUnit, dependency advisories), reviews the changed custom code against Drupal coding standards, then gives a go/no-go verdict. Changes no code.
argument-hint: "Optional: a target (module/theme/profile name or path), a scope (gate | review | all), and/or an input (report path/URL). Defaults: all, branch delta vs the base."
---

You just finished work and want to know it's ready to merge. Run a **read-only pre-merge readiness check** and end with
a clear verdict, verifying two things: the branch **passes the gate** the site test suite and CI enforce, and the
changed code is **well-built to Drupal standards**. Do **not** change, commit or push anything; the suite's lanes write
only their own reports. Arguments: `{{args}}`.

The gate follows the suite: only what the suite or CI fails on blocks. Lint, PHPUnit and dependency advisories are
reported but **advisory**, and the result says so. Tested with site test suite **1.4.0**; reports from 1.2.0 and later
are read with version notes.

## 1. Start of run

1. **Is the suite there?** Look for `tests/package.json`.
   - **No suite:** offer two paths and let the developer choose: (a) set up the suite from the shared upstream and run
     it (recommended: the same checks as CI), or (b) check **directly** with the folder adapters and direct tool runs
     (step 3), with the coverage limits stated. Without the suite there is no CI gate to mirror, so the verdict is a
     priority list (section 5).
2. **Suite version.** Read `version` from `tests/package.json`. If it is older than the shared upstream's suite (or than
   1.4.0 when the upstream isn't known), say so and recommend syncing `tests/` and re-running: older suites lack lanes
   (1.2.0 has no `browser` or `deps` lane) and report differently (see the audit skills' version notes).
3. **Preflight first:** `drush utest:check-config --base-url=<BASE_URL>`. Show every FAIL with its fix hint (Node
   version, `drush utest:js-install`, `drush utest:browsers`, TLS trust via `NODE_EXTRA_CA_CERTS`, `BASE_URL`,
   sitemap, `A11Y_*` and `UTEST_CUSTOM_*` values) before any lane runs. Missing tooling: offer setup (recommended) or
   the direct path.
4. **Fresh reports?** A lane report whose `generated_at` is newer than the branch's last change, from a lane that
   completed, is used as is. A missing or older file is not a result: re-run that lane.

## 2. Establish scope

- **Review scope** = the branch's **changed custom code**: the delta you're about to merge (`git diff <base>...HEAD`,
  base usually `main`). If no base is resolvable, review the touched custom modules, themes and profiles.
- **Target.** If `{{args}}` names a module, theme or profile (machine name or path; find it by its `*.info.yml`, as
  custom code can sit in grouping folders), narrow to it and run the scoped lanes against the same target:
  `--modules=<a,b>` / `--themes=<a,b>` / `--profiles=<a,b>`. Scoped runs write under `test-reports/scoped/<lane>/custom/`
  (`scoped/lint/custom/lint/`, `scoped/phpunit/custom/phpunit/`, `scoped/browser/custom/browser/`): read those files,
  not the unscoped ones.
- **Watch the environment:** `UTEST_CUSTOM_MODULES` / `_THEMES` / `_PROFILES` scope a plain lane run silently.
  Precedence: flags > environment > all custom code. `--ignore-scope` forces all custom code; `utest:all` always runs
  lint and PHPUnit on all custom code. Say which scope actually ran.
- **Owner.** Each finding and each changed file is **site code** or **common code** (custom code from a shared
  upstream). On a downstream site, a branch that edits common code is flagged: the next upstream sync overwrites it,
  and the change belongs upstream. In the upstream repository itself, common code is site code.
- Custom code only for the review; never core, contrib, `vendor/` or `node_modules/`.

## 3. Run the checks (changes no code)

A full, fresh `drush utest:all` run covers every lane below at once: read its lane table (stdout) or
`test-reports/index.html`. Otherwise run the lanes one by one:

- **Accessibility** (gating) → invoke **drupal-accessibility-audit** (needs a reachable `BASE_URL`).
- **Browser specs** (gating) → `drush utest:playwright` (scoped with the target flags). Each failed spec is a
  `serious` finding in the `browser` lane and fails the build. Not in 1.2.0.
- **Secret scanning** (gating in CI, outside the lint lane) → `gitleaks detect --source=. --log-opts="<base>..HEAD"
  --redact`, plus `--config=tests/code-quality/security/.gitleaks.toml` when that file exists. If gitleaks isn't
  installed, say "secret scanning not performed"; that is not a pass.
- **Code quality** (advisory) → invoke **drupal-code-quality-audit**.
- **PHPUnit** (advisory, report-only in the suite) → run the target's Unit + Kernel tests:
  - **Suite present** → `drush utest:phpunit` (scoped with the target flags), same as CI.
  - **No suite** → if the target has test classes (`<module>/tests/src/{Unit,Kernel}`), run them directly **without
    writing any file into the site**: pass the database in the environment and use core's shipped config as is:

    ```bash
    SIMPLETEST_DB="sqlite://localhost/$(mktemp -d)/phpunit.sqlite" \
      vendor/bin/phpunit -c web/core/phpunit.xml.dist <target>/tests
    ```

    The shell value wins over the empty one in `phpunit.xml.dist`; the two slashes after `localhost` make the path
    absolute. If the site already has its own PHPUnit config, use that. Unit always runs; Kernel needs the
    `pdo_sqlite` extension. See **drupal-phpunit-tests**.
  - An *infra* skip (missing dev dependencies, no `pdo_sqlite`) is not a pass: record that tests existed but couldn't
    run.
- **Dependency advisories** (advisory, report-only) → `drush utest:deps` (needs network) where the suite ships it. Without the
  lane (no suite, 1.2.0, or a suite without `utest:deps`), `composer audit` reads the lock file without changing it. Advisories are site-level: they include core
  and contrib packages.

## 4. Review the craft: what the tools miss

Review the changed custom code against **drupal-coding-standards**: the issues linters don't flag:

- **DI**: constructor injection, **no `\Drupal::service()` in classes**.
- **Modern idioms**: PHP attributes (not annotations), `#config_target` on config forms, OOP `#[Hook]` where it fits
  (with the 10.x procedural caveat).
- **Translatable strings** everywhere, including Twig.
- **Naming**: service/route/plugin/permission/config conventions; unique machine-name-derived namespace.
- **Docs & comments**: Doxygen doc-blocks, balanced inline comments, README/doc-file standard.
- **Themes**: inherit framework assets from the base theme, never bundle a duplicate/EOL copy.
- **Secrets**: none hard-coded or committed.

This is a *standards* review, not a deep bug hunt; for correctness/bug review, defer to the built-in **/code-review**.

## 5. Verdict

Lead with **start of run** (suite version, `check-config` FAILs) and **coverage**: per lane, completed / incomplete /
not run, with reasons, and the scope that ran. A lane with no findings file, or an old one, is **incomplete**, never
clean.

- **Blocking (what the suite and CI fail on):**
  - accessibility findings that are **legally required** (WCAG 2.0/2.1 A/AA) at the lane's gate severities (by
    default `critical`, `serious`);
  - failed **browser** specs;
  - **secrets** found by gitleaks;
  - review-found **security defects**: a hard-coded or committed secret, an access bypass.

  Label each blocker with its owner (site code, common code, core/contrib, content, third-party) and whether this
  branch's changes touch it, so pre-existing blockers are clear.
- **Advisory (reported, does not block):**
  - code-quality findings, critical and serious first, marked "advisory: the suite does not block a merge on lint";
  - **failing PHPUnit tests**, shown prominently, marked "report-only in the suite; recommended to fix before merge";
  - **dependency advisories**: critical and serious listed in their own section, once (not repeated from lint's
    `composer` engine);
  - accessibility findings that are recommended (WCAG 2.2), aspirational (AAA, best practice) or below the gate
    severities;
  - edits to common code on a downstream site;
  - the standards-review craft items (DI, comments, naming, an OOP-hook opportunity, etc.).

End with one line:

- **GO**: no blockers, and every gating check completed;
- **NO-GO: N blocker(s)**: then the blocker list;
- **NOT VERIFIED**: no blockers found, but a gating check (an accessibility lane, `browser`, gitleaks) is incomplete,
  stale or not run; name it and the command to run it.

Then the advisory list. **Without the suite** there is no CI gate: give the same lists as "must fix" and "should fix"
instead of GO / NO-GO, and say so.

## 6. Stop

Read-only; never changes code, commits or pushes. Next steps:

- Fix blockers or advisory items → **/drupal-remediate** (or the matching remediation skill).
- Address standards items → the relevant skill (`drupal-coding-standards`, `drupal-module-scaffold`, etc.).
- Missing test coverage → **drupal-phpunit-tests**. Deep bug review → **/code-review**.
- Old suite → sync `tests/` from the shared upstream and run the check again.

## Skills Required

- drupal-code-quality-audit
- drupal-accessibility-audit
- drupal-coding-standards
- drupal-phpunit-tests
