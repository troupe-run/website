# Proposal

## Why

`scripts/check-paths.toml` skips `openspec/**`, `.claude/**`, `docs/superpowers/**` and `CLAUDE.md`, so a commit that
stages only those runs no check. But `quality-gates.toml`'s size gate excludes only `**/fixtures/**`,
`openspec/changes/archive/**` and `package-lock.json`, so it measures the main specs, the active changes,
`openspec/config.yaml`, the original design and plan under `docs/superpowers/`, and `CLAUDE.md`. Such a commit, such as
an archive commit just before merging, can push a file past its limit with no local warning; only CI's full check
catches it, and it costs another push (troupe-run/website#214). troupe-run/infrastructure had the same gap and fixed it
in troupe-run/infrastructure#548 by moving `openspec/**` from `[skip]` into a scope no test is tagged with.

## What Changes

- `scripts/check-paths.toml`: `openspec/**`, `docs/superpowers/**` and `CLAUDE.md` move from `[skip]` into a new
  `[scopes.planning]`. `.claude/**` stays skipped: the size gate measures nothing tracked there
  (`.claude/settings.json` is delivered, and the skills are symlinks).
- `scripts/check.py` gains `--scope <name>` (repeatable), which the guard passes for a commit of scoped paths alone.
  `--scope planning` runs the complexity and size gates and nothing else: no test reads these paths, and no build,
  lint or type check reads them (the existing gate-source test pins that). An unknown scope is a usage error naming
  the scope and the known ones.
- The check's tests: port infrastructure's `test_no_file_the_size_gate_measures_is_skipped`, shown failing on today's
  declaration before the fix; pin that `check.py`'s scopes are the declaration's; update the tests that say the
  declaration skips `openspec/**` and declares no scopes; extend the gate-source test to the `planning` paths.
- `CLAUDE.md`'s OpenSpec step says a commit of planning files alone runs only the complexity and size gates.

## Capabilities

### New Capabilities

(none)

### Modified Capabilities

- `quality-check`: "Paths no gate reads skip the check" becomes "A commit runs only what its paths need": a `planning`
  scope that runs the complexity and size gates, a skip list that holds no measured file, and a test that pins it.
- `contributing`: CLAUDE.md's OpenSpec step says a planning-only commit runs the complexity and size gates rather than
  skipping the check.

## Impact

- `scripts/check-paths.toml`, `scripts/check.py`, `scripts/tests/test_check.py`, `CLAUDE.md`.
- A commit of planning files alone now takes the size and complexity gates' few seconds instead of nothing.
- CI is unchanged: it ignores the declaration and always runs the full check.
- The guard's files are delivered from infrastructure and aren't changed: its `check-scope` already passes
  `--scope <name>` for a declared scope.
- The sibling change in troupe-run/troupe (troupe#733) takes the same approach for troupe's `openspec/**`.
