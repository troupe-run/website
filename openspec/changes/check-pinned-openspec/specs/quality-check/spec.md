# Spec Delta

## MODIFIED Requirements

### Requirement: The check runs CI's gates in CI's order
`uv run scripts/check.py` SHALL run, in this order: its own tests, the complexity gate, the size gate, the OpenSpec
gate (spec: openspec-gate), install dependencies from the lockfile, ESLint, Prettier's format check, install
Playwright's Chromium, `astro check`, `tsc --noEmit`, the unit tests, the dependency audit (on CI's audit leg only),
the build, the fixture build, the rebuild test, the brand-asset verification, the internal link check of both builds,
and the end-to-end tests of both builds.

#### Scenario: Every gate passes
- **WHEN** a contributor runs `uv run scripts/check.py` on a working tree where every gate passes
- **THEN** each gate runs once, in the order above, each is reported as passed with its time, and the command exits 0

### Requirement: A scope runs its own gates
`scripts/check.py --scope planning` SHALL run the complexity, size and OpenSpec gates and nothing else.
`scripts/check.py` SHALL refuse a scope it doesn't know before any gate runs, naming the scope and the ones it knows,
and the scopes it knows SHALL be the scopes `scripts/check-paths.toml` declares.

#### Scenario: A planning-only commit
- **WHEN** the guard runs `scripts/check.py --scope planning` for a commit of OpenSpec files
- **THEN** the complexity, size and OpenSpec gates run, and no test, build or lint does

#### Scenario: An archive commit grows a main spec past its ceiling
- **WHEN** a commit stages only files under `openspec/`, among them a main spec grown above the size limit
- **THEN** the guard runs `scripts/check.py --scope planning`, its size gate fails naming the spec, and the commit is
  refused

#### Scenario: A planning-only commit OpenSpec's strict validation refuses
- **WHEN** a commit stages only files under `openspec/`, among them a requirement the pinned OpenSpec rejects
- **THEN** the guard runs `scripts/check.py --scope planning`, its OpenSpec gate fails naming the requirement, and the
  commit is refused

#### Scenario: An unknown scope
- **WHEN** `scripts/check.py --scope docs` runs
- **THEN** it exits with a usage error naming `docs` and `planning`, before any gate runs

#### Scenario: A scope declared but unknown to the check
- **WHEN** `scripts/check-paths.toml` declares a scope `scripts/check.py` doesn't know, or the reverse
- **THEN** the check's tests fail, naming the scope
