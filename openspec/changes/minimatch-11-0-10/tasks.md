# Tasks

## 1. Update minimatch

- [ ] 1.1 Start from the committed lockfile, with `node_modules` matching it: `git checkout HEAD -- package-lock.json`,
  then `npm ci`. Verify `npm ci --dry-run` reports no mismatch.
- [ ] 1.2 Update minimatch within its parents' ranges: `npm update minimatch --package-lock-only`. Verify
  `node_modules/minimatch` in the lockfile is 11.0.10.
- [ ] 1.3 Diff the lockfile by package, not text: compare each `packages` key and version in
  `git show HEAD:package-lock.json` with the working copy. Verify minimatch is the only changed entry (or, if any,
  its own dependencies), and record the comparison for the pull request body.
- [ ] 1.4 Check the new version against the advisory database
  (`gh api "/advisories?ecosystem=npm&affects=minimatch@11.0.10"`), and run `npm audit`. Verify no advisory affects
  minimatch 11.0.10.

## 2. Verify

- [ ] 2.1 `npm ci`, then `npm ci --dry-run` and `npm run lint`. Verify all pass.
- [ ] 2.2 Run `uv run scripts/check.py`. Verify it passes.
- [ ] 2.3 Open a draft pull request with `Closes #211` and the package-by-package comparison, using `--body-file`,
  and act on Claude's review. Verify the review of the last push completed with no must-fix or decision open, and CI
  passes.
