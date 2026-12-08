# Tasks

## 1. Update minimatch

- [x] 1.1 Start from the committed lockfile, with `node_modules` matching it: `git checkout HEAD -- package-lock.json`,
  then `npm ci`. Verify `npm ci --dry-run` reports no mismatch.
  Done: `npm ci` and `npm ci --dry-run` exited 0.
- [x] 1.2 Update minimatch within its parents' ranges: `npm update minimatch --package-lock-only`. Verify
  `node_modules/minimatch` in the lockfile is 11.0.10.
  Done: 11.0.9 → 11.0.10. Plain `npm update minimatch --package-lock-only` resolved 11.0.11, published
  2026-12-07T18:05Z, inside the org's 3-day Dependabot cooldown for a patch and not the version #211 names. Re-run
  from the committed lockfile with `--before=2026-12-07T00:00:00Z`, which resolves 11.0.10; its integrity matches
  the registry's (`npm view minimatch@11.0.10 dist.integrity`).
- [x] 1.3 Diff the lockfile by package, not text: compare each `packages` key and version in
  `git show HEAD:package-lock.json` with the working copy. Verify minimatch is the only changed entry (or, if any,
  its own dependencies), and record the comparison for the pull request body.
  Done: `node_modules/minimatch` 11.0.9 → 11.0.10 is the only changed entry; 686 of 687 entries are unchanged, none
  added or removed.
- [x] 1.4 Check the new version against the advisory database
  (`gh api "/advisories?ecosystem=npm&affects=minimatch@11.0.10"`), and run `npm audit`. Verify no advisory affects
  minimatch 11.0.10.
  Done: the advisory query returns none for 11.0.10, and `npm audit` reports 0 vulnerabilities.

## 2. Verify

- [x] 2.1 `npm ci`, then `npm ci --dry-run` and `npm run lint`. Verify all pass.
  Done: all exited 0; `npm ls minimatch` shows 11.0.10 under every parent.
- [x] 2.2 Run `uv run scripts/check.py`. Verify it passes.
  Done: all gates passed, e2e included (279 passed).
- [x] 2.3 Open a draft pull request with `Closes #211` and the package-by-package comparison, using `--body-file`,
  and act on Claude's review. Verify the review of the last push completed with no must-fix or decision open, and CI
  passes.
  Done: #212. Claude's review of 51ddb1d had no findings: no must-fix, nit or decision. CI's `test` runs once the
  pull request is marked ready, after this change is archived; the merge queue requires it to pass on the queued
  commit.
