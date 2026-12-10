# Tasks

## 1. The failing test first

- [ ] 1.1 Port infrastructure's `test_no_file_the_size_gate_measures_is_skipped` into `scripts/tests/test_check.py`
  (design D5), and run it on today's declaration: it fails naming files under `openspec/`, `docs/superpowers/` and
  `CLAUDE.md`, and none under `.claude/`. Record the output here.

## 2. The scope

- [ ] 2.1 `scripts/check.py`: `--scope <name>` (repeatable, argparse choices from `SCOPES`), running only the gates
  `SCOPES` names for the given scopes; refused with `--delivery`; the docstring and usage say so (design D3, D4).
  Verify with new tests in `scripts/tests/test_check.py`: `--scope planning` runs exactly complexity and size, with
  `--base` passed on; `--scope docs` exits 2 naming `docs` and `planning` before any gate; `--scope` with
  `--delivery` exits naming both before any gate.
- [ ] 2.2 `scripts/check-paths.toml`: move `openspec/**`, `docs/superpowers/**` and `CLAUDE.md` to
  `[scopes.planning]`, keep `.claude/**` in `[skip]`, and say why in its comments (design D1, D2). Verify: the 1.1
  test passes.
- [ ] 2.3 Update the declaration tests: version 1, `.claude/**` skipped, `planning` declared with those three entries;
  `SCOPES`' keys equal the declared scopes; the guard gives `planning` for an OpenSpec-only commit, nothing for a
  `.claude/`-only one, and the full check for one touching `src/`; the gate-source test covers the `planning` paths.
  Verify: `uv run scripts/check.py --delivery` (runs every test under `scripts/tests/`) passes.

## 3. Docs

- [ ] 3.1 CLAUDE.md's OpenSpec step: a commit of planning files alone runs only the complexity and size gates.
  Verify: `grep -n "planning files" CLAUDE.md` shows the new wording, and no file outside `openspec/changes/archive/`
  still says the check is skipped for planning files (`git grep -n "skips the check"`).

## 4. Verification

- [ ] 4.1 Run the scope end to end: stage a change to a main spec that grows it above `[size] block_above` in a
  scratch commit attempt and see the guard run `scripts/check.py --scope planning` and the size gate refuse it, then
  undo it; then commit this change's own planning files and see the guard run the scope and pass. Record both outputs.
- [ ] 4.2 `uv run scripts/check.py` (the full check) passes, and `openspec validate planning-scope --strict` passes.

## Workflow follow-up

- Draft PR closing #214; act on Claude's review of the last push; archive; mark ready; ask the owner to merge.
