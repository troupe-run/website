# Proposal

## Why

website's script tests copy the wording of scripts delivered to it from troupe-run/infrastructure, so infrastructure
can't reword a message without failing website's delivery preview, though nothing in website broke (#260, part of
troupe-run/infrastructure#658). infrastructure's `delivered-wording` change (f2ed7c99) exported what a target needs to
build that wording itself and added the `delivered-wording` rule, which warns about a test that copies 5 words or
more. Its guide is infrastructure's `docs/delivery-preview.md`, "Testing a delivered script in a target".

Run over every tracked file on `main` (45bbbf6), the rule flags three strings:

- `scripts/tests/test_check.py:368` and `:403`: the stand-in guard's notice copies `hooks_activated`'s "Activated the
  repository's git hooks".
- `scripts/tests/test_openspec_pinned.py:184`: "every spec and active change", from `openspec_strict`.

The issue names more than the rule flags, because some copies are under 5 words or share parts with website's own
code, but each still breaks on a rewording: `test_openspec_pinned.py` 217-220 (the refusal's sentence and its item
line) and 305 (the unreadable-report refusal), and `test_ci_scope.py` 124 and 163 (ci_paths' reasons, "only openspec/
changed" and "rebased"). A delivery-preview replay with a `ci_paths` reason reworded fails website's preview today.

## What Changes

The class is "a website test expects a delivered script's sentence as written". Every such expectation is rebuilt
from the delivered script, and the tests check what website owns: how it calls the delivered script, which case was
hit, and that the delivered text reached the output.

- `test_openspec_pinned.py`: each case also runs `guard.openspec_strict(root, OpenSpecScope(everything=True),
  run=<the same stand-in runner at the pin>, notes=notes)` on the same inputs, and expects its notes and, when it
  refuses, its `decision.text()` in the gate's output. A failing case asserts `decision.rule == guard.OPENSPEC_RULE`
  and `decision.refused`. Values the test itself supplies (the pin, the change's name, OpenSpec's own message in the
  fake report) are still asserted.
- `test_ci_scope.py`: the end-to-end cases also call `ci_paths.decide(...)` with a fresh fake `gh`, the same
  temporary repository and the arguments `ci_scope` passes, and expect its `why` in stderr. The case is asserted by
  `since_before` and the `check-args=` line, not by ci_paths' words. `ci_scope.py`'s own sentences ("runs the
  planning scope") are website's, and stay asserted.
- `test_check.py`: the stand-in guard's notice is in website's own words, since a stand-in needn't sound like the
  guard. Of the issue's two options this is the smaller: the stand-in's `activate_hooks` reads no `core.hooksPath`, so
  building its notice from `guard.hooks_activated(...)` would add a value it doesn't have.
- Machine contracts stay asserted as written: `check-args=`, `::notice::` and `::warning::`, exit codes, rule ids.

Only tests change. No script, workflow or delivered file is edited.

## Capabilities

### New Capabilities

### Modified Capabilities

- `quality-check`: gains a requirement that website's tests build any delivered script's sentence from that script,
  so a rewording at the source passes website's delivery checks.

## Impact

- `scripts/tests/test_openspec_pinned.py`, `scripts/tests/test_ci_scope.py`, `scripts/tests/test_check.py`; the
  quality-check spec.
- Done when `uv run scripts/check.py --delivery` passes, the delivered `delivered-wording` rule names no website test,
  and infrastructure's `scripts/delivery_preview.py run --target website --target-dir <worktree>` passes with a
  `ci_paths` reason reworded.
- Closes #260.
