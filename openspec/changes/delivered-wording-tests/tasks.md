# Tasks

## 1. Build delivered wording from the delivered scripts

- [ ] 1.1 `scripts/tests/test_openspec_pinned.py`: add a helper that runs `guard.openspec_strict` on the gate's root
      with `OpenSpecScope(everything=True)` and `openspec_pinned.pinned_runner(PIN, ...)` over a fresh copy of the
      test's stand-ins, and returns its notes and decision. Use it in the passing case (notes in the output), the
      strict-validation failure and the unreadable report (notes and `decision.text()` in the output,
      `decision.rule == guard.OPENSPEC_RULE`, `decision.refused`). Keep the test's own values asserted. Verify
      `uv run python -m unittest scripts/tests/test_openspec_pinned.py` passes.
- [ ] 1.2 `scripts/tests/test_ci_scope.py`: the end-to-end cases call `ci_paths.decide(...)` with a fresh `FakeGh`,
      the same repository and the arguments `ci_scope` passes, assert `since_before` and the `check-args=` line, and
      expect `why` in stderr, in place of "only openspec/ changed" and "rebased". Verify the file passes.
- [ ] 1.3 `scripts/tests/test_check.py`: give the stand-in guard's notice website's own words, and expect those.
      Verify the file passes.
- [ ] 1.4 Verify the class: the delivered rule (`guard_wording.wording_copies`) over every tracked file names no test,
      and a scan of the scripts' tests for each delivered sentence the issue lists finds none left.

## 2. Done when

- [ ] 2.1 `uv run scripts/check.py --delivery` passes.
- [ ] 2.2 From a clean infrastructure checkout of `origin/main`, with one of `ci_paths.py`'s reasons reworded in a
      throwaway copy (not committed), `scripts/delivery_preview.py run --target website --target-dir <this worktree>`
      passes; on `main`'s tests the same replay fails. Record both for the PR.
- [ ] 2.3 `uv run scripts/check.py` passes.

## Workflow follow-up

- Draft PR closing #260. Act on Claude's review, then archive in the last implementation commit and mark it ready.
