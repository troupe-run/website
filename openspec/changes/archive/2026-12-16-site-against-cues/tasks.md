# Tasks

## 1. The research-step check

- [x] 1.1 Add the check (design D3) to `tests/unit/vocabulary.test.ts`, and run it on main's copy first: it fails,
      naming `principles.md`, `how.md` and the brand guide's §7 example.

## 2. Copy

- [x] 2.1 `src/content/copy/principles.md`: the "Escalation that does its homework" body (design D1).
- [x] 2.2 `src/content/copy/how.md`: the Cue step's "with the research done" becomes "with a brief and a
      recommendation" (design D2).
- [x] 2.3 `docs/brand-guide.md` §7: the "Yes" example follows 2.2.
- [x] 2.4 The check from 1.1 passes, and the built landing page shows the new text (screenshot at 320px and desktop).

## 3. Glossary pin

- [x] 3.1 `npm run vocabulary:pin`; the vocabulary check fails, naming output, step tools and source.
- [x] 3.2 §6 gives each "In use, 2026-12-16: from 0.6.0" (design D4); the vocabulary check passes.

## 4. Docs sidebar

- [x] 4.1 A test in `tests/unit/docs-versions.test.ts` that a version with `stagecraft/sources.md` lists it straight
      after Walk a flow through every cue, and one without it lists Stagecraft as before; it fails first.
- [x] 4.2 `src/lib/docs-nav.ts` names `sources` after `walk-through-every-cue` (design D5); the test passes.

## 5. Finish

- [x] 5.1 `uv run scripts/check.py` passes.
- [x] 5.2 Re-check after troupe-run/troupe#746, #747 and #748 merge: move the pin to troupe's `main`, compare the
      Principles body with troupe's `docs/programme/principles.md`, decide whether #747's new Prompt book pages need
      naming in the sidebar, and update the pull request's list of what was checked.
- [x] 5.3 A test in `tests/unit/docs-versions.test.ts` that Prompt book lists `value-types` after `config-schema`,
      `error-codes` and `notice-codes` after `events`, and the glossary last, and lists a version without them as
      before; it fails first. `src/lib/docs-nav.ts` names them (design D6); the test passes.
- [x] 5.4 `uv run scripts/check.py` passes again.
