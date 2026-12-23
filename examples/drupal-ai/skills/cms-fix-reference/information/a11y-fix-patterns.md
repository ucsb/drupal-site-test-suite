# Accessibility Fix Patterns

How to fix the accessibility issues automated engines find most often, and where the fix usually lives. Read this
when filling `fix` in an accessibility diagnostic, or when proposing a change in remediation.

## Rules for every fix

1. **Native HTML before ARIA.** A `<button>` beats `<div role="button" tabindex="0">`. Add ARIA only when no native
   element does the job, and never to override correct native semantics.
2. **Keep meaning and behavior.** Alt text describes the actual image; a relabel keeps the visible label words in the
   accessible name (2.5.3); a contrast fix keeps the design intent.
3. **Fix the source once.** A template, component or design token fixes every page; one page's markup fixes one.
   Change colour tokens or variables, not single rules. Edit `.scss`, not compiled `.css`.
4. **Content is the content owner's decision.** Alt text, link text and headings typed by editors are content edits.
   Propose the words; a template fallback can stop empty values from rendering.
5. **Almost nothing is mechanical.** Only the viewport fix below is `confidence: high`. Everything else is `medium` or
   `low` and needs the user to confirm the wording, semantics or design.

## Tracing a page finding to source

A page finding gives a URL, a selector (CSS, or XPath from Alfa) and often a snippet.

1. Find a distinctive class, ID or text in the snippet or selector. For XPath, open the page and resolve the node, or
   use the snippet.
2. Search custom code for it. Then by CMS:
   - **Drupal 8–11:** templates are Twig in the theme or module `templates/`. Turn on Twig debug in a local
     environment to see the template name and suggestions in HTML comments. Region and page structure: `page.html.twig`;
     `<head>` and viewport: `html.html.twig`; content: `node--*`, `field--*`, `block--*`, `views-view-*`, `paragraph--*`.
     Components may be single-directory components (`components/<name>/`).
   - **Drupal 7:** `*.tpl.php` templates and `template.php` preprocess functions in the theme.
   - **WordPress:** classic themes: PHP templates, `template-parts/`, `functions.php` (enqueued assets, filters);
     block themes: `templates/*.html`, `parts/*.html`, `patterns/`, `theme.json`; blocks: `block.json` + render
     callback or saved markup. A template saved in the database (Site Editor) overrides the theme file: check before editing.
3. No match in custom code: it is core, contrib, third-party or content (`ownership-and-scope.md`).
4. After editing a template, the CMS cache must be cleared before re-checking (Drupal: `drush cr`; WordPress: any page
   cache plugin), and theme assets rebuilt when the theme has a build step.

## Patterns

| Issue | Criterion | Usual source | Fix | Strategy / confidence |
| --- | --- | --- | --- | --- |
| Image without alt (`image-alt`, H37, SIA-R2) | 1.1.1 A | Content (media alt field), template printing `<img>` | Meaningful alt for informative images; `alt=""` for decorative ones. In templates, print the media alt field; never hard-code a filename. Make the media alt field required | `content-edit` or `template-edit` / medium |
| Linked image or icon link without name (`link-name`, H30) | 2.4.4 A, 4.1.2 A | Template, menu, icon component | Alt on the image that says where the link goes, or visually hidden text in the link; hide the icon (`aria-hidden="true"`) | `template-edit` / medium |
| Button without name (`button-name`) | 4.1.2 A | Component template, JS widget | Visible text, or `aria-label` for icon-only buttons, matching the icon's meaning | `template-edit` / medium |
| Form field without label (`label`, H44, F68) | 1.3.1 A, 4.1.2 A | Form template, search block, custom form markup | `<label for>` tied to the field `id`; visually hidden label when the design has none; `placeholder` is not a label | `template-edit` / medium |
| Low text contrast (`color-contrast`, G18, G145, SIA-R69) | 1.4.3 AA | Theme CSS tokens | Text 4.5:1 (3:1 for large text: 24 px, or 18.66 px bold). Change the token; check hover, focus and visited states too | `css-edit` / medium |
| Low non-text contrast (focus rings, field borders, icons) | 1.4.11 AA | Theme CSS | 3:1 against adjacent colours | `css-edit` / medium |
| Focus not visible (`outline: none`, stylelint `a11y/no-outline-none`, `selector-pseudo-class-focus`) | 2.4.7 AA | Theme CSS | Never remove the outline without a replacement; use `:focus-visible` with a 3:1 ring | `css-edit` / medium |
| Duplicate ID that breaks a label or ARIA reference (`duplicate-id-aria`) | 4.1.2 A | Template rendered more than once per page | Generate unique IDs (Drupal: `html_id` filter or `Html::getUniqueId()`; WordPress: `wp_unique_id()`) | `template-edit` / medium |
| Duplicate ID with no reference (`duplicate-id`, SIA-R3, F77) | 4.1.1 (obsolete) | Same | Fix if cheap; tier `needs-review` | `template-edit` / low |
| Missing landmarks or skip link (`region`, `bypass`, `landmark-*`) | 2.4.1 A, best practice | Page template | One `<main id="main-content">`, `<header>`, `<nav aria-label>`, `<footer>`; a skip link as the first focusable element, pointing at an element that exists | `template-edit` / medium |
| Heading order and missing H1 (`heading-order`, SIA-R53, SIA-R61) | best practice, 1.3.1 | Template heading levels, content | Fix the level in the template or component; don't style by heading level | `template-edit` / medium |
| Page language missing or wrong (`html-has-lang`) | 3.1.1 A | Page or document template | Print the site language on `<html lang>` | `template-edit` / medium |
| Page title missing or generic (`document-title`) | 2.4.2 A | Metadata configuration, document template | Unique, descriptive `<title>` per page | `config-edit` / medium |
| Link text not descriptive ("Read more", H77–H81, markdownlint MD059) | 2.4.4 A | Template, content | Include the target in the link text, or visually hidden context ("Read more<span class="visually-hidden"> about X</span>") | `template-edit` or `content-edit` / medium |
| Empty link or anchor target (`#main-content` with no target) | 2.4.1 A, 2.4.4 A | Page template | Give the target element the matching `id`; remove empty links | `template-edit` / medium |
| Table without headers, empty header cells, empty rows (`th-has-data-cells`, SIA-R68) | 1.3.1 A | Content tables, views templates | `<th scope>` for headers; `<caption>`; no layout tables; remove empty rows | `content-edit` or `template-edit` / medium |
| Content overflows at 320 px (reflow) | 1.4.10 AA | Theme CSS layout, wide tables or embeds | Fluid widths, `max-width: 100%` on media, wrap long words, horizontally scrollable wrapper for data tables (scroll inside the table only), no fixed widths | `css-edit` / medium |
| Zoom blocked (`meta-viewport`: `user-scalable=no`, `maximum-scale<2`) | 1.4.4 AA | Document template or theme setting | `<meta name="viewport" content="width=device-width, initial-scale=1">` | `template-edit` / **high** (when the tag is in site code) |
| Text spacing overrides (`avoid-inline-spacing`) | 1.4.12 AA | Inline styles in templates | Move spacing to CSS without `!important` | `css-edit` / medium |
| Motion without reduced-motion handling (stylelint `media-prefers-reduced-motion`) | 2.3.3 AAA, best practice | Theme CSS, JS animations | Wrap animation in `@media (prefers-reduced-motion: no-preference)` or turn it off under `reduce` | `css-edit` / medium |
| Small text (stylelint `font-size-is-readable`) | best practice | Theme CSS | Body text at least 16 px equivalent, using relative units | `css-edit` / medium |
| Content in CSS `content:` (stylelint `content-property-no-static-value`) | 1.3.1 A when meaningful | Theme CSS | Meaningful text in the markup; CSS content only for decoration | `css-edit` / low |
| Target too small (`target-size`) | 2.5.8 AA (2.2) | Theme CSS | At least 24 × 24 CSS px, or enough spacing | `css-edit` / medium |
| Iframe without title (`frame-title`) | 4.1.2 A | Embed template or embed code in content | `title` that names the embedded content | `template-edit` or `content-edit` / medium |
| ARIA misuse (`aria-*` rules, `nested-interactive`) | 4.1.2 A | Component templates, JS | Remove invalid ARIA; use the native element; don't nest interactive elements | `template-edit` / low |
| Autocomplete missing on personal data fields (`autocomplete-valid`) | 1.3.5 AA | Form templates or form API code | Correct `autocomplete` tokens (`email`, `given-name`, …) | `template-edit` / medium |
| Scrollable region not keyboard reachable (`scrollable-region-focusable`) | 2.1.1 A | Component template | `tabindex="0"` plus a role and label on the scroll container, or remove the scroll | `template-edit` / medium |
| Video without captions (`video-caption`) | 1.2.2 A | Content, media | Captions track; content owner provides captions | `content-edit` / low |

## Third-party and content findings

- **Third-party embeds** (video, maps, chat, forms from a vendor): fix what the site controls (iframe `title`,
  placement, a text alternative); report the rest to the vendor.
- **Content findings**: list them for the content owner with the page URL and the exact change. A template fallback is
  site code and can prevent the issue for every future item (for example, don't render an image when its alt field is empty).

## Not automatable

Automated tools check roughly a third of WCAG. Every remediation report ends with the manual checks: screen reader
(VoiceOver, NVDA), keyboard only (order, visible focus, no traps), 200% zoom and 320 px reflow, and a contrast check of
states the tools can't see (hover, focus, error).
