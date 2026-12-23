# WCAG Tiers

How to turn a finding's WCAG data into a tier: **legal**, **recommended**, **aspirational** or **needs-review**. The tier
decides priority and, with severity, whether an accessibility finding gates. Read this in the diagnostic step of an
accessibility audit.

## Tiers

| Tier | Criteria | Gates? |
| --- | --- | --- |
| `legal` | WCAG 2.0 and 2.1, Level A and AA: the bar current accessibility rules require | Yes, at the lane's gate severities |
| `recommended` | Criteria **new in WCAG 2.2**, Level A and AA (for example 2.5.8 Target Size) | No. Strongly recommended: where rules are heading |
| `aspirational` | Level AAA, and best-practice rules with no criterion | No |
| `needs-review` | Manual-check prompts (pa11y warnings and notices, Alfa `cantTell`), unclassified rules, 4.1.1 Parsing | No |

**The tier comes from each finding's own criterion, never from the profile that ran.** The profile says what was
tested (coverage), not what a finding is. A WCAG2AAA pa11y run can report a 1.4.3 (AA) failure: that is `legal`.

**4.1.1 Parsing** is obsolete in WCAG 2.2 and, by the WCAG 2.1 errata, always satisfied for HTML. Tier it
`needs-review`, never gating. Duplicate IDs that break an accessible name or relationship are failures of 1.3.1 or
4.1.2 instead: tier those by that criterion.

## Success criteria by version and level

### WCAG 2.0

| Level | Criteria |
| --- | --- |
| A | 1.1.1, 1.2.1, 1.2.2, 1.2.3, 1.3.1, 1.3.2, 1.3.3, 1.4.1, 1.4.2, 2.1.1, 2.1.2, 2.2.1, 2.2.2, 2.3.1, 2.4.1, 2.4.2, 2.4.3, 2.4.4, 3.1.1, 3.2.1, 3.2.2, 3.3.1, 3.3.2, 4.1.1 (obsolete), 4.1.2 |
| AA | 1.2.4, 1.2.5, 1.4.3, 1.4.4, 1.4.5, 2.4.5, 2.4.6, 2.4.7, 3.1.2, 3.2.3, 3.2.4, 3.3.3, 3.3.4 |
| AAA | 1.2.6, 1.2.7, 1.2.8, 1.2.9, 1.4.6, 1.4.7, 1.4.8, 1.4.9, 2.1.3, 2.2.3, 2.2.4, 2.2.5, 2.3.2, 2.4.8, 2.4.9, 2.4.10, 3.1.3, 3.1.4, 3.1.5, 3.1.6, 3.2.5, 3.3.5, 3.3.6 |

### New in WCAG 2.1

| Level | Criteria |
| --- | --- |
| A | 2.1.4, 2.5.1, 2.5.2, 2.5.3, 2.5.4 |
| AA | 1.3.4, 1.3.5, 1.4.10, 1.4.11, 1.4.12, 1.4.13, 4.1.3 |
| AAA | 1.3.6, 2.2.6, 2.3.3, 2.5.5, 2.5.6 |

### New in WCAG 2.2

| Level | Criteria |
| --- | --- |
| A | 3.2.6, 3.3.7 |
| AA | 2.4.11, 2.5.7, 2.5.8, 3.3.8 |
| AAA | 2.4.12, 2.4.13, 3.3.9 |

2.0 and 2.1 A/AA -> `legal`. 2.2-new A/AA -> `recommended`. Any AAA -> `aspirational`.

## Getting the criterion

Work down this list and stop at the first that gives an answer:

1. **`wcag_criteria` with numbers:** use them.
2. **`wcag_criteria` with names** (Alfa: `"2.4.4 Link Purpose (In Context)"`): take the leading number.
3. **Several criteria at different levels** (Alfa SIA-R11: 2.4.4 A + 2.4.9 AAA; SIA-R69: 1.4.3 AA + 1.4.6 AAA): the
   **lowest level** decides. The finding is `legal` because it fails the A/AA criterion.
4. **pa11y code** (`WCAG2AA.Principle1.Guideline1_4.1_4_3.G18.Fail`): the `1_4_3` part is the criterion (1.4.3). The
   `WCAG2AA.`/`WCAG2AAA.` prefix is the **standard that ran**, not the criterion's level: look the level up in the table above.
5. **reflow, meta-viewport IDs** encode the criterion (`reflow:1.4.10:<path>`, `meta-viewport:1.4.4:<reason>`).
6. **axe without tags:** suite axe findings carry no WCAG data. Use the axe table below.
7. **Alfa `["Unknown"]`:** the Alfa rule has no WCAG mapping. Use the Alfa table below.
8. Nothing matches: tier `needs-review`. Never guess a tier that would change gating.

## axe-core rules (fallback when the report has no tags)

From axe-core 4.x rule tags. When the report or raw axe output carries `tags`, use those instead.

| Criterion (level) | axe rules |
| --- | --- |
| 1.1.1 (A) | `image-alt`, `input-image-alt`, `object-alt`, `role-img-alt`, `svg-img-alt`, `area-alt`, `aria-meter-name`, `aria-progressbar-name` |
| 1.2.2 (A) | `video-caption` |
| 1.3.1 (A) | `definition-list`, `dlitem`, `list`, `listitem`, `td-headers-attr`, `th-has-data-cells`, `aria-required-children`, `aria-required-parent` |
| 1.3.4 (AA, 2.1) | `css-orientation-lock` |
| 1.3.5 (AA, 2.1) | `autocomplete-valid` |
| 1.4.1 (A) | `link-in-text-block` |
| 1.4.2 (A) | `no-autoplay-audio` |
| 1.4.3 (AA) | `color-contrast` |
| 1.4.4 (AA) | `meta-viewport` |
| 1.4.6 (AAA) | `color-contrast-enhanced` |
| 1.4.12 (AA, 2.1) | `avoid-inline-spacing` |
| 2.1.1 (A) | `scrollable-region-focusable`, `frame-focusable-content`, `server-side-image-map` |
| 2.2.1 (A) | `meta-refresh` |
| 2.2.2 (A) | `blink`, `marquee` |
| 2.4.1 (A) | `bypass` |
| 2.4.2 (A) | `document-title` |
| 2.4.4 (A) | `link-name`, `area-alt` |
| 2.4.9 (AAA) | `identical-links-same-purpose` |
| 2.5.3 (A, 2.1) | `label-content-name-mismatch` |
| 2.5.8 (AA, 2.2) | `target-size` |
| 3.1.1 (A) | `html-has-lang`, `html-lang-valid`, `html-xml-lang-mismatch` |
| 3.1.2 (AA) | `valid-lang` |
| 3.3.2 (A) | `form-field-multiple-labels` |
| 4.1.2 (A) | `aria-allowed-attr`, `aria-command-name`, `aria-conditional-attr`, `aria-deprecated-role`, `aria-hidden-body`, `aria-hidden-focus`, `aria-input-field-name`, `aria-prohibited-attr`, `aria-required-attr`, `aria-roles`, `aria-toggle-field-name`, `aria-tooltip-name`, `aria-treeitem-name`, `aria-valid-attr`, `aria-valid-attr-value`, `button-name`, `duplicate-id-aria`, `frame-title`, `input-button-name`, `label`, `link-name`, `nested-interactive`, `select-name`, `summary-name` |
| best practice | `region`, `landmark-*`, `heading-order`, `page-has-heading-one`, `empty-heading`, `empty-table-header`, `image-redundant-alt`, `label-title-only`, `skip-link`, `tabindex`, `accesskeys`, `aria-allowed-role`, `aria-dialog-name`, `aria-text`, `frame-title-unique`, `presentation-role-conflict`, `scope-attr-valid`, `table-duplicate-name`, `meta-viewport-large` |

A rule not in this table: `needs-review`.

## Alfa rules reported as `["Unknown"]`

Alfa gives no criterion for these rules: they are Alfa best-practice checks.

| Rule | What it checks | Tier |
| --- | --- | --- |
| SIA-R53 | Headings are structured (no skipped levels) | `aspirational` (best practice; related to 1.3.1) |
| SIA-R61 | The document starts with a level-1 heading | `aspirational` |
| SIA-R78 | Content between headings | `aspirational` |
| SIA-R79 | Use of `<pre>` elements | `aspirational`. Often fires on a **printed error backtrace**: check whether the page is an error page first (`ownership-and-scope.md`) |

Any other `Unknown` Alfa rule: `needs-review`, and list it so the table can be extended.

## Profiles (suite reports)

The suite's profile presets, by tag set. They describe **what ran**.

| Profile | Tags |
| --- | --- |
| `strict` | `wcag2a`, `wcag21a` |
| `standard` | `wcag2a`, `wcag2aa`, `wcag21a`, `wcag21aa` |
| `comprehensive` (local default) | standard + `wcag2aaa`, `wcag21aaa`, `wcag22a`, `wcag22aa`, `best-practice` |
| `custom` | the tags in `A11Y_CUSTOM_TAGS`. The suite's CI runs `custom` with `wcag2a,wcag2aa,wcag21a,wcag21aa,best-practice` and severity levels `critical,serious` |

The pa11y lane writes no `profile`. Its standard shows in the rule prefix (`WCAG2AA.`, `WCAG2AAA.`). Say which profile
or standard each lane ran, per lane.

## Suite version notes

- Suites before 1.4.0: Alfa ignored the profile and ran every rule, so even a `standard` Alfa file holds AAA and 2.2
  findings, plus SIA-R3 (4.1.1) and SIA-R83, which 1.4.0 removed. Tier those reports per finding, never by the lane's
  profile; SIA-R3 is `needs-review`.
