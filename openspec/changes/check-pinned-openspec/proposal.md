# Proposal

## Why

The guard on GitHub validates every OpenSpec spec and active change strictly, with the OpenSpec version
`.github/workflows/guard.yml` pins (`OPENSPEC_VERSION`, 2.0.0 today). `scripts/check.py` doesn't run that validation
at all, and a contributor's own OpenSpec may be another version (2.4.0 on the owner's Mac). So a change can pass every
local check, including the planning-scope check a commit of OpenSpec files gets, and still fail CI's guard
(troupe-run/website#216). troupe closed the same gap in troupe-run/troupe#770 (#759); this change does the same here,
so the repositories check OpenSpec locally the way CI does.

## What Changes

- `scripts/check.py` gains an `openspec strict` gate, right after the size gate. On every run it reads the pinned
  version from `guard.yml`, so the guard's pin stays the only one, and validates every main spec and active change
  with exactly that version. It judges the result with the guard's own reading and refusal, from the delivered
  `scripts/guard.py`, so its failure text matches CI's.
- The pinned version comes from an `openspec` on PATH when it reports the pin, otherwise from `npx` at the pin,
  offline first. When neither gives the pin (no Node, offline with nothing cached, a pin npm doesn't have, a run that
  reports another version, a timeout), the gate fails naming the pin and the fix. A `guard.yml` without exactly one
  exact pin fails the gate too. It never skips quietly and never validates with another version.
- The `planning` scope runs it, beside complexity and size, so a commit of OpenSpec files alone is validated before
  it's made. `--delivery` doesn't run it.
- On GitHub Actions the gate doesn't run OpenSpec and says so in the log: the guard job runs the same validation at
  the same pin.
- README's account of the check names the new gate, what it needs and how it behaves offline.

Out of scope: `guard.yml` and `scripts/guard.py` are delivered from troupe-run/infrastructure and don't change; the fix
needs neither changed.

## Capabilities

### New Capabilities

- `openspec-gate`: the check's `openspec strict` gate: strict validation at the guard's pinned version, its refusals,
  and leaving the validation to the guard job on CI. The same capability, with the same name, as troupe's.

### Modified Capabilities

- `quality-check`: the check's gate order gains the OpenSpec gate after the size gate, and the `planning` scope runs
  it as well as the complexity and size gates.

## Impact

- `scripts/check.py`: one more gate, in full and `planning`-scoped runs.
- New `scripts/openspec_pinned.py`, ported from troupe's, and its tests in `scripts/tests/`, which `--delivery` runs
  too, so a delivery that changes the guard functions it uses fails before it lands.
- Contributors need Node (`npx`) or the pinned OpenSpec on PATH to commit, as they already need Node for the full
  check. The first run downloads the pin into npm's cache; later runs use the cache and work offline.
- `README.md`.
