## ADDED Requirements

### Requirement: An OpenSpec-only push runs the planning scope
On a push to a ready pull request whose only change since the previous head is under `openspec/`, with the merge base
unchanged and CI's `test` job run and passed on the previous head, as `scripts/ci_paths.py` decides, `test` SHALL run
`uv run scripts/check.py --base <commit> --scope planning`. Every other case SHALL run every gate. A read that fails
while deciding SHALL answer every gate, with a warning, and SHALL NOT fail the run.

#### Scenario: An OpenSpec-only push after a passing head
- **WHEN** a ready pull request is pushed, every path changed since the previous head is under `openspec/`, the merge
  base with `main` is the same, and CI's `test` job ran and passed on the previous head
- **THEN** the `test` job runs `scripts/check.py --scope planning`, and the run names that choice and why

#### Scenario: An OpenSpec-only push after a head CI didn't pass
- **WHEN** a ready pull request is pushed, only `openspec/` changed since the previous head, and CI's `test` job on the
  previous head failed, was skipped as on a draft, or never ran
- **THEN** the `test` job runs every gate

#### Scenario: A push that changes more than OpenSpec
- **WHEN** a ready pull request is pushed and a path outside `openspec/` changed since the previous head, including a
  push of `.claude/` files alone
- **THEN** the `test` job runs every gate

#### Scenario: A rebased OpenSpec-only push
- **WHEN** a ready pull request is pushed, only `openspec/` changed since the previous head, but the merge base with
  `main` moved
- **THEN** the `test` job runs every gate

#### Scenario: A pull request that only changes OpenSpec
- **WHEN** a pull request that changes only files under `openspec/` is marked ready, opened or reopened
- **THEN** the `test` job runs every gate

#### Scenario: The scope can't be decided
- **WHEN** a ready pull request is pushed and the previous head, its CI runs or the diff can't be read
- **THEN** the run warns, naming why, the `test` job runs every gate, and the decision itself doesn't fail the run

#### Scenario: OpenSpec leaves the planning scope
- **WHEN** `scripts/check-paths.toml` no longer puts `openspec/` paths in the `planning` scope
- **THEN** the check's tests fail, since CI runs that scope for an OpenSpec-only push

## MODIFIED Requirements

### Requirement: CI runs the same check
CI's `test` job SHALL run `uv run scripts/check.py --base <commit>` with `QUALITY_GATES_LEG=true`, every gate, for
every ready pull request, merge-queue commit and push to `main` the merge queue didn't pass, except an OpenSpec-only
push (requirement: An OpenSpec-only push runs the planning scope). It SHALL keep the name `test` and run no gate as a
separate step. Where it's skipped (a draft, or a commit the merge queue passed), CI's run SHALL still conclude success.

#### Scenario: A pull request's CI
- **WHEN** a pull request that's ready for review is opened or updated
- **THEN** the `test` job's gate output comes from `scripts/check.py`, and the job fails exactly when the check fails

#### Scenario: A draft pull request
- **WHEN** a draft pull request is opened or updated
- **THEN** CI's `test` job is skipped, the run says the check runs once the pull request is marked ready, and the run
  concludes success

#### Scenario: A draft is marked ready
- **WHEN** a draft pull request is marked ready for review
- **THEN** CI runs, and its `test` job runs every gate of `scripts/check.py` on the pull request

#### Scenario: A merge-queue commit's CI
- **WHEN** the merge queue creates a commit for a pull request on top of `main` and whatever is queued ahead of it
- **THEN** the `test` job runs `scripts/check.py` on that commit, every gate runs, and the job reports `test` on that
  commit, so the queue lands it only when the check passes

#### Scenario: The merge queue lands a commit it passed
- **WHEN** a commit is pushed to `main` and CI's merge-queue run on that same commit succeeded
- **THEN** CI's `test` job is skipped, the run says the merge queue passed that commit, and the run concludes success

#### Scenario: A commit reaches main without the merge queue
- **WHEN** a commit is pushed to `main` and CI has no merge-queue run on it, as with the App's guard deliveries
- **THEN** the `test` job runs `scripts/check.py` on that commit and every gate runs

#### Scenario: The merge queue's run on the commit failed
- **WHEN** a commit is pushed to `main` and every CI merge-queue run on it concluded something other than success
- **THEN** the `test` job runs `scripts/check.py` on that commit and every gate runs

#### Scenario: The merge queue's run can't be read
- **WHEN** a commit is pushed to `main` and GitHub can't be asked about CI's merge-queue runs on it, answers in a shape
  that can't be read, or reports a run status that isn't known
- **THEN** the run warns, naming why, the `test` job runs every gate, and the lookup itself doesn't fail the run

#### Scenario: The merge queue's run is still closing
- **WHEN** a commit is pushed to `main` while CI's merge-queue run on it hasn't yet completed
- **THEN** CI waits for that run for up to two minutes, skips `test` if it succeeds in that time, and otherwise runs
  every gate with a warning

#### Scenario: A trigger is dropped
- **WHEN** a change removes the `pull_request` trigger or its `ready_for_review` type, the `push` to `main` or the
  `merge_group` trigger from CI, or renames the `test` job
- **THEN** CI's unit tests fail and name what's missing

### Requirement: A commit runs only what its paths need
`scripts/check-paths.toml` SHALL declare `version = 1`, a `skip` group of paths no gate reads, and a `planning`
scope of `openspec/**`, `docs/superpowers/**` and `CLAUDE.md`. Staging only skipped paths needs no check; only skipped
and `planning` paths, the `planning` scope; anything else, the full check. The check's tests SHALL fail when a gate's
source, a file git would commit (not one it ignores), names a skipped or `planning` path.

#### Scenario: An OpenSpec-only commit
- **WHEN** a commit stages only files under `openspec/`
- **THEN** the declaration says the `planning` scope is needed

#### Scenario: A commit of the coding agent's settings alone
- **WHEN** a commit stages only files under `.claude/`
- **THEN** the declaration says no check is needed

#### Scenario: A commit that touches the site
- **WHEN** a commit stages a file under `openspec/` and a file under `src/`
- **THEN** the declaration says the full check is needed

#### Scenario: CI ignores the declaration
- **WHEN** a pull request changes only skipped or `planning` paths, and the push isn't an OpenSpec-only push after a
  passing head
- **THEN** CI's `test` job still runs the full check

#### Scenario: A tracked gate source names a skipped path
- **WHEN** a tracked file under `src/`, or a new file there that git doesn't ignore, names `CLAUDE.md`
- **THEN** the check's tests fail and name that file and `CLAUDE.md`

#### Scenario: A fetched docs page names a skipped path
- **WHEN** the site has been built, so `src/content/docs/docs/` holds troupe's docs, and one of those pages names
  `CLAUDE.md`
- **THEN** the check's tests pass, without the folder being deleted first

#### Scenario: Git can't list the gate sources
- **WHEN** the check's tests run outside a git checkout, or without git
- **THEN** the test that reads the gate sources fails and says git couldn't list them, rather than reading every file
  or none
