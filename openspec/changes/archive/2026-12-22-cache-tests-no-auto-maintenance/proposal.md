# Proposal

## Why

#208 turned git's automatic maintenance off in the throwaway repositories the tests make with `git init`, because a
detached `git maintenance run --auto` still deleting files in a folder races `rmSync` when the test deletes it: on
Linux `rmSync` stops early and reports success, leaving the folder behind, and on macOS it throws `ENOTEMPTY`. It left
out the caches the sync's code clones and fetches into (#209). Those caches aren't made by `git init`, so #208's
setting never reaches them, and `git fetch` starts the same detached maintenance a commit does.

A trace of the unit tests on main (git 2.56.1, `GIT_TRACE2_EVENT`, one file per process) shows four test files whose
fetch into a cache they then delete starts `git maintenance run --auto --quiet --detach`:

- `tests/unit/troupe-source.test.ts`: `openSource` twice into a temporary `troupe.git` (`troupe-docs-lib.mjs`
  `cloned()`).
- `tests/unit/roadmap-source.test.ts`: `readMilestones` twice into a temporary `infrastructure.git`
  (`roadmap-lib.mjs` `cloned()`, the same pattern).
- `tests/unit/troupe-sync.test.ts` and `tests/unit/troupe-glossary-pin.test.ts`: `sync` twice on one temporary site,
  which fetches into its `.cache/troupe.git`.

`git clone` and `git init` start no maintenance, so a test that only clones once, or only runs `git init` (the
Python tests in `scripts/tests/`), is clear. The other two fetches in the trace are the vitest config's own docs sync
into the real `.cache/`, which is never deleted.

## What Changes

- Every unit-test worker runs with `maintenance.auto=false` added to the environment's git config
  (`GIT_CONFIG_COUNT`), through a vitest setup file. Every git command a unit test runs, the libraries' own included,
  starts no background maintenance, whoever made the repository. Config the environment already sets is kept: the
  setting is appended.
- A regression test, through git's trace: fetching into an existing cache, by both the docs source and the roadmap
  source, starts no `git maintenance`. It fails without the setup file.
- The production cache and the sync's code are unchanged: the vitest config's sync and every build still run git's
  maintenance on `.cache/` as before. Whether the production cache should keep it is a separate decision (#209).
- CLAUDE.md's note about this race covers the caches as well as the repositories a test inits.

## Capabilities

### New Capabilities

### Modified Capabilities

- `quality-check`: gains a requirement that no git command a unit test runs starts background maintenance, so deleting
  any repository a test made, inited or cloned, never races a writer.

## Impact

- New `tests/unit/support/no-auto-maintenance.ts` and `tests/unit/no-auto-maintenance.test.ts`; `vitest.config.ts`
  (`setupFiles`); `CLAUDE.md`; the quality-check spec.
- No production code changes. `scripts/troupe-docs-lib.mjs` and `scripts/roadmap-lib.mjs` are untouched.
- Closes #209.
