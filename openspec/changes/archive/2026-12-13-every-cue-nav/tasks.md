# Tasks

## 1. Sidebar order

- [x] 1.1 Add a unit test in `tests/unit/docs-versions.test.ts`: a version with `stagecraft/walk-through-every-cue.md`
  lists it straight after `stagecraft/build-a-flow.md`, and a version without it lists Stagecraft unchanged. Verify:
  it fails on today's `NAV` (the page sorts after the named pages).
- [x] 1.2 Name `'walk-through-every-cue'` after `'build-a-flow'` in the Stagecraft section of `NAV`. Verify: the new
  test passes, and so do the other `docs-versions` tests.

## 2. Check

- [x] 2.1 Run `uv run scripts/check.py`. Verify: every gate passes.

## Workflow follow-up

- Merge only after troupe-run/troupe#773 has merged.
- Archive the change on the branch before the merge.
