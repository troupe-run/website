# Proposal

## Why

`tests/unit/vocabulary.test.ts` checks the brand guide's §6 against troupe's glossary as it is on troupe's `main` at
the moment the check runs. So any troupe merge that adds, renames or removes a glossary term fails `test` on every
website commit from then on: main, every pull request and every Dependabot update, until someone adds the status. The
failure lands on whoever touches website next, not on the change that caused it. It has happened four times: runner,
runtime and engine (2026-11-19), approver (2026-11-26), flow and step (2026-12-01), and tool, waiting and question
(2026-12-05 and 2026-12-07) (#145). The owner unparked #145 on 2026-12-07.

## What Changes

The design recorded on #145 (option B), decided here:

- **A pin.** A new file, `troupe-glossary.json`, names one troupe commit by its full id. The vocabulary check reads
  troupe's glossary at that commit, not at `main`, so a website pull request's result no longer depends on what troupe
  merged that day.
- **A malformed or missing pin is an error.** If the pin is missing, isn't a full commit id, has other fields, or names
  a commit the troupe source doesn't have, the check fails, names `troupe-glossary.json` and says how to fix it. It
  never falls back to `main`.
- **The pin never stops a build or a deploy.** `npm run docs:sync` reads the glossary at the pin as well as building
  the docs from `main` and the tags as today. A pin that lags `main`, or a bad one, is recorded for the check to
  report and never fails the sync. That matters because troupe's pushes to `main` trigger website's deploy, which runs
  no unit tests.
- **A daily drift check.** A new scheduled workflow (`vocabulary-daily.yml`, also runnable by hand, never on pull
  requests) compares §6 with the glossary on troupe's current `main`. When they differ, it opens one "troupe's glossary
  has terms the brand guide has no status for" issue, or comments on the open one when the list changes. The issue
  names each term and its direction, the troupe commit, and how to move the pin. A board job puts it on the troupe
  roadmap board, as the weekly link check does. When they agree, it closes the open issue.
- **Moving the pin is an ordinary website change.** `npm run vocabulary:pin` sets the pin to troupe's current `main`.
  The same commit adds the §6 statuses, so the check passes.
- The open question on #145, one updated issue or an automated draft pull request that moves the pin, is settled as
  **the issue**: a draft pull request whose CI runs needs a new token, which is an infrastructure change, and the
  statuses it would need are the owner's call anyway.

## Capabilities

### New Capabilities

### Modified Capabilities

- `vocabulary`: the check reads troupe's glossary at a pinned commit, not `main`; a malformed pin fails the check; the
  pin doesn't affect the build; a daily check reports drift against `main` in one issue.

## Impact

- New: `troupe-glossary.json`, `scripts/vocabulary-lib.mjs` (the comparison, shared by the check and the daily job),
  `scripts/vocabulary-drift.mjs`, `scripts/vocabulary-pin.mjs`, `.github/workflows/vocabulary-daily.yml`, and their
  tests.
- Changed: `scripts/troupe-docs-lib.mjs` (the sync reads the glossary at the pin and records it in the manifest),
  `tests/unit/vocabulary.test.ts`, `tests/unit/support/markdown.ts` (shares the lib's Markdown readers), `package.json`
  (one script).
- Website only. troupe isn't touched. The board job reuses website's `board` environment, which infrastructure limits
  to `main`, not to one workflow, so it needs no infrastructure change. A follow-up issue in infrastructure adds the
  new schedule to the schedule watch (`scripts/watched-schedules.json`), so a schedule GitHub pauses is noticed.
- Drift is found within a day, not on troupe's pull request. Warning on troupe's side (#145's option A) isn't built
  here. It could go on top later.
