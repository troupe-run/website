# Tasks

## 1. The failing test first

- [x] 1.1 Port infrastructure's `test_no_file_the_size_gate_measures_is_skipped` into `scripts/tests/test_check.py`
  (design D5), and run it on today's declaration: it fails naming files under `openspec/`, `docs/superpowers/` and
  `CLAUDE.md`, and none under `.claude/`. Record the output here.
  - Run on 4fdf802's declaration, `python3 -m unittest
    scripts.tests.test_check.CheckPaths.test_no_file_the_size_gate_measures_is_skipped`: FAILED, "the size gate
    measures these, but the commit check skips them", 22 files: `CLAUDE.md` (skipped by `CLAUDE.md`), both files under
    `docs/superpowers/` (by `docs/superpowers/**`), and 19 under `openspec/` (by `openspec/**`): `openspec/config.yaml`,
    the 12 main specs and this change's 6 files. None under `.claude/`.

## 2. The scope

- [x] 2.1 `scripts/check.py`: `--scope <name>` (repeatable, argparse choices from `SCOPES`), running only the gates
  `SCOPES` names for the given scopes; refused with `--delivery`; the docstring and usage say so (design D3, D4).
  Verify with new tests in `scripts/tests/test_check.py`: `--scope planning` runs exactly complexity and size, with
  `--base` passed on; `--scope docs` exits 2 naming `docs` and `planning` before any gate; `--scope` with
  `--delivery` exits naming both before any gate.
- [x] 2.2 `scripts/check-paths.toml`: move `openspec/**`, `docs/superpowers/**` and `CLAUDE.md` to
  `[scopes.planning]`, keep `.claude/**` in `[skip]`, and say why in its comments (design D1, D2). Verify: the 1.1
  test passes.
- [x] 2.3 Update the declaration tests: version 1, `.claude/**` skipped, `planning` declared with those three entries;
  `SCOPES`' keys equal the declared scopes; the guard gives `planning` for an OpenSpec-only commit, nothing for a
  `.claude/`-only one, and the full check for one touching `src/`; the gate-source test covers the `planning` paths.
  Verify: `uv run scripts/check.py --delivery` (runs every test under `scripts/tests/`) passes.
  - `check.py tests passed in 1.1s`, `check: all gates passed` (72 tests). `uv run scripts/check.py --scope docs`
    exits 2: `argument --scope: invalid choice: 'docs' (choose from 'planning')`.

- [x] 2.4 The main spec's "The check refuses arguments it doesn't take" still said `--scope` is refused because no
  scope is declared (Claude's review of e8eecb6, must-fix): the delta modifies it to name `--scope` and the
  `--delivery` with `--scope` refusal, and `test_base_is_the_one_option_and_reaches_the_gates` is renamed
  `test_base_reaches_the_gates`, since `--base` is no longer the one option. Verify: `openspec validate planning-scope
  --strict` passes, and `uv run scripts/check.py --delivery` passes.
  - `Change 'planning-scope' is valid`; the delivery check below.

## 3. Docs

- [x] 3.1 CLAUDE.md's OpenSpec step: a commit of planning files alone runs only the complexity and size gates.
  Verify: `grep -n "planning files" CLAUDE.md` shows the new wording, and no file outside `openspec/changes/archive/`
  still says the check is skipped for planning files (`git grep -n "skips the check"`).
  - The grep finds only `openspec/specs/contributing/spec.md:79`, which this change's delta replaces at archive, the
    guard's own message for skipped paths, and a test comment about skipped paths.

## 4. Verification

- [x] 4.1 Run the scope end to end: stage a change to a main spec that grows it above `[size] block_above` in a
  scratch commit attempt and see the guard run `scripts/check.py --scope planning` and the size gate refuse it, then
  undo it; then commit this change's own planning files and see the guard run the scope and pass. Record both outputs.
  - Refused: `openspec/specs/vocabulary/spec.md` grown to 63,421 bytes and committed alone. `guard: only openspec/** is
    staged; running scripts/check.py --scope planning instead of the full check`, then `complexity passed in 0.1s`,
    `size: FAIL openspec/specs/vocabulary/spec.md: grew from 10,921 to 63,421 bytes, above the limit of 49,152`,
    `guard: commit-checks: the size gate failed.` Restored with `git restore --staged --worktree`.
  - Passed: the commit that ticks these tasks stages only this file; its guard output is in the pull request.
- [x] 4.2 `uv run scripts/check.py` (the full check) passes, and `openspec validate planning-scope --strict` passes.
  - The guard ran the full check for ff76431: `check: all gates passed`, `guard: the check passed in 135s` (279 e2e
    tests passed). `openspec validate planning-scope --strict`: `Change 'planning-scope' is valid`.

## Workflow follow-up

- Draft PR closing #214; act on Claude's review of the last push; archive; mark ready; ask the owner to merge.
