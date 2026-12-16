# Tasks

## 1. The pins and their tests

- [x] 1.1 In `scripts/tests/test_workflows.py`, set `PINNED` to `uv run --no-config --no-project --python 3.15` and add
  a test that a script run with `--python 3.14` is named with its file and line (spec: "A script pinned to the old
  Python"). Verify the new test fails against `ci.yml` and `dependency-report.yml` while they still say 3.14
  (`uv run --no-config --no-project --python 3.15 -m unittest scripts/tests/test_workflows.py` names both lines).
  Done: with `PINNED` at 3.15 and the workflows still at 3.14, the run failed naming `ci.yml:61` and
  `dependency-report.yml:35`; `test_a_script_pinned_to_the_old_python_is_named` passes (12 tests).
- [x] 1.2 Change `--python 3.14` to `--python 3.15` in `.github/workflows/ci.yml` (line 61) and
  `.github/workflows/dependency-report.yml` (line 35), and in `scripts/queue_passed.py`'s usage line. Update
  `tests/unit/ci-workflow.test.ts` and `tests/unit/dependency-report.test.ts` to expect 3.15. Verify
  `test_workflows.py` passes, and `npx vitest run tests/unit/ci-workflow.test.ts tests/unit/dependency-report.test.ts`
  passes (one vitest at a time).
  Done: `test_workflows.py` 12 tests OK; vitest 2 files, 17 tests passed.

## 2. The check's own Python

- [x] 2.1 In `scripts/check.py`, set the inline `requires-python` to `">=3.15"` and the docstring's "3.14 or later" to
  "3.15 or later", citing the supported-Python rule. Verify `uv run scripts/check.py --help` runs on 3.15
  (`uv run --script scripts/check.py` with `sys.version` printed, or uv's `-v` output names the interpreter).
  Done: `uv run -v scripts/check.py --help` logs `Using Python 3.15.2 interpreter`; `--help` exits 0.
- [x] 2.2 In `scripts/tests/test_check.py`, make the unknown-scope test match 3.15's argparse wording exactly
  (`invalid choice: 'docs' (choose from 'planning')`) and drop the comment about 3.14. Verify the test passes on 3.15.
  Done: it asserts `invalid choice: 'docs' (choose from 'planning')` with `assertIn`; passes on 3.15.2.
- [x] 2.3 `README.md` says uv runs the check on Python 3.15 or later. Verify by reading the line.
  Done: README.md line 40 reads "uv runs it on Python 3.15 or later".

## 3. Verify

- [x] 3.1 `git grep -n '3\.14'` shows nothing outside the files `.github/guard-delivery.json` lists and
  `openspec/changes/archive/`, apart from this change's own text and spec delta (the scenario that names 3.14 as the
  old pin).
  Done: before archive, the only other hits are the main spec's lines 24, 32 and 439, which the archive
  replaces from the delta, and `test_workflows.py`'s deliberate old pin in the new test. Re-run after archive.
- [x] 3.2 `npx --yes @fission-ai/openspec@<pin> validate --all --strict` passes, at the version the delivered
  `guard.yml` pins.
  Done: OpenSpec 2.4.1: 14 passed, 0 failed.
- [x] 3.3 `uv run scripts/check.py` passes, with the website slot from the coordinator.
  Done: `check: all gates passed` (check.py tests, unit 662 passed, e2e 279 passed).

## Workflow follow-up

- Draft PR with "Part of troupe-run/infrastructure#589" and "Closes #234"; act on Claude's review; archive on the
  branch; mark ready; send ready-to-queue to the coordinator.
