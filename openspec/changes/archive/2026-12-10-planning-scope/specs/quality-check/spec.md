## RENAMED Requirements

- FROM: `### Requirement: Paths no gate reads skip the check`
- TO: `### Requirement: A commit runs only what its paths need`

## MODIFIED Requirements

### Requirement: The check refuses arguments it doesn't take
The check SHALL take `--base <commit>`, what the complexity, size and audit gates judge the work against;
`--scope <name>`, repeatable, a scope `scripts/check-paths.toml` declares; and `--delivery`, which runs a delivery's
checks instead. Any other argument or scope SHALL be a usage error before any gate runs. `--delivery` with `--base` or
`--scope` SHALL be refused before any gate runs, naming both.

#### Scenario: An unexpected argument
- **WHEN** a contributor runs `uv run scripts/check.py --scope docs`
- **THEN** it exits non-zero with a usage error naming `docs` and `planning`, and runs no gate

#### Scenario: A base is named
- **WHEN** CI runs `uv run scripts/check.py --base <sha>`
- **THEN** the complexity gate judges the functions, and the size gate the files, changed since that commit

#### Scenario: A delivery with a base
- **WHEN** someone runs `uv run scripts/check.py --delivery --base <sha>`
- **THEN** it exits non-zero naming `--delivery` and `--base`, and runs no gate

#### Scenario: A delivery with a scope
- **WHEN** someone runs `uv run scripts/check.py --delivery --scope planning`
- **THEN** it exits non-zero naming `--delivery` and `--scope`, and runs no gate

### Requirement: A commit runs only what its paths need
`scripts/check-paths.toml` SHALL declare `version = 1`, a `skip` group of paths no gate reads, and a `planning`
scope of `openspec/**`, `docs/superpowers/**` and `CLAUDE.md`. Staging only skipped paths needs no check; only skipped
and `planning` paths, the `planning` scope; anything else, the full check. The check's tests SHALL fail when a gate's
source, a file git would commit (not one it ignores), names a skipped or `planning` path.

#### Scenario: An OpenSpec-only commit
- **WHEN** a commit stages only files under `openspec/`
- **THEN** the declaration says the `planning` scope is needed

#### Scenario: A commit of the coding agent's settings alone
- **WHEN** a commit stages only files under `.claude/`
- **THEN** the declaration says no check is needed

#### Scenario: A commit that touches the site
- **WHEN** a commit stages a file under `openspec/` and a file under `src/`
- **THEN** the declaration says the full check is needed

#### Scenario: CI ignores the declaration
- **WHEN** a pull request changes only skipped or `planning` paths
- **THEN** CI's `test` job still runs the full check

#### Scenario: A tracked gate source names a skipped path
- **WHEN** a tracked file under `src/`, or a new file there that git doesn't ignore, names `CLAUDE.md`
- **THEN** the check's tests fail and name that file and `CLAUDE.md`

#### Scenario: A fetched docs page names a skipped path
- **WHEN** the site has been built, so `src/content/docs/docs/` holds troupe's docs, and one of those pages names
  `CLAUDE.md`
- **THEN** the check's tests pass, without the folder being deleted first

#### Scenario: Git can't list the gate sources
- **WHEN** the check's tests run outside a git checkout, or without git
- **THEN** the test that reads the gate sources fails and says git couldn't list them, rather than reading every file
  or none

## ADDED Requirements

### Requirement: A scope runs its own gates
`scripts/check.py --scope planning` SHALL run the complexity and size gates and nothing else. `scripts/check.py` SHALL
refuse a scope it doesn't know before any gate runs, naming the scope and the ones it knows, and the scopes it knows
SHALL be the scopes `scripts/check-paths.toml` declares.

#### Scenario: A planning-only commit
- **WHEN** the guard runs `scripts/check.py --scope planning` for a commit of OpenSpec files
- **THEN** the complexity and size gates run, and no test, build or lint does

#### Scenario: An archive commit grows a main spec past its ceiling
- **WHEN** a commit stages only files under `openspec/`, among them a main spec grown above the size limit
- **THEN** the guard runs `scripts/check.py --scope planning`, its size gate fails naming the spec, and the commit is
  refused

#### Scenario: An unknown scope
- **WHEN** `scripts/check.py --scope docs` runs
- **THEN** it exits with a usage error naming `docs` and `planning`, before any gate runs

#### Scenario: A scope declared but unknown to the check
- **WHEN** `scripts/check-paths.toml` declares a scope `scripts/check.py` doesn't know, or the reverse
- **THEN** the check's tests fail, naming the scope

### Requirement: No file the size gate measures is skipped
The `skip` group SHALL NOT hold a tracked text file the size gate measures: one its `[size] exclude` doesn't match and
that isn't delivered. The check's own tests SHALL fail when one is skipped.

#### Scenario: A measured path is skipped
- **WHEN** `scripts/check-paths.toml` skips `openspec/**` and the size gate excludes only `openspec/changes/archive/**`
- **THEN** the check's tests fail, naming a tracked main spec and the skip entry that covers it

#### Scenario: The skipped settings are measured by nothing
- **WHEN** `scripts/check-paths.toml` skips `.claude/**`, where `.claude/settings.json` is delivered and the skills are
  symlinks
- **THEN** the check's tests pass
