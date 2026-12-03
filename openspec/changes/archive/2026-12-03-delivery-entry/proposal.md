# Proposal

## Why

troupe-run/website#186. Before troupe-run/infrastructure applies a delivery, it will check out each target's `main`,
write the planned delivered files over it without committing, and run that target's own checks for a delivery
(troupe-run/infrastructure#460). The owner decided (2026-12-03) that each target owns those checks through one entry
point, with the same shape as troupe's (`uv run scripts/check.py --delivery`, troupe-run/troupe#622), so
infrastructure keeps no table of other repositories' commands. website has no such entry point. It has to land before
#460 merges.

troupe-run/website#179. infrastructure#455 pinned every delivered script call to Python 3.14 (owner decision
2026-12-02: "pin them, drop 3.12"), and troupe did the same for its own workflows. Two of website's own workflow steps
still run a script on the runner's `python3`. website's check itself has no pin either: with no `pyproject.toml`, uv
takes the first Python it finds that meets `requires-python = ">=3.12"`, which on ubuntu-latest can be the runner's
3.12 (raised by infrastructure#460's worker, 2026-12-03).

## What Changes

- `uv run scripts/check.py --delivery` runs the checks a delivery needs: every test under `scripts/tests/`, which
  import the delivered `guard.py` and `quality_gates.py`. It runs no gate that reads git history or measures against a
  base, installs nothing with npm, doesn't turn the git hooks on, and reads no `GITHUB_*` variable. It stops with
  `check: <gate> failed` and a non-zero exit, as every check does. `--delivery` with `--base` is refused.
- `scripts/check.py`'s inline `requires-python` becomes `>=3.14`, so every `uv run scripts/check.py` (local, CI, and
  infrastructure's delivery check) runs on the supported Python.
- `.github/workflows/ci.yml` runs `scripts/queue_passed.py`, and `.github/workflows/dependency-report.yml` runs
  `scripts/quality_gates.py report`, through `uv run --no-config --no-project --python 3.14`, after setting up uv.
- A test fails when one of website's own workflows (not a delivered one) calls a script with a bare `python3` or
  `python`.
- README says how infrastructure checks a delivery against website.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `quality-check`: the check's needs now say it runs on Python 3.14; the arguments it takes gain `--delivery`; a new
  requirement gives the checks for a delivery one entry point; a new requirement pins website's own workflow script
  calls to the supported Python.

## Impact

`scripts/check.py`, `scripts/tests/test_check.py` (and a new workflow test), `.github/workflows/ci.yml`,
`.github/workflows/dependency-report.yml`, `README.md`, and the quality-check spec. No delivered file changes.
troupe-run/infrastructure#460 depends on the entry point.
