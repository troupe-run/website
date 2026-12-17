# Proposal

## Why

An OpenSpec change is now archived by amending it into the pull request's last implementation commit and
lease-pushing (troupe-run/infrastructure#592, change `archive-in-last-commit`). In website, that push reruns the whole
check in CI. The code it carries was already checked on the previous head, and only `openspec/` moved. #592 delivered
`scripts/ci_paths.py`, which says when a push is that case. Issue [#233](https://github.com/troupe-run/website/issues/233)
asks website's CI to use it.

#233 assumed website's `changes` job runs a `git diff` that `ci_paths.py` could replace. It doesn't. `changes` only
decides whether `test` runs, and `test` always runs the full check, as the quality-check scenario "CI ignores the
declaration" requires. The owner's decision (2026-12-17, option A narrowed): reverse that rule for one case only.

## What Changes

- A ready pull request's push whose only change since a head where CI's `test` passed is under `openspec/` (with the
  merge base unchanged, as `scripts/ci_paths.py` decides) runs `scripts/check.py --scope planning` in CI's `test` job:
  the complexity, size and OpenSpec gates.
- Every other case runs the full check, as today: a pull request marked ready, an opened or reopened one, any push
  that changes a path outside `openspec/` since the previous head, a rebase, a push whose previous head CI didn't pass,
  a pull request whose whole diff is `openspec/`-only, a push of `.claude/**` alone, a push to `main` the merge queue
  didn't pass, a merge-queue commit, and any read that fails. Nothing new skips `test`.
- Drafts, pushes to `main` and merge groups are handled as they are now.
- A new website-owned `scripts/ci_scope.py` asks the delivered `ci_paths.py` and prints the `changes` job's
  `check-args=` answer. It always exits 0: a failure answers the full check, with a warning.
- `.github/workflows/ci.yml`: the ready step checks out with history, sets up uv and runs `ci_scope.py`. `test`
  passes the answer to `scripts/check.py`.
- `scripts/check-paths.toml`'s header comment no longer says CI ignores it.
- Tests: `scripts/tests/test_ci_scope.py` (new) and `tests/unit/ci-workflow.test.ts`.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `quality-check`: "CI runs the same check" gains the OpenSpec-only push exception and its scenarios. "A commit runs
  only what its paths need" replaces the "CI ignores the declaration" scenario with one where CI ignores it except
  in that case.

## Impact

`ci.yml`, one new script and its tests, the workflow's unit test, a comment in `check-paths.toml`, and the quality-check
spec. The required check is still `test`, and it reports on every event it reports on today. Delivered files
(`scripts/ci_paths.py`, `scripts/guard.py` and the rest) aren't touched. No site output changes.
