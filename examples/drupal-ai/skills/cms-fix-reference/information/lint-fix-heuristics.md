# Lint Fix Heuristics

Which code-quality findings a fixer can repair safely, how to run the fixer, and which findings are false positives.
Read this when filling `fix` in a code-quality diagnostic, and before remediation runs any fixer.

## Fixability per engine

The suite's findings files carry no per-message fixable flag, and `fix_hint` "Run phpcbf" appears on sniffs phpcbf
cannot fix. When a direct tool run reports fixability (phpcs JSON `fixable`, ESLint `fix` objects), use that and tag
`autofix:available` or `autofix:none`. Otherwise use this table.

| Engine | Strategy | Confidence | Notes |
| --- | --- | --- | --- |
| phpcs | `phpcbf` | `high` for whitespace, indentation, array syntax, line endings, use-statement order, braces; `low` and `manual` for `*.Commenting.*`, naming, logic and DrupalPractice sniffs | phpcbf fixes only sniffs that implement a fixer; check with a dry run (`phpcbf` on a scratch copy, or `phpcs --report=diff`) |
| phpstan | `manual` | — | Type and undefined-behavior errors. Never autofix |
| deprecations | `manual` | — | Port off the API per its change record |
| references | `manual` | `low` | Broken asset path or missing library attachment |
| config, permissions | `config-edit` | `low` | Configuration or permission definition problems; review each |
| eslint | `eslint-fix` | `high` for rules ESLint marks fixable (formatting, `prefer-const`, quotes); `manual` for logic, `no-undef`, `max-nested-callbacks`, accessibility rules | ESLint 10 flat config |
| stylelint | `stylelint-fix` | `high` for notation and formatting rules (`color-hex-length`, `color-function-alias-notation`, `color-function-notation`, `alpha-value-notation`, `length-zero-no-unit`, `declaration-empty-line-before`); `medium` for `property-no-deprecated`, `declaration-property-value-keyword-no-deprecated`, `block-no-redundant-nested-style-rules`; `manual` for `a11y/*` and `selector-*` specificity rules | stylelint 18. In SCSS, `no-descending-specificity` and `no-duplicate-selectors` are off |
| twig (twigcs) | `manual` | `medium` | Template coding standard; spacing judgment |
| twig (htmlhint) | `template-edit` | `medium` | Markup rules. Check for Twig comments first (below) |
| yaml | `manual` (parse) / `editorconfig-fix` (style) | `low` / `medium` | Broken YAML can't be fixed safely |
| markdownlint | `markdownlint-fix` | `high` for most style rules; MD059 (link text) `manual`, accessibility; MD060 (table column style) `high` | markdownlint 0.42 |
| editorconfig | `editorconfig-fix` | `high` | Trailing whitespace, final newline, indentation |
| cspell | `cspell-add-word` or `typo-fix` | `medium` | A real word goes in the site word list; a typo gets fixed. A person decides |
| actionlint, shellcheck | `manual` | — | Workflow and shell logic |
| composer validate | `composer-lock-refresh` | `medium` | Lock drift; review the lock diff |
| composer audit, npm audit | `dependency-update` | `low` | A version bump can change behavior. Report-only; propose the update |
| gitleaks | `manual` | — | Remove the secret **and rotate it**. Deleting the line is not a fix: it is still in git history |

## Fixer commands

Run fixers with the project's configuration so fixes match what the audit checked.

| Fixer | Suite configuration (`tests/code-quality/…`) | Without the suite |
| --- | --- | --- |
| `phpcbf` | `static-analysis/phpcs.xml.dist` | Project `phpcs.xml(.dist)`, else `--standard=Drupal,DrupalPractice` (Drupal) or `--standard=WordPress` (WordPress) with the custom paths and PHP, module, inc, install, theme and profile extensions |
| `eslint --fix` | `linting/eslint.config.js` (flat config) | Project config; else don't run (report skipped) |
| `stylelint --fix` | `linting/.stylelintrc.json` | Project config |
| `markdownlint --fix` | `linting/.markdownlint.json` | Project config |
| phpstan (check only) | `static-analysis/phpstan.neon` (level 2) | Level 2 with `phpstan-drupal` and `phpstan-deprecation-rules` when installed |
| cspell words | add to `spelling/.cspell/site-words.txt`, one word per line, sorted. Never edit `upstream-words.txt`. The file may be git-ignored by the upstream: tell the user it needs `git add -f` | Project `cspell` config `words`, or its word file |

Never install a tool into the site (no `npm i`, no `composer require`) to run a fixer. A Node tool may run through
`npx --yes <tool>` after the user agrees (it downloads to the npm cache, not the site); offline, report the tool as
skipped with the command.

## Known false positives and non-findings

| Signal | What it is | Action |
| --- | --- | --- |
| `lint:eslint:parsing-error` with "File ignored because of a matching ignore pattern" | ESLint was handed a file its config ignores (vendored or minified JS). The file was **not** linted | Drop the location with `drop: not-linted`; list the files in coverage; never edit them |
| htmlhint markup rule (`id-unique`, `alt-require`, …) on a `.twig` file | htmlhint reads raw Twig, including markup inside `{# … #}` comments | Open the file; if the flagged markup sits inside a Twig comment, `drop: false-positive`. Decide by reading, the same way every time |
| Findings in compiled CSS (a `.css` with a `.css.map` sibling, `dist/`, `build/`) | Build output; the source is linted separately | `drop: generated`; fix the source |
| Findings in git-ignored paths (`tests/test-results/**`) | Local artifacts | `drop: git-ignored` |
| `composer:audit` advisories in lint and the same advisories in a dependency lane | One problem reported twice | Keep the dependency copy; `drop: duplicate-of:<id>` on the lint copy; don't count it toward any lint verdict |

## Accessibility findings inside lint

Stylelint `a11y/*` rules, htmlhint `alt-require` and markdownlint MD059 are accessibility defects with a file and line.
Tag them `a11y`, keep them in the code-quality audit, and list them in the accessibility audit as file-located findings.
Fix them with `a11y-fix-patterns.md`.

## Where code-quality fixes go

Keep code-quality changes apart from accessibility changes (separate commits or branches, made by the developer), so
each diff stays reviewable.
