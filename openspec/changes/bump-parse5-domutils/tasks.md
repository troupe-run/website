# Tasks

## 1. Baseline

- [ ] 1.1 From `main`'s lockfile with `node_modules` matching it (`npm ci`), build the site (`npm run build`) and
  copy `dist/` aside. Run svgo's `optimize` (default preset) over every SVG in `public/` and `src/` and save the
  outputs. Verify the build exits 0 and every SVG has an output.

## 2. Update the dependencies

- [ ] 2.1 Add `"svgo": { "css-select": "^7.0.0" }` to `overrides` in `package.json`, then
  `npm update parse5 hast-util-from-html hast-util-raw domutils --package-lock-only` and `npm install
  --package-lock-only`. Verify `npm ls parse5 domutils css-select --all` shows parse5 8.1.1, hast-util-from-html
  2.1.0, hast-util-raw 9.2.2, css-select 7.0.0 under svgo and domutils 4.1.2 under every parent.
- [ ] 2.2 Diff the lockfile by package, not text: compare each `packages` key and version in
  `git show HEAD:package-lock.json` with the working copy. Verify every changed, added or removed entry is one of
  the updated packages or their own dependencies, and record the comparison for the pull request body.
- [ ] 2.3 Check that no new version was published inside the org's Dependabot cooldown (`npm view <pkg> time`), and
  run `npm audit`. Verify it lists no high or critical advisory.

## 3. Compare

- [ ] 3.1 `npm ci`, build again, and `diff -r` the two `dist/` folders. Verify they're identical, or record each
  difference and its cause.
- [ ] 3.2 Run the same svgo `optimize` over the same SVGs with css-select 7 and compare with the baseline byte for
  byte. Verify they're identical, or record each difference.

## 4. Record and verify

- [ ] 4.1 Add the override to #164's list, with its condition: remove it once
  `npm view svgo@latest dependencies.css-select` allows css-select 7. Verify the issue body shows it.
- [ ] 4.2 Run `uv run scripts/check.py`. Verify it passes.
- [ ] 4.3 Open a draft pull request with `Closes #249`, the package comparison and the two comparisons' results, using
  `--body-file`, and act on Claude's review. Verify the review of the last push completed with no must-fix or
  decision open.

## Workflow follow-up

- Archive the change in the last implementation commit, mark the pull request ready, and ask the owner to merge.
- After the merge, Dependabot closes #248 as up to date; comment on #249 with the pull request and archived change.
