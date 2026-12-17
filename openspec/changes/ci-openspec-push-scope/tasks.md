## 1. The scope script

- [ ] 1.1 Write `scripts/tests/test_ci_scope.py` first: `since_before` answers `check-args=--scope planning`, a
  whole-diff answer answers `check-args=`, a `ReadError` or other exception answers `check-args=` with a `::warning::`
  and exit 0, and the real `ci_paths.decide()` against a temporary git repository (with `maintenance.auto` off) and a
  fake `gh` answers planning for an OpenSpec-only push after a passing head and full for a push touching `src/`, a
  `ready_for_review` event and a previous head whose `test` was skipped. Also: the delivered `guard.check_scope` over
  `scripts/check-paths.toml` puts an `openspec/` path in exactly the `planning` scope. Verify: the tests fail before
  the script exists.
- [ ] 1.2 Write `scripts/ci_scope.py` (standard library, imports `ci_paths` from `scripts/`). Verify:
  `python3 -m unittest scripts/tests/test_ci_scope.py` passes on the supported Python through uv.

## 2. The workflow

- [ ] 2.1 Update `tests/unit/ci-workflow.test.ts` for D4: checkout (`fetch-depth: 0`) and setup-uv run on a push or a
  ready pull request, the `ready` step runs `ci_scope.py` with its arguments and `GH_TOKEN`, `changes` outputs
  `check-args`, and `test`'s last line is `uv run scripts/check.py --base "$BASE" $CHECK_ARGS`, with `CHECK_ARGS` from
  `changes`. Verify: those tests fail on the current `ci.yml`.
- [ ] 2.2 Change `.github/workflows/ci.yml` and its header comment as D4 says. Verify: `npx vitest run
  tests/unit/ci-workflow.test.ts` passes, and `scripts/tests/test_workflows.py` still passes.
- [ ] 2.3 Update `scripts/check-paths.toml`'s header comment: CI ignores it except for the OpenSpec-only push. Verify:
  `uv run scripts/check.py` (the full check, with the slot) passes.

## 3. Proof on this pull request

- [ ] 3.1 Once the pull request is ready and CI's `test` passed on its code head, record that run's link in the PR body
  as the full run. Verify: the run's `test` log shows `scripts/check.py --base` with no `--scope`, and `test` passed.

## Workflow follow-up

- After the review is clean: amend the archive into the last implementation commit and lease-push. That push's CI run
  must show `ci_paths.py scopes by only openspec/ changed since …` and `scripts/check.py ... --scope planning` in
  `test`. Link it in the PR body as the scoped run.
