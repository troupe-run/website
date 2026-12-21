# Tasks

## 1. Drop the stale minimatch override (#164)

- [x] 1.1 Delete the `@typescript-eslint/typescript-estree` entry from `package.json`'s `overrides`, keeping
  `linkinator` → `glob`. Run `npm update typescript-eslint --package-lock-only`, then `npm ci`. Verify: the lockfile
  diff touches only typescript-eslint packages and minimatch, `@typescript-eslint/typescript-estree` still resolves
  `minimatch` 11.x, and `npm audit` lists no glob or minimatch advisory.

## 2. Pin troupe's glossary and give "person" a status (#237)

- [x] 2.1 Commit `troupe-glossary.json` as `npm run vocabulary:pin` wrote it (troupe main 9ccf83e1f8ed). Add a
  "person" row to `docs/brand-guide.md` §6 with the status the owner gives. Verify:
  `npx vitest run tests/unit/vocabulary.test.ts` passes, and `node scripts/vocabulary-drift.mjs` after
  `npm run docs:sync` reports the guide and the glossary agree.

## 3. Skip GitHub's API host in the weekly external check (#246)

- [x] 3.1 Add an `api.github.com` entry, with its reason, to `EXTERNAL_SKIPS` in `scripts/external-skips.mjs`, and
  update the file's header comment. Extend `tests/unit/external-skips.test.ts`: the skip matches
  `https://api.github.com/` and `https://api.github.com/repos/x/y`, and matches neither `https://github.com/troupe-run/troupe`
  nor `https://github.com/`. Verify: `npx vitest run tests/unit/external-skips.test.ts` passes, and fails with the
  entry removed.

## 4. Check

- [x] 4.1 `uv run scripts/check.py` passes (with the website full-check slot).

## Workflow follow-up

- Draft PR listing each issue and what was done; act on Claude's review; archive by amending the last commit; mark
  ready; ask the orchestrator for the queue command.
- After the merge: check #237's and #246's cards say Done, and comment on each with the PR and the archived change.
  Comment on #164 (still open, card back to Todo) that the minimatch override went and the glob one waits on linkinator.
