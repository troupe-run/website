# Spec Delta

## MODIFIED Requirements

### Requirement: The check needs uv, Node, npm and git, and one Python package of its own
`scripts/check.py` SHALL need only uv, Node, npm and git. Its one Python package, lizard, SHALL be the script's own
inline dependency, which uv installs for it; the check SHALL need no project Python environment. It SHALL run on the
supported Python, 3.15 or later, which uv provides when the machine has none (owner, 2026-12-16;
[tool-versions.md, "Supported Python"](https://github.com/troupe-run/infrastructure/blob/main/docs/tool-versions.md#supported-python)).

#### Scenario: No project Python environment
- **WHEN** `scripts/check.py` is run on a machine with uv, Node and npm and no project Python environment
- **THEN** uv installs lizard for the script alone, and the check runs without any other Python package

#### Scenario: An older Python comes first
- **WHEN** `uv run scripts/check.py` runs where the first Python on the PATH is 3.12
- **THEN** the check runs on Python 3.15 or later

### Requirement: website's own workflows run scripts on the supported Python
Every step of website's own workflows that runs one of its scripts SHALL run it through
`uv run --no-config --no-project --python 3.15`, after setting up uv in that job, never on the runner's `python3`.
`scripts/check.py` is run with `uv run` alone: it carries its own Python requirement. The check SHALL fail, naming
the workflow and line, when one doesn't. Delivered workflows SHALL NOT be checked here.

#### Scenario: A bare python3 call
- **WHEN** a step in `.github/workflows/ci.yml` runs `python3 scripts/queue_passed.py`
- **THEN** the check's own tests fail, naming `ci.yml` and the line

#### Scenario: A delivered workflow
- **WHEN** a workflow listed in `.github/guard-delivery.json` changes how it calls a script
- **THEN** website's check doesn't judge it

#### Scenario: A script pinned to the old Python
- **WHEN** a step in `.github/workflows/dependency-report.yml` runs `uv run --no-config --no-project --python 3.14
  scripts/quality_gates.py report`
- **THEN** the check's own tests fail, naming `dependency-report.yml` and the line
