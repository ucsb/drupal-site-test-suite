# Remediation Safety

The rules every remediation skill follows before, during and after writing a fix, and the outcome words verification
uses. Read this before any remediation step and in every verification step.

## Before fixing

1. **Evidence must be usable.** Don't propose fixes from a lane that is incomplete, errored or stale
   (`finding-format.md`). Re-run it first. A test suite report from an older suite version than the latest: audit
   with caveats, but offer no fixes until the suite is updated, because old reports can point at the wrong files.
2. **Summarize, recommend, then ask.** Show the findings you would act on, grouped by type, each with the
   recommended fix, the files it touches, the strategy and confidence, and what stays for human review. Ask which to
   apply. Default to not writing.
3. **Site code only.** Skip `upstream`, `third-party` and `generated` locations. For `owner: common` on a downstream
   site: don't edit; say the shared upstream's maintainers fix it there, and offer an issue text with the finding, the
   file and the suggested change. `content` findings: give the content owner the exact change.
4. **One target.** When the caller named a module, theme, plugin or path, fix only locations inside it. If scope is
   unclear, ask once.
5. **Check the working tree.** Run `git status --porcelain`. If a file you'd edit already has uncommitted changes,
   name it and ask before touching it.

## Dry runs

Show the change before writing it, without risking the user's work:

- Use the tool's own preview where it has one: `phpcs --report=diff`, `eslint --fix-dry-run --format json`.
- Otherwise (stylelint, markdownlint, editorconfig fixes, hand edits) copy the files to a scratch folder (`$TMPDIR`),
  fix the copy and diff it against the original.
- **Never** apply to the working tree and then undo with `git restore`, `git checkout --`, `git stash` or
  `git reset`. That discards the user's own uncommitted edits to the same file.

## While fixing

- Working tree only. **Never** `git add`, `commit`, `push`, `stash`, `restore`, `reset`, or create branches. The
  developer reviews `git diff` and commits.
- Apply only what the user approved. Without a per-fix question, apply only `autofixable: true` +
  `confidence: high` fixes, and only after the user approved that batch.
- Never edit core, contrib, vendor, compiled, vendored, git-ignored or upstream-owned files
  (`ownership-and-scope.md`).
- Never install packages into the site, change dependency files, or run project scripts you haven't read.
- Keep accessibility and code-quality changes separate so the developer can commit them apart.
- Stop after 2–3 attempts on one finding and move it to human review.

## After fixing: verification

Clear caches and rebuild assets the change needs (template or CSS edits don't show until the CMS re-renders). Re-run
**only the engines and pages or files the fixes touched**, then compare by `id` and `location_key`:

| Outcome | Meaning |
| --- | --- |
| `resolved` | The location is gone in a fresh, complete run |
| `unchanged` | Still reported at the same location |
| `regression` | A new finding or location at a page or file the change touched |
| `new-elsewhere` | New finding not related to the change (report, don't attribute to the fix) |
| `incomplete` | The re-run lane is incomplete, errored or stale for that page or file: nothing proven |
| `not-verifiable` | No engine checks it (content wording, manual-only criteria): needs a person |

A lower count from an incomplete run is never verification.

## Report

End every remediation report with:

- Fixed, by type; remaining, with why each needs a person; out of our control (upstream, third-party, common code).
- **Human testing required:** automated checks cover a fraction of WCAG. Test with a screen reader, keyboard only,
  200% zoom and 320 px width. Never say the site is "accessible" or "compliant".
- Changes are **uncommitted in the working tree**: review with `git diff`, then commit yourself.
