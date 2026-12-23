# Ownership and Scope

Who owns the code a finding points to, and what may be edited. Read this before attributing a finding, and before
any remediation step writes a file.

## Principle

Audit all custom code. Edit only code this site owns. Everything else is reported with the right owner, never edited.

## Attribution values

| `attribution` | Means | Remediation |
| --- | --- | --- |
| `custom` + `owner: site` | Custom code added to this site only | Fix here, after asking |
| `custom` + `owner: common` | Custom code that comes from a shared upstream (a distribution, a shared theme, an organization upstream) and is synced into many sites | On a downstream site: **don't edit**. Tell the developer the upstream maintainers fix it there; offer an issue text for them. In the upstream repository itself: fix like site code |
| `custom` + `owner: null` | Custom, but which owner is unknown | Ask once (below), then treat as site or common |
| `upstream` | CMS core, contributed or third-party packages (Drupal contrib, WordPress.org plugins and themes, Composer and npm packages) | Never edit. Report as "out of our control"; suggest a version update or an issue for the project |
| `third-party` | Embeds and widgets served from elsewhere (iframes, chat widgets, video players, external scripts) | Never edit. Fix the embed code (title, placement) in site code when possible, else report to the vendor |
| `content` | Editor-entered content stored in the database (node or post body, block content, menu link text, media alt text) | Not a file edit. Propose the content change for the content owner, or a template fallback in site code |
| `generated` | Compiled, vendored, minified or git-ignored files | Never edit. Fix the source (`.scss`, not the compiled `.css`) |
| `unknown` | Can't trace it | Human review. Never guess-edit |

## Common code vs site code

How to tell, in this order:

1. **Declared list.** A shared-upstream list of common-code paths, when the project has one (the site test suite may
   add one to `tests/code-quality/config/custom-paths.json`). Paths there are `common`.
2. **Ask once per site** when there is no list: "Which custom modules/themes/plugins come from your shared upstream?
   Is this checkout the upstream itself?" Record the answer in the audit's coverage banner and reuse it for the rest of
   the session.
3. Never infer ownership from a folder or name prefix alone. A git `upstream` remote can support an answer, not replace it.

**Working in the upstream repository itself:** everything custom is fixable; no common-code warning.

## Never edit

On any site:

- CMS core and contributed code, `vendor/`, `node_modules/`, libraries folders.
- Compiled and bundled output: `dist/`, `build/`, `*.min.js`, `*.min.css`, and any `.css` file with a `.css.map`
  sibling (edit its source; say how to rebuild). Vendored libraries inside custom themes (for example a `bootstrap/` or
  jQuery plugin folder).
- Git-ignored files (`git check-ignore -q <path>`), including test artifacts such as `tests/test-results/**`.
- Uploaded files (`sites/*/files`, `wp-content/uploads`), caches.
- Files the linter itself ignores (ESLint "File ignored because of a matching ignore pattern"): they were not linted.
- On a downstream site that runs the site test suite: the suite's own files (`tests/**`, the suite's Drush command
  file under `drush/Commands/`, `.github/scripts/**`, `.github/workflows/**`). They come from the upstream and a sync
  overwrites local edits. Report them as `owner: common`.

## Per-CMS paths

| CMS | Custom code (candidates) | Upstream (never edit) |
| --- | --- | --- |
| Drupal 8–11 | `modules/custom/**`, `themes/custom/**`, `profiles/custom/**` under the web root, or the `installer-paths` entries for `drupal-custom-module`, `drupal-custom-theme`, `drupal-custom-profile` in `composer.json`. Custom code can sit in grouping folders (`modules/custom/<group>/<module>`): identify modules by their `*.info.yml`, not by folder name. Custom Drush commands, repository scripts | `core/`, `modules/contrib/`, `themes/contrib/`, `profiles/contrib/`, `libraries/`, `vendor/` |
| Drupal 7 | `sites/all/modules/custom/**`, `sites/all/themes/**` not from drupal.org, `sites/<site>/modules/**`, `sites/<site>/themes/**`; identify by `*.info` (not `.info.yml`) | `modules/`, `themes/`, `includes/`, `misc/`, `profiles/` (except a custom profile) at the root, `sites/all/modules/contrib/**` |
| WordPress | Plugins and themes the site authors: check the plugin header and `readme.txt`; a plugin listed on WordPress.org or installed by Composer (`wpackagist-*`) is upstream. Child themes, must-use plugins the site wrote | `wp-admin/`, `wp-includes/`, WordPress.org plugins and themes, host-provided must-use plugins, `wp-content/uploads/`, caches |

A custom path is a **candidate**, not permission to edit: confirm ownership first.

## Pages that aren't content

- **Error pages.** A page that printed a runtime error (a PHP or template backtrace, `<pre class="backtrace">`, a
  debug error block) is not normal content. Report "page errored: <url>" and don't audit its markup as accessibility
  findings.
- **Test fixture pages** seeded by a distribution: treat as normal content, and say in the audit that they are fixtures.
- **Admin and CMS routes** (`/core/*`, `/admin/*`, `/wp-admin/*`): `upstream` unless the selector traces to custom code.

## Scoped audits

When the audit targets one module, theme or plugin:

- Keep only locations inside the target path. Repository-wide engines (markdownlint, cspell, composer, editorconfig)
  report the whole repository even in a scoped run: list those as "repository-level, outside the target" instead of
  counting them as target findings.
- Accessibility pages are always crawled site-wide: keep a page finding only when its source traces into the target.
- State the scope in the coverage banner.
