# Tasks

## 1. The delivery entry point (website#186)

- [x] 1.1 Add `check.delivery_gates()` and `--delivery` to `scripts/check.py` (design D1): the script-test gate built by
  the one function both runs use, with no `gates()` and no hook activation; refuse `--delivery --base`, naming both.
  Verify that new tests in `scripts/tests/test_check.py` pass: the delivery's gates are exactly the whole-suite
  discovery, the same as the normal check's first gate; `--delivery` runs with no `npm`/`npx` on the PATH and doesn't
  touch the hooks; `--delivery --base` exits non-zero naming both flags before any gate runs.
- [x] 1.2 Raise check.py's inline `requires-python` to `>=3.14` (design D3), and verify `uv run scripts/check.py
  --delivery` runs on 3.14 with a Python 3.12 first on the PATH.
- [x] 1.3 Update check.py's docstring and README's check section for `--delivery` and Python 3.14, and verify the
  README's command runs as written.

## 2. Pinned workflow script calls (website#179)

- [x] 2.1 Add `scripts/tests/test_workflows.py` (design D5), and verify that it fails on main's `ci.yml` and
  `dependency-report.yml` before 2.2, naming each file and line, and that its unit cases (bare call, pinned call,
  comment, a job without setup-uv, a delivered workflow left out) pass.
- [x] 2.2 Pin `ci.yml`'s `queue_passed.py` step and `dependency-report.yml`'s `quality_gates.py report` step, with
  setup-uv in each job (design D4). Verify that `test_workflows.py` passes, that
  `grep -n "python3 scripts/" .github/workflows/*.yml` finds nothing in website's own workflows, and that
  `uv run --no-config --no-project --python 3.14 scripts/queue_passed.py --help` and `... scripts/quality_gates.py
  --help` run.

## 3. Integration

- [x] 3.1 Verify `uv run scripts/check.py` passes in full (the pre-commit hook runs it).
- [x] 3.2 Prove the delivery check on a fresh clone in the scratchpad: with main's files, `uv run scripts/check.py
  --delivery` exits 0; with a deliberately broken `scripts/guard.py` written over it, uncommitted, it exits non-zero
  and its last line is `check: check.py tests failed ...`. Record both outputs in the PR.
- [x] 3.3 After the PR is ready, verify CI's `test` passes (run 47027438698: every gate passed).

## Workflow follow-up

- Archive the change after the review is clean, before asking the owner to merge.
- After the merge, check website#186 and #179 are closed and their cards say Done.
- After the merge, check the first push-to-main `changes` step and the next dependency report run on the pinned Python
  (`gh workflow run dependency-report.yml` is the owner's).
