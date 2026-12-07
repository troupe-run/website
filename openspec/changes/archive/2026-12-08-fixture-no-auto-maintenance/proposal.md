# Proposal

## Why

`tests/unit/troupe-fixture.test.ts` › "is deleted after the build, when it passes" has failed twice on CI with
"expected true to be false": once on 2026-10-26, and once on 2026-12-07 in the merge queue, which dropped #207 (#208).
The cause is now reproduced, and the guess in CLAUDE.md was close. Every `git commit` in the fixture troupe starts a
detached `git maintenance run --auto`, which outlives the commit. That child holds `.git/objects/maintenance.lock` and
deletes it when it finishes. It also packs and prunes objects when a task's threshold is met. If it deletes a file
while Node's `rmSync` is removing the folder, `rmSync` on Linux stops early and reports success (Node 26 treats the
`ENOENT` from libstdc++'s `remove_all` as "already gone"), so the folder is left behind. On macOS the same race throws
`ENOTEMPTY` instead, which is why it was never seen locally.

Reproduction (scratch scripts; the numbers go in the PR):

- `GIT_TRACE2_EVENT` on `makeFixtureRepo()`: four `git maintenance run --auto --quiet --detach`, one per commit, each
  exiting twice (once as the parent, once as the detached child).
- `rmSync(dir, { recursive: true, force: true })` while another thread deletes one file inside: on Linux (`node:26`),
  4 of 300 runs leave the folder and none throw. On macOS, 0 of 300.
- The test's own steps (`withFixtureRepo((p) => p)`, then `existsSync`) on Linux, with the detached maintenance given
  real work through git's own config (`maintenance.loose-objects.enabled=true`, `maintenance.loose-objects.auto=1`):
  the folder is left behind in 95 of 100 runs and nothing throws, which is CI's failure. On macOS, with the same
  setting, 3 of 20 runs throw `ENOTEMPTY`. Without that setting, the child's window is microseconds, which is why CI
  hits it so rarely.

## What Changes

- The fixture troupe turns git's automatic maintenance off in its own config (`maintenance.auto false`) right after
  `git init`. No git command run in it afterwards, by the fixture, by the build or by `rebuild-test.mjs`, starts a
  background process that could still be writing when the folder is deleted.
- The throwaway repositories the sync's tests make (`tests/unit/support/git-repo.ts`) do the same, since they're made
  and deleted the same way.
- A regression test: making the fixture troupe starts no `git maintenance`, even when the environment's git config
  would give maintenance work to do. It's checked through git's trace, and it fails before the fix.
- CLAUDE.md's note about this flake is replaced by the cause and the rule: a git repository a test makes and deletes
  turns automatic maintenance off.
- No retry is added to any test.

## Capabilities

### New Capabilities

### Modified Capabilities

- `quality-check`: "The check builds the site against a fixture troupe with releases" gains a scenario. No git
  command in the fixture troupe leaves a process running in its folder, so deleting it is never racing a writer.

## Impact

- `scripts/troupe-fixture.mjs`, `tests/unit/support/git-repo.ts`, `tests/unit/troupe-fixture.test.ts`, `CLAUDE.md`,
  and the quality-check spec.
- Out of scope: the sync's own cache clone (`scripts/troupe-docs-lib.mjs`'s `git fetch` into `.cache/troupe.git`). It
  can start auto maintenance as well, but it's production code and the cache is meant to last, so changing it is not a
  flake fix. `tests/unit/troupe-source.test.ts` fetches into temporary caches and deletes them afterwards, so the same
  race can affect its cleanup. That goes in its own follow-up issue, #209.
- Closes #208.
