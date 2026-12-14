# Tasks

## 1. The gate script

- [x] 1.1 `scripts/openspec_pinned.py` reads `OPENSPEC_VERSION` from `guard.OPENSPEC_PIN` as text (design D3): exactly
  one exact version, quotes and a trailing comment allowed. Verify: `scripts/tests/test_openspec_pinned.py` covers one
  pin, a quoted pin, a commented pin, no file, no pin, two pins, `^2.0.0`, `latest` and an empty value, each refusal
  naming the file, what it found and troupe-run/infrastructure; `uv run scripts/check.py --delivery` passes.
- [x] 1.2 The runner takes `openspec` on PATH when its `--version` is the pin, otherwise
  `npx --yes --prefer-offline @fission-ai/openspec@<pin>` after its `--version` is the pin, with telemetry off, no
  `GITHUB_TOKEN`, and the named limits (design D4, D5). Verify: tests with stand-in `which` and `run` for PATH at the
  pin, PATH at another version with npx, no npx, npx failing (its error's end in the message), npx printing another
  version, and a timeout; each failure names the pin and the fix, and none runs `validate`.
- [x] 1.3 The gate judges the run with `guard.openspec_strict` over everything and prints the guard's note on a pass
  (design D1, D2). Verify: tests that a failing report fails naming the requirement, a valid one passes printing the
  version and count, and an unreadable report fails.
- [x] 1.4 With `GITHUB_ACTIONS=true` the gate prints that the guard job validates OpenSpec and passes without running
  anything (design D6). Verify: a test with `GITHUB_ACTIONS=true` whose `which` and `run` fail if called.

## 2. Wire it into the check

- [x] 2.1 `scripts/check.py` runs `openspec strict` after `size` and before `npm ci` in a full run, `SCOPES["planning"]`
  names it, `--delivery` doesn't run it, and the docstring says so (design D7). Verify: `scripts/tests/test_check.py`
  asserts the gate's place in `LABELS`, the planning scope's three gates, and the delivery's gates unchanged.
- [x] 2.2 End to end against the real pinned OpenSpec, with OpenSpec 2.4.0 on PATH: a requirement the pin rejects, in
  a main spec and in an active change, fails `uv run scripts/check.py --scope planning` at `openspec strict`, naming
  OpenSpec 2.0.0 and the requirement; removed, the gate passes. Verify: run it and record the output in the PR.

## 3. Docs

- [x] 3.1 README's account of `uv run scripts/check.py` names the OpenSpec gate, what it needs (Node, or the pin on
  PATH), that the planning scope runs it, its offline behaviour and its refusals' fixes. Verify: the README text
  matches the gate's messages, and `npm run format:check` passes.

## 4. Check

- [x] 4.1 `openspec validate check-pinned-openspec --strict` passes at 2.0.0 (through the new gate itself).
- [x] 4.2 `uv run scripts/check.py` passes in full, with the slot. Verify: its output ends `check: all gates passed`
  and shows the `openspec strict` gate passing.

## Workflow follow-up

- Draft PR closing #216, act on Claude's review, archive on the branch, then ready-to-queue to the coordinator.
- After the merge, check #216 is closed and its card says Done.
