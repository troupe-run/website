# Design

## Context

See proposal.md, Why. Today `.github/workflows/ci.yml`'s `changes` job answers only `test=true|false`: a draft says
false, a ready pull request says true, and a push to `main` asks `scripts/queue_passed.py`. `test` then runs
`uv run scripts/check.py --base "$BASE"`, every gate. The delivered `scripts/ci_paths.py` (troupe-run/infrastructure,
`archive-in-last-commit` D4) has a `decide()` that returns an `Answer`. Its `since_before` is true only for a
`synchronize` push whose diff from the previous head is non-empty and all under `openspec/`, with the merge base
unchanged and CI's run on the previous head passed with its named job run. Its command line prints only the paths,
with the reason on stderr.

## Goals / Non-Goals

**Goals:** run the `planning` scope in CI for exactly the case `since_before` names, and the full check for every
other case.

**Non-Goals:** scoping CI by `check-paths.toml` in general (troupe's `check-scope` model). The owner narrowed #233 to
the one case (2026-12-17). A new skip of `test`. Any change to delivered files.

## Decisions

### D1: A website-owned `scripts/ci_scope.py` reads `since_before` from `ci_paths.decide()`

The answer the workflow needs is whether `since_before` is true, not the paths. Three ways to get it:

- **Call `decide()` from a small script of website's own (chosen).** It reads the exact field the rule is about. It
  imports the delivered module from `scripts/`, the script's own directory. Its tests run `decide()` against a real
  temporary git repository and a fake `gh`, so a change in the delivered module's signature or meaning fails
  website's check when the delivery lands (the delivery's own check runs `scripts/tests`).
- Parse `ci_paths.py`'s stderr notice. Rejected: the wording is prose, free to change in infrastructure.
- Compare `ci_paths.py`'s paths with the whole diff and take "different and all under `openspec/`" as since-before.
  Rejected: it's an inference. It's wrong when the two diffs coincide, and it still needs a script to compute it.

### D2: Answer `--scope planning` or nothing, and never skip

`ci_scope.py` prints `check-args=--scope planning` when `since_before` is true, otherwise `check-args=`. It doesn't
consult `guard.py check-scope`: the owner's rule is "OpenSpec-only push after a passing head runs planning, everything
else full", so the full check is the only other answer. The `planning` scope covering `openspec/**` is guarded by a
test that runs the delivered `guard.check_scope` over `check-paths.toml` (spec: "OpenSpec leaves the planning scope"),
so the hardcoded scope name can't silently disagree with the declaration.

### D3: A failure never fails the job, like `queue_passed.py`

A failed `changes` job turns CI's run red even when `test` passes. `ci_paths.decide()` would then never count that
head as passed, so the next archive push would run everything anyway, and the red run would be noise. So any
`ReadError`, or any other exception, answers `check-args=` (the full check) with a `::warning::` naming why.
`decide()`'s own `::notice::` reason is printed too, so the run says what it chose. A failure before
that code runs (`ci_paths.py` fails to import, or a usage error) can't be caught inside the script, so the workflow step
runs it inside `if !`: a non-zero exit writes no `check-args`, warns, and leaves the job green.

### D4: Workflow wiring

- The `actions/checkout` and `setup-uv` steps run on a push, as now, and on a ready pull request. Checkout uses
  `fetch-depth: 0` on both, since `decide()` diffs `base...head` and the previous head. A draft still checks out
  nothing.
- The `ready` step runs `ci_scope.py` with `GH_TOKEN`, `--action` from `github.event.action`, `--base` and `--head`
  from the pull request's base and head SHAs, and `--before` from `github.event.before`. It appends its output after
  `test=true`. The job already has `actions: read`.
- `changes` gains an output `check-args: ${{ steps.ready.outputs.check-args }}`. It's empty on a push, on a draft
  (where `test` is skipped anyway), when `changes` is skipped (a merge group), and when it fails.
- `test` passes it unquoted: `uv run scripts/check.py --base "$BASE" $CHECK_ARGS`, with
  `CHECK_ARGS: ${{ needs.changes.outputs.check-args }}`. Empty means every gate. `check.py` drops the audit in a
  `planning` run because the scope doesn't name it. That's right for an OpenSpec-only push, since the lock didn't
  change since the head that passed.
- `--job test` names the job `ci_paths.ci_passed` looks for. The job has no `name:`, so its check name is `test`.

## Risks / Trade-offs

- [The delivered `ci_paths.py` changes `decide()`'s signature or `Answer`] → `test_ci_scope.py` calls the real
  `decide()`, so the delivery's own check fails and says so. A runtime `TypeError` in CI would still answer the full
  check (D3).
- [A planning-scoped head counts as "passed" for the next push] → that's sound: the next push qualifies only if it,
  too, changes only `openspec/`, so the last full check still covers every non-OpenSpec path. Any other push runs
  everything.
- [The merge commit CI checks out differs from the head] → `decide()` takes explicit SHAs. `--head` is the pull
  request's head, which a full-history checkout of the merge ref contains as a parent.

## Migration Plan

Lands like any CI change. The proof runs on this pull request itself: its code head gets a full run once ready, then
the archive amend is lease-pushed and that run must show `--scope planning`. Rollback is reverting the commit. The full
check is the fallback everywhere, so a revert loses only the saving.
