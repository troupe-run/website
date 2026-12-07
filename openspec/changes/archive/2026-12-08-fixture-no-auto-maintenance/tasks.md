# Tasks

## 1. The fixture troupe starts no background maintenance

- [x] 1.1 Add the regression test to `tests/unit/troupe-fixture.test.ts` (design D3): making the fixture troupe in a
      child process, with `GIT_TRACE2_EVENT` set and loose-object maintenance enabled through `GIT_CONFIG_COUNT`,
      starts no `git maintenance`, and the fixture's `maintenance.auto` reads `false`. Verify it fails on the current
      `scripts/troupe-fixture.mjs` (it sees four `maintenance run --auto --detach`).
- [x] 1.2 In `scripts/troupe-fixture.mjs`, set `maintenance.auto false` in the repository's config right after
      `git init`, with a comment giving the reason (design D1). Verify that the 1.1 test and the whole
      `tests/unit/troupe-fixture.test.ts` file pass.
- [x] 1.3 Set the same in `tests/unit/support/git-repo.ts`'s `makeRepo` (design D2). Verify that the sync tests using
      it pass (`npx vitest run tests/unit/troupe-sync.test.ts tests/unit/troupe-source.test.ts
      tests/unit/protocol-sync.test.ts tests/unit/roadmap-source.test.ts`).

## 2. Evidence that the flake is gone

- [x] 2.1 Re-run the amplified Linux reproduction (one `node:26` container, 1 CPU, loose-object maintenance enabled
      through the environment) against the fixed fixture. Verify 0 folders are left behind in 100 runs, against 95 of
      100 before, and record both numbers for the PR.
- [x] 2.2 Run `npx vitest run tests/unit/troupe-fixture.test.ts` repeatedly under modest load, one run at a time,
      with load under 40 and each run checked. Parallel runs in one worktree collide: each run's Astro config runs the
      docs sync into `public/protocol/`. Verify every run passes, record the count for the PR, and check that no process
      is left behind (`pgrep -fl "git maintenance"`, and no `fx208` container).

## 3. Docs

- [x] 3.1 Replace CLAUDE.md's note about this flake with its cause and the rule (a git repository a test makes and
      deletes turns automatic maintenance off). Verify that `uv run scripts/check.py` passes.
- [x] 3.2 Open the follow-up issue for the sync's cache clone (design, Non-Goals), on the roadmap board. Verify it's
      on the board with `gh issue view <n> -R troupe-run/website --json projectItems`.

## Workflow follow-up

- Draft PR closing #208, with the reproduction and repeat-run numbers. Act on Claude's review, then mark it ready.
- Archive the change on the branch before asking the owner to queue it.
