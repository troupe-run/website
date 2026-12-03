# Design

## Context

`scripts/check.py` runs every gate in CI's order, and its first gate, `check.py tests`, is
`python -m unittest discover -s scripts/tests`: 48 tests in `test_check.py`, `test_contributing.py` and
`test_queue_passed.py`. They import `check`, which loads the delivered `scripts/guard.py`, and they drive the
delivered `scripts/quality_gates.py` through check's gates. They're the only code in website that reads a delivered
Python file. ESLint and Prettier never read one, and the site's build doesn't either.

troupe-run/infrastructure#460 runs, on ubuntu-latest with only `astral-sh/setup-uv`, from the root of a checkout of
website's `main` with the planned delivery copied over it and nothing committed: `uv run scripts/check.py --delivery`.
Exit 0 passes. Anything else fails, and the output says which gate.

website has no `pyproject.toml`, so `uv run scripts/check.py` takes its Python from the script's inline metadata,
which today says `>=3.12`.

## Goals / Non-Goals

**Goals:**

- One entry point with troupe's shape, whose contents can't drift from website's script tests.
- No bare `python3` in website's own workflows, and a test that keeps it that way.
- Every `uv run scripts/check.py` runs on Python 3.14.

**Non-Goals:**

- Delivered files, including the delivered workflows (`guard.yml`, `claude-review.yml`, `rerun-capacity.yml`,
  `dependabot-dispatch.yml`), which infrastructure pins.
- The way infrastructure overlays a delivery or reports the result (#460).
- `ci.yml`'s `uv run scripts/check.py --base` call. It runs through uv already, and D3 pins its Python.

## Decisions

### D1: `--delivery` runs one gate, the whole script test suite

`check.delivery_gates()` returns exactly one step: `("check.py tests", [sys.executable, "-m", "unittest", "discover",
"-s", "scripts/tests"])`. That's the same label and command as the normal check's first gate, built by one function
both use, so the two can't diverge. Discovery means a test file added under `scripts/tests/` is included with no list
to update, as troupe's `--delivery` does by running a whole pytest scope (troupe#629, its design D5).

`main` with `--delivery` doesn't call `gates()` (which looks for `npm` and `npx` and reads `QUALITY_GATES_LEG`), and
doesn't call `activate_git_hooks()` (which writes `core.hooksPath` to git config). So it needs no Node, reads no
environment variable, and changes nothing in the checkout. It reports through the same `run_gates()`, so the failure
line is `check: check.py tests failed (exit N) after Ts`.

Alternatives:
- **A list of the tests that import delivered code.** A new test would fall out of it. The issue asks for the whole
  suite.
- **A separate script, such as `scripts/delivery_check.py`.** infrastructure calls the same shape in every target.
  A second file would also need its own tests.

`--delivery --base` is refused with a message naming both, before any gate runs: a delivery check measures nothing
against a base. argparse already refuses `--scope` and anything else.

### D2: The tests hold up on a delivery runner

The suite must pass on ubuntu-latest with uv, git and the runner's preinstalled tools, on an uncommitted overlay. It
already fakes `npm` and `npx` with stub executables and passes explicit environments to `gates()`. It uses git in
temporary repositories and `git ls-files` on the checkout, and both work on an actions/checkout clone. Proof: the run in
task 3.2 is from a fresh clone with the overlay uncommitted.

### D3: check.py requires Python 3.14

The inline `requires-python` becomes `">=3.14"`. uv then chooses a 3.14 interpreter for every `uv run
scripts/check.py`, downloading a managed one when none is installed, rather than whichever Python it finds first. This
follows the owner's 2026-12-02 decision to pin 3.14 and drop 3.12 (infrastructure#455), and was asked for by #460's
worker. It's a lower bound, as the other `requires-python` lines are, so a later Python still runs it.

### D4: website's workflows pin their own script calls

- `ci.yml`, `changes` job: add `astral-sh/setup-uv` at the same pinned SHA the other workflows use, only on `push`
  (the one event that runs the script). The step becomes `uv run --no-config --no-project --python 3.14
  scripts/queue_passed.py ...`. uv prints its own progress on stderr, so `$GITHUB_OUTPUT` still gets only the script's
  answer.
- `dependency-report.yml`, `audit` job: add `setup-uv` after `setup-node` and run `uv run --no-config --no-project
  --python 3.14 scripts/quality_gates.py report ...`.

### D5: A test keeps website's workflows pinned

`scripts/tests/test_workflows.py` reads each `.github/workflows/*.yml` that `.github/guard-delivery.json` doesn't
list. The manifest is read when the test runs, so a newly delivered workflow is left out with no edit here. The test
fails, naming the file and line, when:

- an uncommented line runs `python` or `python3` without `uv run` on that line (for example `python3 scripts/x.py`,
  or `shell: python`), or
- a job runs `uv run` and doesn't set up uv itself. Jobs are found by their two-space key under `jobs:`, which is
  how every workflow here is written.

It parses the YAML by line, with the standard library only, because the script tests take no dependencies (they run
under the check's own environment, which has lizard alone). A unit test of the finder feeds it a bare call, a pinned
call, a comment, and a job missing setup-uv.

## Risks / Trade-offs

- [uv can't download Python 3.14 on a runner] → the `changes` step fails, and so does a push's deploy gate. setup-uv
  and the managed Python download are what every other workflow here already depends on.
- [A line-based reading of the YAML misses an unusual layout, such as a multi-line folded `run`] → each line is
  checked on its own, so a call that's split across lines is still checked on the line that holds `python3`.
- [The suite grows slow] → it's 48 tests in a few seconds today. infrastructure runs it once per delivery.
