# Proposal

## Why

troupe-run/website#193. What agents have learned about working in this repository has built up in their session
memories (17 of them, reviewed against `origin/main` on 2026-12-05) instead of in the repository, where every session
and every person can read it. Anything still true and useful moves into the repository; the rest is already said in
CLAUDE.md or the org's development-workflow guide, or is stale. The memory files themselves are outside the repository
and are removed after the merge.

The review also found CLAUDE.md's merge step wrong in two places. It says the merge queue lands a pull request once
`claude review completed` passes on the queued commit, but `claude-review.yml` skips every job in a merge group, which
counts as passed: the review has to have passed on the pull request's head before it's queued. And it doesn't mention
the `troupe-run-merge` App, which queues safe pull requests in website by itself. Since troupe-run/infrastructure#486
(owner decision, 2026-12-05) the App asks for a sign-off only where a repository's `main` rules require DCO, so
website's pull requests, which take no sign-off, qualify.

## What Changes

- CLAUDE.md, step 2: commit the proposal before editing code, because the guard refuses a commit that leaves tracked
  edits out, and a commit of planning files alone skips the check.
- CLAUDE.md, step 6: `claude review completed` must pass on the pull request's head before it's queued; the
  `troupe-run-merge` App can queue a safe pull request by itself, with no sign-off needed here; how to fold another
  issue into a change that's archived but not merged; how to see whether a pull request is in the queue (GraphQL, as
  `gh pr view` has no field for it); and `gh event listen` to wait rather than poll.
- CLAUDE.md, step 7: the after-merge record goes on the closed issue; any other note only on an issue or pull request
  that's still open.
- CLAUDE.md, a new short section, "When things get tangled": a check that reads troupe's `main`; two changes that each
  fail the check without the other; a Dependabot update redone in a change; finding an existing issue from a script;
  and the one-off `troupe-fixture` test failure.
- README.md, "Running it locally": both test suites sync the real troupe-run/troupe, and how to run them against code
  the real tags would break.
- `openspec/config.yaml`, Working: brand art starts with option sheets at the sizes that matter.

Documentation only. No behaviour of the site, its build or its checks changes.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `contributing`: the workflow requirement's merge scenario now says `claude review completed` passes on the pull
  request's head, not the queued commit, and that the auto-merge App can queue website's pull requests with no
  sign-off; new scenarios cover committing the proposal first, reopening an archived change, reading the queue's
  state, waiting with `gh event listen`, and commenting only where it's still open. New requirements say CLAUDE.md has
  a "When things get tangled" section, README.md says how to test against a troupe with no tags, and the context says
  brand art starts with option sheets.

## Impact

`CLAUDE.md`, `README.md`, `openspec/config.yaml` and `openspec/specs/contributing/spec.md`. No code, tests, build or
dependencies.
