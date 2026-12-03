# Tasks

## 1. Update Starlight

- [ ] 1.1 Start from the committed lockfile, with `node_modules` matching it (`npm ci`). Apply #168's change to
  `package.json` and `package-lock.json` (`git diff origin/main...<#168 head>` applied with `git apply`), rather than
  re-resolving the tree. Verify `npm ci --dry-run` reports no mismatch.
- [ ] 1.2 Diff the lockfile by package, not text, against `HEAD`. Verify the only changes are
  `@astrojs/starlight` 0.42.11 → 0.43.1 and i18next 26.4.2 → 27.2.6, astro is still 7.4.13, and cross-spawn is still
  7.1.2.
- [ ] 1.3 Check the new versions against the advisory database
  (`gh api "/advisories?ecosystem=npm&affects=<name>@<version>"`). Verify no high or critical advisory affects
  `@astrojs/starlight@0.43.1` or `i18next@27.2.6`.

## 2. Keep the site as it renders today

- [ ] 2.1 Write the e2e test (design D3) and run it against a build without `scopedStyleStrategy` set. Verify it
  fails, naming `[data-astro-cid-…]` selectors.
- [ ] 2.2 Set `scopedStyleStrategy: 'where'` in `astro.config.mjs`, with a comment citing Starlight 0.43.0 and this
  change (design D1). Verify the test from 2.1 passes.
- [ ] 2.3 Remove the `window.StarlightThemeProvider` stub from `src/components/docs/ThemeProvider.astro` (design D2).
  Verify `tests/e2e/theme.spec.ts` passes.

## 3. Verify

- [ ] 3.1 Compare the built site with main's: HTML of every page (with asset hashes normalised), and screenshots of
  ten pages in light and dark at 1280px and 390px. Verify the only HTML differences are the generator `<meta>` and
  attribute order, and the screenshots match pixel for pixel.
- [ ] 3.2 Run `uv run scripts/check.py`. Verify it passes.
- [ ] 3.3 Open a draft pull request with `Closes #172`, using `--body-file`, with the before/after results. Close #168
  with a link to it. Act on Claude's review. Verify the review of the last push completed with no must-fix or decision
  open, and CI passes.

## Workflow follow-up

- Archive the change on the branch before merging; the owner merges.
- After the merge, comment on #172 with the pull request and the archived change, and check its card says Done.
