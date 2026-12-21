# Design

## Context

See proposal.md, "Why", for the trace and the four test files. #208's design ("Context") gives the mechanism: git
2.56 runs `git maintenance run --auto --detach` after `commit`, `fetch`, `merge`, `am` and `rebase`, nothing waits for
the detached child, and Node 26's `rmSync` on Linux stops early and reports success when an entry vanishes partway
through. `prepare_auto_maintenance` (`run-command.c`) checks `maintenance.auto` first and starts nothing when it's
false, and config from the environment (`GIT_CONFIG_COUNT`) is read after the repository's own.

Both cache helpers (`scripts/troupe-docs-lib.mjs`, `scripts/roadmap-lib.mjs`) run git through `execFileSync` with no
`env` of their own, so the git they run inherits the test worker's `process.env`.

## Goals / Non-Goals

**Goals:**

- No unit test can leave a folder behind, or throw in cleanup, because of a detached `git maintenance`, for the four
  files the trace found and for any later test that fetches into a cache it makes.

**Non-Goals:**

- Changing the production cache's maintenance (`-c maintenance.autoDetach=false`, or `maintenance.auto false` in
  `.cache/troupe.git`). The cache lasts between runs, so that's a decision about the cache, not a flake fix (#209). Nothing
  here suggests the production cache needs it: it's never deleted while a git command runs in it.
- Working around `rmSync`'s `ENOENT` handling (#208's design, Non-Goals).

## Decisions

**D1. A vitest setup file adds `maintenance.auto=false` to the environment's git config for every unit-test worker.**
`tests/unit/support/no-auto-maintenance.ts` exports a function that, given an environment, returns it with
`GIT_CONFIG_KEY_<n>=maintenance.auto`, `GIT_CONFIG_VALUE_<n>=false` and `GIT_CONFIG_COUNT=<n+1>`, where `n` is the
count already set (0 when unset). `tests/unit/support/no-auto-maintenance.setup.ts` applies it to `process.env`, and
`vitest.config.ts` lists that file in `test.setupFiles`, so it runs in each worker before the test file. The function
and the setup are separate files so the regression test can import the function without applying it, and fails when
the setup isn't wired in (D3). Every git a test spawns, the libraries' included,
inherits it. Alternatives:

- `git config maintenance.auto false` in each cache, between the first open and the second. Clone starts no
  maintenance, so that would work, but it means a line at each of the places in four files where a cache is opened a
  second time, and a new test that fetches twice and forgets it brings the race back. The setup file covers the whole
  class, including tests not yet written.
- `-c maintenance.auto=false` in the libraries' `git()`. That changes production code for the tests' sake, and turns
  maintenance off for the production cache too.
- `maintenance.autoDetach=false` in the sync. Also a production change, and the decision #209 leaves out.

The setup file doesn't reach the vitest config's own docs sync, which runs in vitest's main process before any worker,
so the real `.cache/troupe.git` keeps its maintenance (spec: the cache in `.cache/` keeps git's own maintenance).

**D2. Append, never replace.** A developer or CI may already set `GIT_CONFIG_COUNT` (git's documented way to pass
config through the environment). Replacing it would silently drop their settings. A count that isn't a non-negative
integer throws, naming `GIT_CONFIG_COUNT`: git itself refuses to run with one, and failing at setup says why.

**D3. Regression test through git's trace.** `tests/unit/no-auto-maintenance.test.ts`:

- The helper: with no count it adds key 0; with a count of 2 it adds key 2 and keeps keys 0 and 1; it returns a new
  object and leaves the environment it's given unchanged (the setup file is what applies it to `process.env`); a
  malformed count throws, naming the variable.
- The docs source and the roadmap source, each opened twice on a temporary cache with `GIT_TRACE2_EVENT` pointing at
  a file (set on `process.env` for the call and restored afterwards). The trace holds the `fetch`, and no `start`
  event whose command is `maintenance`. Each git writes its trace before it returns, and with the fix there's no
  detached child, so the file is complete when the call returns. Without the setup file the trace shows a
  `maintenance run --auto --quiet --detach` for each fetch, so the test fails on main.

**D4. Evidence in the PR, as for #208.** The trace before and after, and a Linux reproduction: one `node:26` container,
1 CPU, running the cache test's steps (open twice on a temporary cache, `rmSync`, `existsSync`) with loose-object
maintenance given work through the environment, 100 runs before and after the fix. No loop goes into the check.

## Risks / Trade-offs

- [A test passes its own `env` to a child process without spreading `process.env`, or overwrites `GIT_CONFIG_COUNT`]
  → that child's git gets maintenance back. Today only `troupe-fixture.test.ts` does the second, in its own regression
  test, and the fixture troupe has `maintenance.auto false` in its own config (#208). CLAUDE.md's note names the rule.
- [A git command starts background work some other way] → as in #208, the trace test checks for `maintenance` by name;
  a new mechanism would show up as this flake again, and the CLAUDE.md note names the cause.
