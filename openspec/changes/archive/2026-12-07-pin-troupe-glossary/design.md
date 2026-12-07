# Design

## Context

`npm run docs:sync` (`scripts/troupe-docs-lib.mjs`, `sync`) keeps a bare clone of troupe-run/troupe in
`.cache/troupe.git`, fetching `main` and the tags on every run, or reads a local checkout when `TROUPE_DOCS` is set. It
writes /docs from `main` and the release tags, and a manifest (`src/generated/troupe-docs.json`) whose `glossary` is
the path of `main`'s `prompt-book/glossary.md`. `tests/unit/vocabulary.test.ts` reads that file and compares it
with the brand guide's §6 in both directions. Every Astro command runs the sync through the integration in
`astro.config.mjs`. troupe's pushes to `main` dispatch website's deploy, which builds and link-checks and runs no unit
tests. The weekly external link check (`links-weekly.yml`, `scripts/linkcheck-external*.mjs`) already keeps one
tracking issue and puts it on the board from a separate job that holds the board App's key.

#145 records the options. This change builds option B (pin plus a daily check), as #145's design comment recommends
and the owner chose on 2026-12-07.

## Goals / Non-Goals

**Goals:**
- A website pull request's vocabulary result depends only on the pull request, not on what troupe merged that day.
- A glossary change on troupe's `main` is reported within a day, in one issue on the board, saying exactly what to do.
- A bad or lagging pin never fails a build or a deploy. It fails the vocabulary check, which says how to fix it.

**Non-Goals:**
- Warning on troupe's pull request (#145's option A). It would need troupe to read website's brand guide, and deadlocks
  on website's "kept term with no glossary row" rule. It could go on top later as an early warning.
- An automated pull request that moves the pin. It needs a token whose pull requests run CI, which is an infrastructure
  change, and the statuses are the owner's call anyway.
- Checking that the pin is on `main`'s history. `npm run vocabulary:pin` sets it from `main`, and a hand-written id is
  reviewed like any change. (The cached clone is refreshed with only `main` and the tags, but its first `clone --bare`
  copies every branch, so "the source has it" isn't the same as "it's on `main`".)
- Changing what /docs is built from.

## Decisions

### D1. The pin is `troupe-glossary.json` at the repository root, `{ "ref": "<40-hex commit id>" }`

The file is a single closed object. It's JSON so a script can write it and a reviewer can read one line of diff. Only a
full commit id in git's own form (40 lower-case hexadecimal characters, as `git rev-parse` prints it) is accepted: a branch or tag would move under the check, which is the problem being fixed, and an
abbreviated id can become ambiguous. Unknown fields, a missing `ref`, invalid JSON or a missing file are each errors that
name the file (learned rule: a malformed input is an error, never a fall-through).

*Alternative:* a field in `package.json`. Rejected: npm tooling rewrites it, and Dependabot's PRs touch it.

### D2. The sync reads the glossary at the pin and records the result, but never fails on it

`sync` gains one step after building the versions: `pinnedGlossary(source, root)` reads `troupe-glossary.json`, checks
it (D1), resolves the commit in the same source the docs came from, and reads `docs/prompt-book/glossary.md` at it. It
writes the text to `src/generated/troupe-glossary-pinned.md` and records in the manifest either
`glossaryPin: { ref, glossary: <path> }` or `glossaryPin: { ref, problem: <message> }`. Every problem is caught and
recorded. Only an error that isn't the pin's (a bug) propagates.

Why the sync and not the test: the sync already owns the clone and `TROUPE_DOCS`, so the check reads exactly what the
build fetched, with nothing fetched twice. Why record and not fail: troupe's pushes to `main` trigger the deploy, and the
fixture build runs against a throwaway troupe that never has the pinned commit. Failing the sync would turn a vocabulary
problem into a broken deploy, which is the class of failure this change exists to remove.

The source gains `commitId(ref)` (a full id, or null; commits only), `readAt(commit, path)` (a file at a commit id,
not through `refName`, which maps anything but `main` to a tag), and `mainId()`. The local source reads both from git. The manifest also
records `troupeMain`, the commit id of the `main` the docs were built from, so the daily check's issue can name it. A
local checkout's `main` is its working tree, so it records that checkout's `HEAD`.

### D3. One comparison, shared by the check and the daily job

`scripts/vocabulary-lib.mjs` holds the Markdown readers (`section`, `table`, moved from `tests/unit/support/markdown.ts`,
which re-exports them so the other tests are unchanged) and `vocabularyDrift(guideText, glossaryText)`, which returns
the three lists: kept in §6 with no glossary row, in the glossary with no §6 status, and rejected in §6 but in the
glossary. The test asserts on the pinned glossary, and the daily job reports on `main`'s, with the same function, so
they can't disagree about what drift is.

When the test finds a kept term the pinned glossary lacks, its message says the term may be one only troupe's `main`
has and names `npm run vocabulary:pin`.

### D4. The daily job keeps one issue, and comments only when the drift changes

`.github/workflows/vocabulary-daily.yml` runs daily and on `workflow_dispatch`, never on pull requests or pushes. Its
`drift` job (`contents: read`, `issues: write`) runs `npm ci`, `npm run docs:sync` and `node scripts/vocabulary-drift.mjs`.
Its `board` job is the links job's board job, the same way: it needs `drift`, uses the `board` environment, mints the
board App's token with only organisation projects: write, checks the handed-over issue URL's shape, and adds it to
project 1. It runs no code from this repository or npm.

The script's decisions are pure functions in the lib, tested without GitHub:
- It lists open issues and filters in code by the exact title and the Actions bot (GitHub's search misses a fresh
  issue; CLAUDE.md).
- Drift and no open issue: open one. Drift and an open issue: comment only if the drift differs from what the issue
  last reported, read from a hidden marker (`<!-- vocabulary-drift: {...} -->`) in its body or latest comment that
  has one. No drift and an open issue: close it, naming the run. Otherwise nothing.
- The board job runs when the script opened or commented on the issue.
- Exit codes: drift is news, not a fault in the check, so drift alone leaves the run green with a `::warning::`; the
  issue is the signal. A sync that fails, or a `gh` call that fails, fails the run and leaves the issue as it was.

*Alternative:* fail the run on drift, as the link check fails on a broken link. Rejected: it would stay red every day
until a website change lands, which says nothing the issue doesn't, and a red scheduled run emails the owner daily.

The issue body names each term with its direction, the troupe commit (`troupeMain`), the pin's current commit, and the
fix: `npm run vocabulary:pin`, add a §6 status for each new term (and drop or reject each removed one), in one commit.

### D5. `npm run vocabulary:pin` moves the pin to troupe's current `main`

`scripts/vocabulary-pin.mjs` runs `git ls-remote https://github.com/troupe-run/troupe.git refs/heads/main`, checks that
it got exactly one 40-hex id, and writes `troupe-glossary.json`. It's how the drift issue tells you to move the pin, and
how every error message says to fix a bad one. Writing the id by hand still works and is checked the same way.

## Risks / Trade-offs

- [Drift is found up to a day late, and on website's side] → It no longer blocks anyone, and the issue goes on the
  board. troupe-side warning remains possible on top (Non-Goals).
- [GitHub pauses a public repository's schedules after 60 days without activity] → A follow-up issue in
  troupe-run/infrastructure adds `vocabulary-daily.yml` to the schedule watch (`scripts/watched-schedules.json`), as
  for the link check.
- [The pin lags for a long time, so the site's own check stops guarding `main`'s glossary] → The open issue says so
  daily on the board until it's moved.
- [A troupe history rewrite drops the pinned commit] → The check fails, naming the commit and `npm run vocabulary:pin`.
  Builds and deploys carry on (D2).

## Migration Plan

The first pin is troupe's `main` when this lands, set with `npm run vocabulary:pin`. #205 (website#206) gives §6
statuses for every term on that `main`, so the check passes. Once merged, start `vocabulary-daily.yml` by hand to prove
it runs clean and closes nothing; proving the issue path needs drift, which the tests cover, and the first real drift
proves it end to end.
