# Severity Levels and Gating

The scale for `severity` and `impact_category`, what gates, and how to map native tool output when there is no suite
report. Read this when you build an envelope from a direct tool run, or when you state a verdict.

## Scale

Four levels, matching the suite schema. There is no `info` level.

| Severity | Meaning |
| --- | --- |
| `critical` | A security vulnerability, a leaked secret, or an accessibility barrier that fully blocks a user. |
| `serious` | A real defect: type errors, behavior-affecting code issues, confirmed WCAG A/AA failures. |
| `moderate` | A genuine issue with lower impact: most style rules, WCAG AAA, best practice. |
| `minor` | Cosmetic: whitespace, formatting, ordering, spelling. |

Advisory and "can't tell" signals (Alfa `cantTell`, pa11y notices) become `minor` + tag `needs-review`.

## Severity is not fixability

Severity drives priority. `fix.autofixable` and `fix.confidence` drive automation. A `minor` whitespace issue is
safely autofixable; a `critical` type error never is. Never pick what to auto-apply from severity.

## Gating

Report every severity. Gate only on what each lane says it gates on.

| Lane or source | Gates? | Rule |
| --- | --- | --- |
| Accessibility lanes (axe, Alfa, pa11y, reflow, meta-viewport) | Yes | Findings at the lane's `gate.severities` (default `critical`, `serious`) **and** tier `legal`. `recommended`, `aspirational` and `needs-review` never gate. |
| `browser` (Playwright specs) | Yes | Every failed spec gates. A failed spec can be an accessibility check inside a functional test: show it to the accessibility audit too. |
| Lint (code quality) | **No** | Advisory. Show `critical`/`serious` first and say "advisory: the suite does not block on lint". |
| PHPUnit | **No** | Report-only (`gate.fails_build: false`). Failing tests are shown prominently but don't block. |
| Dependencies (`deps`, `composer audit`, `npm audit`) | **No** | Report-only. List critical and serious advisories in their own section. |
| Secrets (gitleaks, direct run only) | **No**, but **fix first** | `critical`. Always shown at the top: remove the secret and rotate it. |
| Direct runs without a suite (`cms-*` skills) | Same rules | No CI exists, so the verdict is a priority list, not a merge block: "must fix" = gating accessibility findings; everything else is advisory. |

`profile.severity_levels` (for example `["critical", "serious"]`) is the **gate** set. It does not limit reporting:
lanes report all four severities. Zero `moderate` findings under that setting does not mean `moderate` was skipped.

## When to map severity yourself

- **Suite report:** trust the emitted `severity`. Do not re-map and do not apply the floor below: gating must match
  the suite's own. When a confirmed A/AA failure arrives below `serious` (for example Alfa SIA-R69 contrast as
  `moderate`), keep the severity and list it as "legal, below the gate severity" in the audit.
- **Direct tool run or raw tool output:** map with the tables below.

### Code-quality engines

| Engine | Native signal | Severity |
| --- | --- | --- |
| phpcs (Drupal, DrupalPractice, WordPress coding standards) | error / warning | `serious` / `moderate` |
| phpstan | reported error | `serious` |
| deprecations (phpstan deprecation rules, drupal-check) | deprecated API removed in the next major | `serious` |
| eslint | 2 (error) / 1 (warning) | `serious` / `moderate` |
| eslint | "File ignored because of a matching ignore pattern" | not a finding: the file was not linted (see `lint-fix-heuristics.md`) |
| stylelint | error / warning | `moderate` / `minor`; `a11y/*` plugin rules `serious` + tag `a11y` |
| twig (twigcs, htmlhint) | error / warning | `moderate` / `minor`; accessibility markup rules (`alt-require`, `id-unique`, label rules) `serious` + tag `a11y` |
| yaml | parse error / style | `serious` / `minor` |
| config, permissions | as emitted by the suite | keep |
| cspell | unknown word | `minor` |
| markdownlint, editorconfig | any | `minor` (MD059 link text: `moderate` + tag `a11y`) |
| actionlint | error | `serious` |
| shellcheck | error / warning / info | `serious` / `moderate` / `minor` |
| composer validate | invalid schema or lock drift | `serious` |
| composer audit, npm audit | critical-high / medium / low | `critical` / `serious` / `moderate`, `impact_category: security`, tag `dependency` |
| gitleaks | any secret | `critical`, `impact_category: security` |

`impact_category` is `code-quality` for lint, `security` for advisories and secrets.

### Accessibility engines

| Engine | Native signal | Severity |
| --- | --- | --- |
| axe-core | impact critical / serious / moderate / minor | same |
| axe-core | rule tagged `best-practice` only | at most `moderate` |
| Alfa | failed, criterion A or AA | `serious` |
| Alfa | failed, criterion AAA only | `moderate` |
| Alfa | `cantTell` | `minor` + `needs-review` |
| pa11y | error | `serious` |
| pa11y | **warning** | `moderate` + `needs-review`. A manual-check prompt, not a confirmed failure. |
| pa11y | notice | `minor` + `needs-review` |
| reflow (SC 1.4.10) | horizontal scroll or lost content at 320 CSS px | `serious` |
| meta-viewport (SC 1.4.4) | `user-scalable=no` or `maximum-scale` below 2 | `serious` |

pa11y in suite reports: the findings file drops pa11y's `type`. A pa11y `moderate` finding there **is a warning**.
When the raw `pa11y-report.json` sits next to it, read `type` from it.

`impact_category` for accessibility: `screen-reader`, `keyboard`, `low-vision` by who is affected; `content` for
content semantics; `uncategorized` only when truly unknown (pa11y defaults to it: refine it).

## Conformance floor

Applies to **direct tool runs** and **confirmed failures only**: never to suite reports, `needs-review`, pa11y
warnings or notices, or Alfa `cantTell`.

- A or AA criterion -> at least `serious`.
- AAA criterion -> at least `moderate`.
- Best practice, no criterion -> at most `moderate`.

When one finding lists several criteria at different levels, the **lowest** level decides (A or AA beats AAA).

## Tags

- WCAG: `wcag2a`, `wcag2aa`, `wcag21a`, `wcag21aa`, `wcag22a`, `wcag22aa`, `wcag2aaa`, `best-practice`.
- Code: `coding-standard`, `type-safety`, `formatting`, `spelling`, `workflow`, `deprecation`, `dependency`, `security`.
- Cross-domain: `a11y` on code findings that are accessibility defects (stylelint `a11y/*`, htmlhint `alt-require`,
  markdownlint MD059). Accessibility audits list them as file-located accessibility findings.
- Review state: `needs-review`, `inconclusive`, `false-positive`.
