## MODIFIED Requirements

### Requirement: The check needs uv, Node, npm and git, and one Python package of its own
`scripts/check.py` SHALL need only uv, Node, npm and git. Its one Python package, lizard, SHALL be the script's own
inline dependency, which uv installs for it; the check SHALL need no project Python environment. It SHALL run on the
supported Python, 3.14 or later, which uv provides when the machine has none (owner, 2026-12-02).

#### Scenario: No project Python environment
- **WHEN** `scripts/check.py` is run on a machine with uv, Node and npm and no project Python environment
- **THEN** uv installs lizard for the script alone, and the check runs without any other Python package

#### Scenario: An older Python comes first
- **WHEN** `uv run scripts/check.py` runs where the first Python on the PATH is 3.12
- **THEN** the check runs on Python 3.14 or later

### Requirement: The check refuses arguments it doesn't take
The check SHALL take two options: `--base <commit>`, which names what the complexity, size and audit gates judge the
work against, and `--delivery`, which runs the checks for a delivery instead of the gates. Any other argument,
including `--scope`, SHALL be refused with a usage error and a non-zero exit, before any gate runs, because this
repository declares no scopes. `--delivery` with `--base` SHALL be refused, naming both, before any gate runs.

#### Scenario: An unexpected argument
- **WHEN** a contributor runs `uv run scripts/check.py --scope docs`
- **THEN** it exits non-zero with a usage error and runs no gate

#### Scenario: A base is named
- **WHEN** CI runs `uv run scripts/check.py --base <sha>`
- **THEN** the complexity gate judges the functions, and the size gate the files, changed since that commit

#### Scenario: A delivery with a base
- **WHEN** someone runs `uv run scripts/check.py --delivery --base <sha>`
- **THEN** it exits non-zero naming `--delivery` and `--base`, and runs no gate

## ADDED Requirements

### Requirement: website's checks for a delivery have one entry point
`uv run scripts/check.py --delivery`, run from the repository's root, SHALL run the checks troupe-run/infrastructure
runs on website's `main` with a delivery written over it: every test under `scripts/tests/`, with no list of them.
It SHALL measure nothing against a base, install nothing, change nothing in the checkout and read no `GITHUB_*`
variable. It SHALL exit 0 only when every test passes, and otherwise print `check: <gate> failed`.

#### Scenario: A delivery that breaks a script test
- **WHEN** a delivered `scripts/guard.py` that breaks a test under `scripts/tests/` is written over `main`, and
  `uv run scripts/check.py --delivery` runs
- **THEN** it exits non-zero and its last line starts with `check: check.py tests failed`

#### Scenario: A delivery that passes
- **WHEN** the delivered files written over `main` pass every test under `scripts/tests/`
- **THEN** it exits 0, having run no complexity, size, audit, npm or build gate

#### Scenario: A new script test
- **WHEN** a contributor adds `scripts/tests/test_new.py`
- **THEN** `uv run scripts/check.py --delivery` runs it

### Requirement: website's own workflows run scripts on the supported Python
Every step of website's own workflows that runs one of its scripts SHALL run it through
`uv run --no-config --no-project --python 3.14`, after setting up uv, never on the runner's `python3`. Workflows
troupe-run/infrastructure delivers are pinned at their source and SHALL NOT be checked here. The check SHALL fail,
naming the workflow and line, when one of website's own workflows calls a script with a bare `python3` or `python`.

#### Scenario: A bare python3 call
- **WHEN** a step in `.github/workflows/ci.yml` runs `python3 scripts/queue_passed.py`
- **THEN** the check's own tests fail, naming `ci.yml` and the line

#### Scenario: A delivered workflow
- **WHEN** a workflow listed in `.github/guard-delivery.json` changes how it calls a script
- **THEN** website's check doesn't judge it
