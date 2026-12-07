# Tasks

## 1. The shared comparison

- [ ] 1.1 `scripts/vocabulary-lib.mjs` holds `section`, `table` and `vocabularyDrift`; `tests/unit/support/markdown.ts`
  re-exports the readers. New unit tests cover `vocabularyDrift`'s three lists, including a rename, and the existing
  tests that use the readers pass unchanged.

## 2. The pin and the sync

- [ ] 2.1 Write a failing test first for each D1 case (missing file, invalid JSON, not an object, missing `ref`, another
  field, `main`, a tag, an abbreviated id, upper-case hex refused, a commit the source lacks, a
  commit with no glossary), then make `pinnedGlossary` pass them; each message names `troupe-glossary.json`, the value
  and `npm run vocabulary:pin`.
- [ ] 2.2 The source gains `commitId` and `readAt` (remote and local), and `sync` writes
  `src/generated/troupe-glossary-pinned.md`, `glossaryPin` and `troupeMain`. Tests: a pin behind `main` with a
  glossary change after it (the pinned text is the old one; /docs/next/ has the new one); a bad pin leaves the sync
  successful with `problem` recorded; the fixture build still passes.
- [ ] 2.3 `scripts/vocabulary-pin.mjs` and `npm run vocabulary:pin`, with tests of its parsing of `ls-remote` output
  (one id, none, several, malformed). Set `troupe-glossary.json` with it.

## 3. The check

- [ ] 3.1 Before changing the test, record that main's behaviour holds for the cases that must stay the same: the
  vocabulary test passes against the current pin with today's §6 (differential: the same §6 and glossary text give the
  same lists through `vocabularyDrift` as through the old inline code).
- [ ] 3.2 `tests/unit/vocabulary.test.ts` reads the pinned glossary through the manifest, fails with the recorded
  problem when there is one, and says to move the pin when a kept term is missing. Its comment and the spec references
  say "pinned", not "main".

## 4. The daily check

- [ ] 4.1 The decision functions (matching the issue, open/comment/close/none with the marker, the board URL, the exit
  code, the issue body) are pure, in `scripts/vocabulary-lib.mjs`, with unit tests for every scenario in the spec's
  daily-check requirement.
- [ ] 4.2 `scripts/vocabulary-drift.mjs` runs them with `gh`; outside Actions it prints what it would do. Run it locally
  against today's troupe `main` and record the output.
- [ ] 4.3 `.github/workflows/vocabulary-daily.yml`, with a workflow-shape test like `links-weekly-board.test.ts`: the
  triggers (schedule and dispatch only), permissions, the board job's isolation, and the URL check before
  `item-add`.

## 5. Finish

- [ ] 5.1 `openspec validate pin-troupe-glossary --strict` passes, and `uv run scripts/check.py` passes.
- [ ] 5.2 File the infrastructure issue that adds `vocabulary-daily.yml` to the schedule watch, on the board, and link
  it from the pull request.

## Workflow follow-up

- `/openspec-archive-change` before merging; after the merge, check #145 closed and its card says Done.
- After the merge, start `vocabulary-daily.yml` by hand (`gh workflow run vocabulary-daily.yml -R troupe-run/website`)
  and check it runs green with no issue opened.
