# Tasks

## 1. Update cross-spawn

- [x] 1.1 Start from the committed lockfile, with `node_modules` matching it: `git checkout HEAD -- package-lock.json`,
  then `npm ci`. Verify `npm ci --dry-run` reports no mismatch.
  Done: `npm ci` and `npm ci --dry-run` exited 0.
- [x] 1.2 Update cross-spawn within eslint's range: `npm update cross-spawn --package-lock-only`. Verify
  `node_modules/cross-spawn` in the lockfile is 7.1.0 or later.
  Done: 7.0.6 → 7.1.2.
- [x] 1.3 Diff the lockfile by package, not text: compare each `packages` key and version in
  `git show HEAD:package-lock.json` with the working copy. Verify cross-spawn is the only changed entry.
  Done: `node_modules/cross-spawn` is the only changed entry.
- [x] 1.4 Check the new version against the advisory database
  (`gh api "/advisories?ecosystem=npm&affects=cross-spawn@<version>"`), and that `npm audit` reports no critical
  advisory. Verify none affects it.
  Done: no advisory affects cross-spawn@7.1.2, and `npm audit` reports 0 vulnerabilities.

## 2. Verify

- [x] 2.1 `npm ci`, then `npm run lint`. Verify both pass.
  Done: both exited 0; `npm ci` found 0 vulnerabilities.
- [x] 2.2 Run `uv run scripts/check.py`. Verify it passes.
  Done: all gates passed, e2e included (276 passed).
- [ ] 2.3 Open a draft pull request with `Closes #177`, using `--body-file`, and act on Claude's review. Verify the
  review of the last push completed with no must-fix or decision open, and CI passes.
