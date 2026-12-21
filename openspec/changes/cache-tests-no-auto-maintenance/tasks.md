# Tasks

## 1. No git a unit test runs starts background maintenance

- [ ] 1.1 Add `tests/unit/no-auto-maintenance.test.ts` (design D3): the helper's appending, and the docs source and the
      roadmap source opened twice on a temporary cache with `GIT_TRACE2_EVENT` set, whose trace holds the `fetch` and
      no `maintenance` command. Verify the trace tests fail before the setup file is wired in (each sees
      `maintenance run --auto --quiet --detach`).
- [ ] 1.2 Add `tests/unit/support/no-auto-maintenance.ts` (design D1, D2) and list it in `vitest.config.ts`'s
      `test.setupFiles`, with a comment giving the reason. Verify `npx vitest run tests/unit/no-auto-maintenance.test.ts`
      passes.
- [ ] 1.3 Verify the class is covered: run the unit tests with `GIT_TRACE2_EVENT` set to a directory and check that the
      only `maintenance` processes come from fetches into the working tree's `.cache/` (the vitest config's own sync),
      none from a temporary folder. Record the before (four temporary caches) and after for the PR.

## 2. Evidence that the race is gone

- [ ] 2.1 The Linux reproduction (design D4): one `node:26` container, 1 CPU, the cache test's steps 100 times with
      loose-object maintenance given work, before and after the fix. Verify 0 folders left and nothing thrown after,
      and record both numbers for the PR. Check no container or `git maintenance` process is left
      (`docker ps`, `pgrep -fl "git maintenance"`).

## 3. Docs

- [ ] 3.1 Update CLAUDE.md's note on the detached `git maintenance` to cover the caches: the unit tests turn it off
      for every git they run through the setup file, and a test that passes its own `env` to a child spreads
      `process.env`. Verify `uv run scripts/check.py` passes.

## Workflow follow-up

- Draft PR closing #209, listing the four test files and the trace and reproduction numbers. Act on Claude's review,
  then mark it ready.
- Archive the change in the last implementation commit before asking for the queue.
