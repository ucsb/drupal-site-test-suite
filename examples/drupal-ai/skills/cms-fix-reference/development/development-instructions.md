# Development Instructions

How to maintain `cms-fix-reference`. It is the single copy of the guidance both skill sets use, so a change here
changes the behavior of every `cms-*` and `drupal-*` audit, remediation and verification skill.

## Who depends on it

- `cms-discovery`, `cms-accessibility-audit`, `cms-accessibility-remediation`, `cms-code-quality-audit`,
  `cms-code-quality-remediation`, `cms-fix-verification`.
- `drupal-accessibility-audit`, `drupal-accessibility-remediation`, `drupal-code-quality-audit`,
  `drupal-code-quality-remediation`, the agents `drupal-accessibility-diagnostic` and
  `drupal-code-quality-diagnostic` (and their in-skill `diagnostic.md` copies), and the `drupal-audit`, `drupal-ready`
  and `drupal-remediate` prompts.

Find every reference before changing a file name or a field: `grep -rn "cms-fix-reference" skills agents prompts`.

## Rules

- **Write it once.** Don't copy these files into another skill. Other skills point here by skill name, with the
  fallback path `../cms-fix-reference/information/<file>.md`.
- **Generic.** No institution, site, host, module or theme names. Use placeholders such as `example`, `<module>`,
  `https://site.example`. This skill ships in the Accessibility Studio bundle and can be copied to the open-source
  site test suite.
- **CMS-specific detail goes in per-CMS rows or sections**, never as the only rule.
- **Suite facts carry a version.** When the site test suite changes a report shape, add the new shape and keep the old
  one with its version (the skills accept suite 1.2.0 and later). Tested with suite 1.4.0.
- **Field changes are additive.** Adding a field is fine; renaming or removing one breaks the remediation skills that
  read it. Mirror any new suite field name exactly.
- **Tables are fallbacks.** The axe and Alfa lookup tables apply only when a report lacks the data. Note the engine
  version they were taken from.

## Checks before committing a change

- `npx --yes markdownlint-cli2 "skills/cms-fix-reference/**/*.md"` with the repository `.markdownlint.json`.
- Every file the SKILL.md points to exists, and every `../cms-fix-reference/information/<file>.md` path used by
  another skill resolves.
- Frontmatter `name` matches the folder name; `metadata.version` is updated (`YYYY.MM.DD`).
- Walk one real suite report (any lane) and one direct tool run through the changed rule and confirm the result.

## Author Checks

- Description is one line and says the skill is reference only.
- Every pointer above resolves to a real file.
- No institution, site or host names; examples use placeholders.
