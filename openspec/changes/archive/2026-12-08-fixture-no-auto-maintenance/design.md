# Design

## Context

See proposal.md, "Why", for the cause and the reproduction. Two facts shape the fix:

- git 2.56 (CI's and this machine's) runs `git maintenance run --auto --detach` after `commit`, `fetch`, `merge`,
  `am` and `rebase`. The parent takes `objects/maintenance.lock`, runs the foreground tasks, forks, and exits. The
  child runs the background tasks and then deletes the lock (`builtin/gc.c`, `maintenance_run_tasks`). Nothing waits
  for the child.
- Node 26's `rmSync` (`src/node_file.cc`, `RmSync`) returns as soon as `std::filesystem::remove_all` reports
  `ENOENT`, as if the whole path were already gone. libstdc++ (Linux) reports `ENOENT` when an entry vanishes partway
  through and stops there. libc++ (macOS) carries on and then fails with `ENOTEMPTY`. `maxRetries` doesn't help:
  `ENOENT` isn't retried, because it counts as success.

## Goals / Non-Goals

**Goals:**

- Deleting the fixture troupe never races a git process, on either platform, whatever config the environment adds.
- The proof is a test that fails on main and passes after the fix, plus repeated runs of the original test.

**Non-Goals:**

- Working around `rmSync`'s `ENOENT` handling (a check-and-retry after removal). That treats the symptom, and a writer
  that's still running can put things back after any retry.
- The sync's cache clone in `scripts/troupe-docs-lib.mjs` (see proposal.md, "Impact"). It goes in a follow-up issue, #209.

## Decisions

**D1. Set `maintenance.auto false` in the fixture repository's own config, right after `git init`.**
`prepare_auto_maintenance` (`run-command.c`) checks `maintenance.auto` first, and when it's false, starts nothing.
Because the setting is written into `.git/config`, it covers every later git command in the folder: the fixture's
commits, and any command the build or `scripts/rebuild-test.mjs` runs there (rebuild-test adds tags with its own
`git`). Alternatives:

- `-c maintenance.auto=false` on each of the fixture's commands, or in `ENV`. This covers only the commands that go
  through that helper. rebuild-test's commands and the build's wouldn't get it.
- `maintenance.autoDetach false`. Maintenance would still run, in the foreground. That removes the race, but it's
  slower and does work on a repository that's about to be deleted.
- `gc.auto 0`. This is consulted only when `maintenance.auto` is unset, and it doesn't stop a task enabled through
  `maintenance.<task>.enabled` (that's how the reproduction gave the child work). `maintenance.auto` is the switch
  that turns off the whole thing.

Precedence: config from the environment (`GIT_CONFIG_COUNT`, `GIT_CONFIG_PARAMETERS`, `-c`) is read after the
repository's config, so it would win if it set `maintenance.auto` itself. Nothing in CI or the check does that. The
regression test sets other maintenance keys through the environment, to show that the repository's setting holds
against them.

**D2. The same setting in `tests/unit/support/git-repo.ts`.** Its repositories are made with commits and deleted with
`rmSync` in the same way, so they have the same race. Only cleanup is affected, because no test there asserts the
folder is gone. Fixing one and leaving the other would leave the same hazard in place.

**D3. Regression test through git's trace, in a child process.** `ENV` is captured when the module is imported, so
the test runs `makeFixtureRepo()` in a child `node` process. It sets `GIT_TRACE2_EVENT` to a file and gives
maintenance work through `GIT_CONFIG_COUNT` (`maintenance.loose-objects.enabled=true`,
`maintenance.loose-objects.auto=1`). It then asserts that no trace event's `argv` is a `maintenance` command. Each
`git` call writes its trace before it returns, and with the fix there's no detached child, so the file is complete when
the child process exits. On main the trace shows four `maintenance run --auto --detach`, so the test fails there. A
second assertion reads `git config --get maintenance.auto` in the fixture, so a reader sees the reason. A test named
"leaves no folder behind under load" would claim more than one run can show, so the test is named for what it checks:
no maintenance starts.

**D4. Repeat-run evidence in the PR, not in the suite.** The original test under modest load: the amplified Linux
reproduction (one container, 1 CPU, before and after), plus a small number of repeated vitest runs of
`troupe-fixture.test.ts` locally, at most a few at once. The numbers go in the PR description. No loop goes into the
check.

## Risks / Trade-offs

- [A future git starts background work some other way, or ignores `maintenance.auto`] → The trace test checks for a
  `maintenance` process by name. A new mechanism would get past it, but it would show up as this flake again. The
  CLAUDE.md note names the cause, so the next person starts from it.
- [The environment sets `maintenance.auto=true` through command-line config] → It would override the repository's
  setting (D1). Nothing does that today. It would also be a deliberate act, not drift.
