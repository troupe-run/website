# Spec Delta

## MODIFIED Requirements

### Requirement: The contributor docs describe the workflow
CLAUDE.md SHALL describe the path every change follows: an issue, an OpenSpec change on a branch named exactly after
it, a draft pull request that closes the issue, Claude's review of the last push acted on, the pull request marked
ready once that review is clean, the change archived on the branch, and the owner's rebase merge through the merge
queue. CLAUDE.md SHALL link the org's development-workflow guide, and README.md the org's contributing guide, rather
than restate them.

#### Scenario: An agent starts a session
- **WHEN** a coding agent reads CLAUDE.md
- **THEN** it finds the workflow's steps in order, the check to run before each commit, and that a refused action is
  followed by the refusal's fix, not a workaround

#### Scenario: An agent opens a pull request
- **WHEN** a coding agent reads CLAUDE.md's pull request step
- **THEN** it finds that the pull request is opened as a draft (`gh pr create --draft`), that Claude reviews a draft,
  and that CI's `test` waits until the pull request is marked ready

#### Scenario: An agent finishes a pull request
- **WHEN** a coding agent reads CLAUDE.md's step after the pull request
- **THEN** it finds that it waits for Claude's review of the last push, fixes or answers each finding, resolves only
  nits, raises decisions and disputed must-fixes with the owner, marks the pull request ready (`gh pr ready <n>`) once
  the review of the last push leaves no must-fix or decision open, and that a merge needs every conversation resolved,
  with the org's development-workflow guide linked for the tiers
- **AND** it finds that the review resolves its own must-fixes once they're addressed, and its own nits once a push has
  fixed them, so a nit fixed by a push needs no reply or resolve
- **AND** it finds that a must-fix fixed by a push gets no "fixed" reply, and that a reply needing a discussion goes
  before the push
- **AND** it finds that the review judges a reply to a must-fix when it's posted, and that the run is re-run
  (`gh run rerun <id>`) only if it fails
- **AND** it finds that the pull request is marked ready only once the review of the last push has completed: the
  required `claude review completed` check passed, or, if it failed, the run it names was re-run and passed

#### Scenario: An agent merges a pull request
- **WHEN** a coding agent reads CLAUDE.md's merge step, with the change archived on the branch, `test` passed and
  every conversation resolved
- **THEN** it finds that it asks the owner to merge, and that the owner adds the pull request to the merge queue,
  which lands it by rebase once `test` and `guard (workflow rules)` pass on the queued commit, with
  `claude review completed` having passed on the pull request's head first (the review skips a merge group, which
  counts as passed)
- **AND** it finds that the `troupe-run-merge` App can queue a pull request by itself once it judges it safe, asking
  for a sign-off only where `main`'s rules require DCO, which website's don't, and that `gh pr view` can't show the queue while a
  GraphQL query for `isInMergeQueue` and `mergeQueueEntry { state }` can
- **AND** it finds no merge command for it to run: `gh pr merge` and **Merge when ready** are named only as the
  owner's, and `gh pr merge <n> --rebase --admin`, which skips the queue, as the owner's route for emergencies

#### Scenario: A person looks for how work flows
- **WHEN** a contributor reads README.md
- **THEN** it links the org's contributing guide at `https://github.com/troupe-run/.github/blob/main/CONTRIBUTING.md`
  for the workflow, and doesn't restate the workflow's steps


#### Scenario: An agent proposes a change
- **WHEN** a coding agent reads CLAUDE.md's OpenSpec step
- **THEN** it finds that it commits the proposal before editing any code, because the guard refuses a commit that
  leaves tracked edits out and skips the check only for a commit of planning files alone

#### Scenario: An agent folds another issue into an archived change
- **WHEN** a coding agent needs to add another issue to a change that's archived on its branch but not merged
- **THEN** CLAUDE.md tells it to revert the archive commit, update and apply the change, and archive it again

#### Scenario: An agent waits for a pull request
- **WHEN** a coding agent waits for a review, a push, CI or a merge
- **THEN** CLAUDE.md tells it to use `gh event listen` with a timeout rather than polling

#### Scenario: An agent records a merge
- **WHEN** a coding agent reads CLAUDE.md's step after the merge
- **THEN** it finds that the record of the pull request and archived change goes on the closed issue, and that any
  other note goes only on an issue or pull request it has checked is still open

## ADDED Requirements

### Requirement: CLAUDE.md says what to do when things get tangled
CLAUDE.md SHALL have a section, "When things get tangled", that says how to land a change whose check reads troupe's
`main`, how to land two changes that each fail the check without the other, how to redo a Dependabot update in an
OpenSpec change, how a script finds an existing issue, and what to do if the `troupe-fixture` deletion test fails
again.

#### Scenario: A check depends on an unmerged troupe change
- **WHEN** a coding agent's change here needs a troupe change that isn't on troupe's `main` yet
- **THEN** CLAUDE.md tells it to land troupe's part first, then re-sync and commit

#### Scenario: Two changes need each other
- **WHEN** two changes each fail the check without the other
- **THEN** CLAUDE.md tells the agent to land them as one commit and one pull request that closes both issues and
  archives both changes

#### Scenario: A Dependabot update is redone in a change
- **WHEN** a coding agent carries a Dependabot update in an OpenSpec change
- **THEN** CLAUDE.md tells it to apply Dependabot's own diff and check that only its packages moved in the lockfile

#### Scenario: A script looks for an existing issue
- **WHEN** a coding agent writes a script that finds an issue before opening one
- **THEN** CLAUDE.md tells it to list issues and filter in code, because `gh issue list --author` and `--search` go
  through GitHub's search, which can miss an issue an Action opened minutes before

#### Scenario: The fixture deletion test fails again
- **WHEN** `tests/unit/troupe-fixture.test.ts`, "is deleted after the build, when it passes", fails on CI
- **THEN** CLAUDE.md says it has failed once before (2026-10-26), and tells the agent to tell the owner and propose an
  issue, naming the unconfirmed cause

### Requirement: README.md says how to test against a troupe the real tags would break
README.md's "Running it locally" SHALL say that both test suites sync the real troupe-run/troupe when they start, and
how to run them against a troupe with no tags, so a test can be shown to fail on code the real tags would break.

#### Scenario: A test is shown to fail first
- **WHEN** a contributor wants to see a test fail against old or broken code that the real troupe's tags would make
  throw
- **THEN** README.md tells them to point `TROUPE_DOCS` at a clone with no tags, and to rebuild `dist/` and
  `dist-fixture/` afterwards

### Requirement: The context says brand art starts with option sheets
The `context` in `openspec/config.yaml` SHALL say, under Working, that brand art (avatars, icons, characters) starts
with labelled option sheets rendered at the sizes that matter, light and dark, and that the picks are recorded in the
design before the real sources are drawn.

#### Scenario: A change draws brand art
- **WHEN** an agent proposes a change that adds or redraws an avatar, icon or character, and reads the context
- **THEN** it plans option sheets first, the treatment and then each item's options, at the sizes that matter (for
  GitHub avatars 20, 40 and 120px), before drawing any final asset
