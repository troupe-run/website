# contributing Specification

## Purpose

What the repository tells a contributor, person or agent, before they change it: the tools to install, the path every
change follows, the commit rules, the licensing, and how a fix from outside reaches `main`.

## Requirements

### Requirement: The contributor docs name the tools to install
README.md SHALL say to install uv and Node (at the version in `.nvmrc` or later), and that `uv run scripts/check.py`
is the check that runs before every commit and in CI. It SHALL also say how to run the site locally: the dev server,
the sync from troupe-run/troupe and its `TROUPE_DOCS` override, the fixture build, the test suites and their ports,
and brand assets.

#### Scenario: A new contributor sets up
- **WHEN** a contributor follows README.md's set-up steps on a machine with neither uv nor the repository's
  dependencies
- **THEN** `uv run scripts/check.py` runs to completion

#### Scenario: A contributor previews unpushed troupe docs
- **WHEN** a contributor reads README.md's notes on running the site locally
- **THEN** they find that `/docs` is fetched from troupe-run/troupe on every build, that an edit under
  `src/content/docs/docs/` is lost, and that `TROUPE_DOCS` points the build at their own troupe checkout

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
  for a sign-off only where `main`'s rules require DCO, which website's don't, and that `gh pr view` can't show the
  queue while a GraphQL query for `isInMergeQueue` and `mergeQueueEntry { state }` can
- **AND** it finds no merge command for it to run: `gh pr merge` and **Merge when ready** are named only as the
  owner's, and `gh pr merge <n> --rebase --admin`, which skips the queue, as the owner's route for emergencies

#### Scenario: A person looks for how work flows
- **WHEN** a contributor reads README.md
- **THEN** it links the org's contributing guide at `https://github.com/troupe-run/.github/blob/main/CONTRIBUTING.md`
  for the workflow, and doesn't restate the workflow's steps

#### Scenario: An agent proposes a change
- **WHEN** a coding agent reads CLAUDE.md's OpenSpec step
- **THEN** it finds that it commits the proposal before editing any code, because the guard refuses a commit that
  leaves tracked edits out and runs only the complexity and size gates for a commit of planning files alone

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

### Requirement: Commits are Conventional and need no sign-off
CLAUDE.md SHALL say that commit messages are Conventional Commits and that this repository asks for no DCO sign-off
and no CLA. Neither CLAUDE.md nor README.md SHALL tell contributors to sign off commits.

#### Scenario: A contributor reads the commit rules
- **WHEN** a contributor reads CLAUDE.md
- **THEN** it says commits are Conventional, and says no sign-off is needed

#### Scenario: Nothing here asks for a sign-off
- **WHEN** a contributor reads README.md or CLAUDE.md
- **THEN** neither tells them to run `git commit -s` or add a `Signed-off-by:` line

### Requirement: Contributions keep the repository's licences
README.md SHALL name MIT for code and CC BY 4.0 for content, and say that the troupe name, mark and characters are
trademarks licensed under neither. It SHALL link the org's contributing guide for the terms contributions come in on.

#### Scenario: A contributor checks the terms
- **WHEN** a contributor reads README.md's licence section
- **THEN** it names both licences and the trademark exception, and links the org's contributing guide, with no
  separate agreement to sign

### Requirement: An outside fix is carried by a maintainer
README.md SHALL tell an outside contributor that their **Improve this page** pull request will fail the `guard` check
and that this is expected, and SHALL link the org's contributing guide's "A fix from outside" section for what happens
to their fix next.

#### Scenario: A fork pull request's guard check fails
- **WHEN** an outside contributor opens a pull request from GitHub's web editor and sees the `guard` check fail
- **THEN** README.md tells them that's expected and links the org guide's section on what happens to their fix next

### Requirement: The repository has no contributing guide of its own
The repository SHALL hold no `CONTRIBUTING.md` (at its root, in `.github/` or in `docs/`), so GitHub shows the org's
guide from troupe-run/.github for it. No committed file outside the historical records (`docs/superpowers/` and
OpenSpec changes) and the test that checks this SHALL link to a `CONTRIBUTING.md` other than the org guide's URL.

#### Scenario: GitHub shows the org's guide
- **WHEN** a contributor opens the repository's contributing link on GitHub
- **THEN** it shows troupe-run/.github's `CONTRIBUTING.md`, because the repository has none of its own

#### Scenario: A guide of its own comes back
- **WHEN** a commit adds `CONTRIBUTING.md` at the root, in `.github/` or in `docs/`, or a file links to
  `CONTRIBUTING.md` by a relative path
- **THEN** `uv run scripts/check.py` fails and names the file

### Requirement: Every proposed change plans acting on Claude's review
The `context` in `openspec/config.yaml` SHALL say that before archiving, the author waits for Claude's review of the
last push and acts on each finding by its tier: fixes or answers every must-fix and nit, resolves only nits, and
raises decisions and disputed must-fixes with the owner. It SHALL say that the review resolves its own must-fixes, and
its own nits once a push has fixed them, and SHALL name troupe-run/infrastructure's development-workflow guide as the
source of the tiers.

#### Scenario: A change is proposed
- **WHEN** an agent runs `/openspec-propose` in this repository and reads the context it's given
- **THEN** the context tells it to wait for Claude's review of the last push and act on each finding by its tier
  before archiving, so the change's tasks plan that step

#### Scenario: A nit is fixed by a push
- **WHEN** an agent reads the context's "Before archiving" bullet after pushing a fix for a nit
- **THEN** it finds that the review resolves that nit itself, so it needn't be resolved by hand, and that the author
  still resolves only nits

### Requirement: The context says how the review takes replies and readiness
The `context` in `openspec/config.yaml` SHALL say, in its "Before archiving" bullet, that the review judges a reply to
one of its must-fixes when it's posted, re-run only if that run fails; that a must-fix fixed by a push gets no "fixed"
reply, a reply needing a discussion going before the push; and that the pull request is marked ready only once the
review of the last push has completed (the required `claude review completed` check passed).

#### Scenario: A must-fix is answered without a push
- **WHEN** an agent reads the context's "Before archiving" bullet after replying to a must-fix without pushing
- **THEN** it finds that the review judges the reply when it's posted, and that it re-runs that run
  (`gh run rerun <id>`) only if it fails

#### Scenario: A must-fix is fixed by a push
- **WHEN** an agent reads the context's "Before archiving" bullet after pushing a fix for a must-fix
- **THEN** it finds that the fix gets no "fixed" reply, and that a reply needing a discussion would have gone before
  the push

#### Scenario: The pull request is marked ready
- **WHEN** an agent reads the context's "Before archiving" bullet before running `gh pr ready <n>`
- **THEN** it finds that it waits until the review of the last push has completed, with the required
  `claude review completed` check passed, or the run it names re-run if it failed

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
