# quality-check Specification

## Purpose

One command, `uv run scripts/check.py`, runs every gate CI runs, in CI's order, on a contributor's machine and in CI,
so the two can't diverge. The guard runs it before each commit and quotes its failure line.

## Requirements

### Requirement: The check runs CI's gates in CI's order
`uv run scripts/check.py` SHALL run, in this order: its own tests, the complexity gate, the size gate, the OpenSpec
gate (spec: openspec-gate), install dependencies from the lockfile, ESLint, Prettier's format check, install
Playwright's Chromium, `astro check`, `tsc --noEmit`, the unit tests, the dependency audit (on CI's audit leg only),
the build, the fixture build, the rebuild test, the brand-asset verification, the internal link check of both builds,
and the end-to-end tests of both builds.

#### Scenario: Every gate passes
- **WHEN** a contributor runs `uv run scripts/check.py` on a working tree where every gate passes
- **THEN** each gate runs once, in the order above, each is reported as passed with its time, and the command exits 0

### Requirement: The check needs uv, Node, npm and git, and one Python package of its own
`scripts/check.py` SHALL need only uv, Node, npm and git. Its one Python package, lizard, SHALL be the script's own
inline dependency, which uv installs for it; the check SHALL need no project Python environment. It SHALL run on the
supported Python, 3.15 or later, which uv provides when the machine has none (owner, 2026-12-16;
[tool-versions.md, "Supported Python"](https://github.com/troupe-run/infrastructure/blob/main/docs/tool-versions.md#supported-python)).

#### Scenario: No project Python environment
- **WHEN** `scripts/check.py` is run on a machine with uv, Node and npm and no project Python environment
- **THEN** uv installs lizard for the script alone, and the check runs without any other Python package

#### Scenario: An older Python comes first
- **WHEN** `uv run scripts/check.py` runs where the first Python on the PATH is 3.12
- **THEN** the check runs on Python 3.15 or later

### Requirement: The check stops at the first failure and names it
When a gate fails, the check SHALL run no later gate, SHALL print `check: <gate> failed` followed by the gate's exit
code and time, and SHALL exit with that gate's non-zero exit code.

#### Scenario: A gate fails
- **WHEN** the unit tests fail
- **THEN** the build and every later gate don't run, the output's last line starts with `check: unit tests failed`,
  and the exit code is the unit tests' exit code

#### Scenario: A gate's tool is missing
- **WHEN** `npm` or `npx` isn't on the PATH
- **THEN** the check exits non-zero with a line that starts with `check:`, names the missing tool and says how to
  install it, and runs no gate

### Requirement: The check refuses arguments it doesn't take
The check SHALL take `--base <commit>`, what the complexity, size and audit gates judge the work against;
`--scope <name>`, repeatable, a scope `scripts/check-paths.toml` declares; and `--delivery`, which runs a delivery's
checks instead. Any other argument or scope SHALL be a usage error before any gate runs. `--delivery` with `--base` or
`--scope` SHALL be refused before any gate runs, naming both.

#### Scenario: An unexpected argument
- **WHEN** a contributor runs `uv run scripts/check.py --scope docs`
- **THEN** it exits non-zero with a usage error naming `docs` and `planning`, and runs no gate

#### Scenario: A base is named
- **WHEN** CI runs `uv run scripts/check.py --base <sha>`
- **THEN** the complexity gate judges the functions, and the size gate the files, changed since that commit

#### Scenario: A delivery with a base
- **WHEN** someone runs `uv run scripts/check.py --delivery --base <sha>`
- **THEN** it exits non-zero naming `--delivery` and `--base`, and runs no gate

#### Scenario: A delivery with a scope
- **WHEN** someone runs `uv run scripts/check.py --delivery --scope planning`
- **THEN** it exits non-zero naming `--delivery` and `--scope`, and runs no gate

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

### Requirement: The check turns the git hooks on once the guard is present
When `scripts/guard.py` exists and the working tree is a git checkout, the check SHALL turn the repository's git hooks
on through the guard and print the guard's notice when it changed anything. When `scripts/guard.py` is absent, or the
tree isn't a git checkout, it SHALL leave git's configuration alone and still run every gate.

#### Scenario: Before the guard is delivered
- **WHEN** the check runs in a clone with no `scripts/guard.py`
- **THEN** `core.hooksPath` is unchanged and every gate runs

#### Scenario: After the guard is delivered, in a fresh clone
- **WHEN** the check runs in a clone that has `scripts/guard.py` and no `core.hooksPath`
- **THEN** the guard's activation runs, its notice is printed with a `check:` prefix, and every gate runs

#### Scenario: Not a git checkout
- **WHEN** the check runs in an unpacked source archive that has `scripts/guard.py`
- **THEN** no git configuration is written and every gate runs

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

### Requirement: The end-to-end tests run wherever the check runs
The end-to-end tests SHALL start their own preview server in the foreground and stop it when they finish, including
inside a coding agent's session. Each run SHALL use a port that's free when it starts, unless `E2E_PORT` names one, so
runs in two worktrees at once don't collide. An `E2E_PORT` that isn't a whole number from 1024 to 65535 SHALL be
refused, naming the variable, its value and what's valid.

#### Scenario: Inside a coding agent's session
- **WHEN** the check runs in a Claude Code session (`CLAUDECODE=1`)
- **THEN** the end-to-end tests pass, and no preview server is left running afterwards

#### Scenario: Two worktrees at once
- **WHEN** another worktree's preview server is listening on the port an earlier run used
- **THEN** this run's end-to-end tests use a different port and pass

#### Scenario: A chosen port
- **WHEN** `E2E_PORT=4329` is set
- **THEN** the preview server listens on 4329 and the tests use it

#### Scenario: A malformed port
- **WHEN** `E2E_PORT` is `abc`, empty, `80` or `70000`
- **THEN** the end-to-end tests refuse to start, with an error naming `E2E_PORT`, the value and the valid range

### Requirement: The check builds the site against a fixture troupe with releases
The check SHALL build the site a second time against a troupe repository generated for the run, with release tags,
removed and added pages, and commits after the last tag, so that `/docs/next/`, archived versions, the version menu and
the per-version sidebars are tested before troupe has a release. The repository SHALL be made in a fresh temporary
folder, SHALL have no remote, and SHALL be deleted after the build. Its output SHALL never be published.

#### Scenario: Before troupe's first release
- **WHEN** the check runs while troupe-run/troupe has no tags
- **THEN** the fixture build has `/docs/`, `/docs/next/` and an archived version, and the version tests run against it

#### Scenario: Nothing is left behind
- **WHEN** the fixture build finishes, passing or failing
- **THEN** its temporary repository is gone, and no tag was created in any repository but that one

#### Scenario: No git process outlives its command in the fixture troupe
- **WHEN** a git command runs in the fixture troupe, while it's made, during the build or afterwards, including when
  the environment's git config would give background maintenance work to do
- **THEN** it starts no background maintenance, so nothing is still writing in the folder when it's deleted, and the
  folder is gone once the deletion returns, on Linux and macOS alike

#### Scenario: A broken version feature
- **WHEN** a change makes the version menu link an archived page to the wrong version
- **THEN** the end-to-end tests of the fixture build fail, naming the page and the link

#### Scenario: Releases are the bundle's tags
- **WHEN** the fixture troupe is made
- **THEN** its releases are tagged `troupe-run-v*`, and it also has core `troupe-v*` tags whose versions and commits
  disagree with the bundle's, so that a build that read core's tag as the release would publish different versions
  and fail the version tests

### Requirement: The fixture build reads fixture milestones
The fixture build SHALL read the release milestones from a fixture file kept in this repository, never from
troupe-run/infrastructure, so that the roadmap on `/status/` is tested against releases that don't change. The file
SHALL be put where the build reads it for the run only, and removed afterwards.

#### Scenario: The roadmap with releases
- **WHEN** the fixture build runs, with its troupe tagged `troupe-run-v0.1.0`, `troupe-run-v0.1.1` and
  `troupe-run-v0.2.0`, and with core tagged `troupe-v0.1.0` and `troupe-v0.3.0`
- **THEN** its `/status/` lists 0.1.0 and 0.2.0 under "Releases", with their bundle tags' dates, and 0.3.0, 0.10.0
  and 1.0.0 under "Milestones", in that order and with no date, whatever troupe-run/infrastructure declares

#### Scenario: Nothing is left behind
- **WHEN** the fixture build finishes, passing or failing
- **THEN** the folder that held the fixture milestones is gone

### Requirement: The fixture troupe has protocol releases
The fixture troupe SHALL also hold `protocol/schemas/`, with `protocol-v*` tags of more than one major version and a
schema changed on `main` after the last tag, so that every `/protocol/` copy, the id rewrite and the reference check
are tested before troupe has a protocol release. Its tags SHALL be made only in the fixture's temporary repository.

#### Scenario: Before troupe's first protocol release
- **WHEN** the check runs while troupe-run/troupe has no `protocol-v*` tag
- **THEN** the fixture build has `/protocol/`, `/protocol/next/`, a copy for each major version and one for each tag,
  and the protocol tests run against it

#### Scenario: A broken id rewrite
- **WHEN** a change makes a major-version copy keep troupe's unversioned `$id`s
- **THEN** the tests of the fixture build fail, naming the file and the id

### Requirement: The check rebuilds the fixture site on an earlier build's cache
The check SHALL build the fixture site, then build it again on that build's cache with only the milestones changed,
and again with only troupe's release and protocol tags changed. After each rebuild it SHALL check that `/status/` and
`/protocol/` show the changed data. It SHALL fail if a rebuild didn't start from the earlier build's cache, since the
test would then prove nothing.

#### Scenario: A stale list
- **WHEN** a change lets a rebuild publish the list an earlier build rendered
- **THEN** the rebuild test fails, naming the page and the data it expected

#### Scenario: A rebuild that started from nothing
- **WHEN** a rebuild clears or ignores the earlier build's cache
- **THEN** the rebuild test fails, saying the rebuild didn't use the earlier build's cache

#### Scenario: Nothing is left behind
- **WHEN** the rebuild test finishes, passing or failing
- **THEN** its fixture repositories, milestones folders and output are gone, and `dist/` and `dist-fixture/` are as the
  builds before it left them

### Requirement: End-to-end tests that control time don't depend on wall-clock speed
An end-to-end test that fakes the page's clock SHALL freeze it before the page loads, so fake time moves only when the
test advances it. Before advancing time, the test SHALL wait for whatever arms the timers it relies on, such as the
carousel being told it's on screen. A state the test samples SHALL stay as sampled however long the machine takes to
make the assertion.

#### Scenario: A slow machine between advancing time and asserting
- **WHEN** a real one-second delay is added between the carousel test advancing time to 250ms into a slide and
  checking that two cards are on stage
- **THEN** the test still passes, every time

#### Scenario: A short-lived state sampled late
- **WHEN** a real one-second delay is added between the idle-bow test advancing time to 5.1s and checking that one
  character is bowing
- **THEN** the test still passes, every time

#### Scenario: The frozen clock stands still
- **WHEN** a test freezes the clock, loads the landing page and waits one second of real time
- **THEN** `performance.now()` and `Date.now()` in the page read the same as before the wait

#### Scenario: A test that installs the clock some other way
- **WHEN** a file under `tests/e2e/` calls `clock.install` without going through the shared helper that freezes it
- **THEN** the unit tests fail and name that file

### Requirement: The live build's tests hold whatever releases troupe has
The end-to-end tests of the live build SHALL pass for any set of release tags troupe-run/troupe has, none or several.
They SHALL take troupe's releases from what the build recorded, and check the site against them. Behaviour that
differs with the number of releases SHALL be tested on the fixture build, against fixed tags.

#### Scenario: Before troupe's first protocol release
- **WHEN** troupe has no `protocol-v*` tag and the site is built from it
- **THEN** the live `/protocol/` tests check that the page says there is no protocol release yet and has no release
  list, and they pass

#### Scenario: After troupe's first protocol release
- **WHEN** troupe has the tag `protocol-v0.1.0` and the site is built from it
- **THEN** the live `/protocol/` tests check that the page lists 0.1.0 as the latest release and that
  `/protocol/0.1.0/` is served, and they pass with no change to the tests

#### Scenario: A release the page leaves out
- **WHEN** the build records the protocol release 0.1.0 but `/protocol/` doesn't list it
- **THEN** the live `/protocol/` tests fail, naming the release list they expected

#### Scenario: A copy for a tag troupe doesn't have
- **WHEN** the latest protocol release the build records is 0.1.0
- **THEN** the live tests check that `/protocol/0.1.1/` and `/protocol/1/` serve nothing

### Requirement: The check lints and formats the code
The check SHALL fail when ESLint reports an error, when a file in Prettier's scope isn't formatted as Prettier would
format it, or when `tsc --noEmit` reports a type error. Each tool's rules SHALL be declared in one config file in this
repository, and a rule turned off, or a file left out, SHALL carry its reason there.

#### Scenario: A lint error
- **WHEN** a change adds an unused variable to a file under `src/`
- **THEN** the check fails at the `eslint` gate, naming the file, the line and the rule

#### Scenario: An unformatted file
- **WHEN** a change adds a `.ts` file with double-quoted strings
- **THEN** the check fails at the `prettier` gate, naming the file

#### Scenario: A type error outside Astro's files
- **WHEN** a change makes a `.ts` file assign a string to a number
- **THEN** the check fails at the `tsc` gate, naming the file and the error

#### Scenario: Prose isn't reformatted
- **WHEN** Prettier's check runs
- **THEN** it reads no Markdown or MDX file, and no generated or delivered file

### Requirement: The check runs the complexity gate everywhere
The check SHALL run the complexity gate (troupe-run/infrastructure spec: quality-gates) on every run, local and in CI,
over the site's TypeScript and JavaScript, with the thresholds in `quality-gates.toml`. Without `--base`, it SHALL judge
the work against where it left `origin/main`.

#### Scenario: A local commit adds a complex function
- **WHEN** the guard runs the check before a commit that adds a TypeScript function whose complexity is above the limit
- **THEN** the check fails at the complexity gate, naming the function, and the commit is refused

### Requirement: The check runs the size gate everywhere
The check SHALL run the size gate (troupe-run/infrastructure spec: quality-gates) on every run, local and in CI, against
the same base as the complexity gate. `quality-gates.toml` SHALL declare `[size]`: warn above 32,768 bytes and block
above 49,152 (owner, 2026-11-19). Fixtures, archived changes and `package-lock.json` SHALL NOT be measured.

#### Scenario: A new file over the limit
- **WHEN** the guard runs the check before a commit that adds a text file of 60,000 bytes outside the excluded paths
- **THEN** the check fails at the size gate, naming the file and its size, and the commit is refused

#### Scenario: A file over the warning
- **WHEN** the work changes a text file of 40,000 bytes
- **THEN** the size gate notes it, naming the file, and passes

#### Scenario: Excluded paths
- **WHEN** the work changes a file under `tests/fixtures/`, under `openspec/changes/archive/`, or `package-lock.json`
- **THEN** the size gate doesn't measure it, whatever its size

### Requirement: Each file over the limit today has a ceiling and an issue to split it
`[size.allow]` SHALL give each file over 49,152 bytes when the gate was declared a ceiling of its size then, rounded up
to the KiB, plus 16 KiB, and SHALL name the issue that splits it. An entry whose file is gone or now within the limit
SHALL fail the gate until it's removed.

#### Scenario: The old site plan
- **WHEN** the work changes `docs/superpowers/plans/2026-10-07-troupe-run-site.md` and it stays at or below 146,432
  bytes
- **THEN** the size gate passes it, noting it's above the warning

#### Scenario: The file is split
- **WHEN** troupe-run/website#148 brings that file to 49,152 bytes or less and its `[size.allow]` entry stays
- **THEN** the size gate fails, saying the entry is no longer needed

### Requirement: No gate measures a delivered file
The quality gates SHALL leave out every file `.github/guard-delivery.json` names, since they're measured at their source
in troupe-run/infrastructure. `quality-gates.toml` SHALL hold no hand-written pattern for a delivered file.

#### Scenario: A delivery changes a large delivered file
- **WHEN** the work changes `scripts/guard.py` or `.github/workflows/claude-review.yml`, each over 49,152 bytes
- **THEN** neither the size gate nor the complexity gate measures it, and neither has an entry in `quality-gates.toml`

### Requirement: CI's test job audits the lock file, and nothing measures coverage
CI's `test` job SHALL run the dependency-audit gate over `package-lock.json`, by setting `QUALITY_GATES_LEG=true`. No
local run SHALL audit: the check SHALL fail, naming the variable, when it's set outside GitHub Actions or to anything
but `true`. website SHALL measure no coverage, and its `quality-gates.toml` SHALL declare no `[coverage]`: only the
repositories troupe-run/infrastructure names do (owner, 2026-11-18, troupe-run/infrastructure#332).

#### Scenario: The audit leg
- **WHEN** a ready pull request that changes `package-lock.json` runs CI
- **THEN** the `test` job audits it, and no step measures coverage

#### Scenario: The audit asked for locally
- **WHEN** someone runs `QUALITY_GATES_LEG=true uv run scripts/check.py` on their machine
- **THEN** the check stops before any gate, saying the audit runs in CI only and to unset the variable

#### Scenario: No coverage table
- **WHEN** the check reads `quality-gates.toml`
- **THEN** it finds no `[coverage]` table, and the delivered gate reads the file without one

### Requirement: Advisories no gate blocks on are reported weekly
website SHALL audit `package-lock.json` on `main` every week and keep one "Dependency advisories" issue up to date,
opened, updated and closed as troupe-run/infrastructure's quality-gates spec says, and SHALL put a newly opened one on
the troupe roadmap board.

#### Scenario: Advisories in the lock
- **WHEN** the weekly audit finds advisories in `package-lock.json` and no report issue is open
- **THEN** it opens one listing each of them, any severity, and the board job adds it to the board

### Requirement: website's checks for a delivery have one entry point
`uv run scripts/check.py --delivery`, run from the repository's root, SHALL run the checks troupe-run/infrastructure
runs on website's `main` with a delivery written over it: every test under `scripts/tests/`, with no list of them.
It SHALL measure nothing against a base, install nothing, change nothing in the checkout and read no `GITHUB_*`
variable. It SHALL exit 0 only when every test passes, and otherwise print `check: <gate> failed`.

#### Scenario: A delivery that breaks a script test
- **WHEN** a delivered `scripts/guard.py` that breaks a test under `scripts/tests/` is written over `main`, and
  `uv run scripts/check.py --delivery` runs
- **THEN** it exits non-zero and its last line starts with `check: check.py tests failed`

#### Scenario: A delivery that passes
- **WHEN** the delivered files written over `main` pass every test under `scripts/tests/`
- **THEN** it exits 0, having run no complexity, size, audit, npm or build gate

#### Scenario: A new script test
- **WHEN** a contributor adds `scripts/tests/test_new.py`
- **THEN** `uv run scripts/check.py --delivery` runs it

### Requirement: website's own workflows run scripts on the supported Python
Every step of website's own workflows that runs one of its scripts SHALL run it through
`uv run --no-config --no-project --python 3.15`, after setting up uv in that job, never on the runner's `python3`.
`scripts/check.py` is run with `uv run` alone: it carries its own Python requirement. The check SHALL fail, naming
the workflow and line, when one doesn't. Delivered workflows SHALL NOT be checked here.

#### Scenario: A bare python3 call
- **WHEN** a step in `.github/workflows/ci.yml` runs `python3 scripts/queue_passed.py`
- **THEN** the check's own tests fail, naming `ci.yml` and the line

#### Scenario: A delivered workflow
- **WHEN** a workflow listed in `.github/guard-delivery.json` changes how it calls a script
- **THEN** website's check doesn't judge it

#### Scenario: A script pinned to the old Python
- **WHEN** a step in `.github/workflows/dependency-report.yml` runs `uv run --no-config --no-project --python 3.14
  scripts/quality_gates.py report`
- **THEN** the check's own tests fail, naming `dependency-report.yml` and the line

### Requirement: A scope runs its own gates
`scripts/check.py --scope planning` SHALL run the complexity, size and OpenSpec gates and nothing else.
`scripts/check.py` SHALL refuse a scope it doesn't know before any gate runs, naming the scope and the ones it knows,
and the scopes it knows SHALL be the scopes `scripts/check-paths.toml` declares.

#### Scenario: A planning-only commit
- **WHEN** the guard runs `scripts/check.py --scope planning` for a commit of OpenSpec files
- **THEN** the complexity, size and OpenSpec gates run, and no test, build or lint does

#### Scenario: An archive commit grows a main spec past its ceiling
- **WHEN** a commit stages only files under `openspec/`, among them a main spec grown above the size limit
- **THEN** the guard runs `scripts/check.py --scope planning`, its size gate fails naming the spec, and the commit is
  refused

#### Scenario: A planning-only commit OpenSpec's strict validation refuses
- **WHEN** a commit stages only files under `openspec/`, among them a requirement the pinned OpenSpec rejects
- **THEN** the guard runs `scripts/check.py --scope planning`, its OpenSpec gate fails naming the requirement, and the
  commit is refused

#### Scenario: An unknown scope
- **WHEN** `scripts/check.py --scope docs` runs
- **THEN** it exits with a usage error naming `docs` and `planning`, before any gate runs

#### Scenario: A scope declared but unknown to the check
- **WHEN** `scripts/check-paths.toml` declares a scope `scripts/check.py` doesn't know, or the reverse
- **THEN** the check's tests fail, naming the scope

### Requirement: No file the size gate measures is skipped
The `skip` group SHALL NOT hold a tracked text file the size gate measures: one its `[size] exclude` doesn't match and
that isn't delivered. The check's own tests SHALL fail when one is skipped.

#### Scenario: A measured path is skipped
- **WHEN** `scripts/check-paths.toml` skips `openspec/**` and the size gate excludes only `openspec/changes/archive/**`
- **THEN** the check's tests fail, naming a tracked main spec and the skip entry that covers it

#### Scenario: The skipped settings are measured by nothing
- **WHEN** `scripts/check-paths.toml` skips `.claude/**`, where `.claude/settings.json` is delivered and the skills are
  symlinks
- **THEN** the check's tests pass

### Requirement: No git command a unit test runs leaves a process behind
Every git command a unit test runs, directly or through the code it tests, SHALL start no background maintenance,
whether the repository was made by `git init`, cloned, or fetched into, so that nothing is still writing in a
repository's folder when the test deletes it. Git config the environment already sets SHALL still apply. The sync's
cache outside the tests, `.cache/` in the working tree, SHALL keep git's own maintenance.

#### Scenario: A test fetches into a cache it then deletes
- **WHEN** a unit test opens the docs source or the roadmap source a second time on a cache it made, so the cache is
  fetched into, and then deletes the cache
- **THEN** the fetch starts no `git maintenance`, as git's trace shows, and the folder is gone once the deletion
  returns, on Linux and macOS alike

#### Scenario: The environment already sets git config
- **WHEN** the unit tests run with `GIT_CONFIG_COUNT` and its keys already set in the environment
- **THEN** those settings still apply, and automatic maintenance is off as well

### Requirement: The live build's tests hold whatever pages troupe's main has
The end-to-end tests of the live build SHALL pass whichever of a release's pages troupe-run/troupe's `main` still has.
No live test SHALL assume that a named page is, or isn't, on troupe's `main`. A test that checks a page's edit link
SHALL take whether the page is on `main` from what the build recorded, and expect the link the versioned-docs rule
gives: "Improve this page" on `main` for a current page still there, and "View source" at the release's tag for one
that isn't.

#### Scenario: A current page troupe's main has removed
- **WHEN** troupe's latest release has `docs/the-company/gates-and-decisions.md`, troupe's `main` doesn't, and the site
  is built from it
- **THEN** the live tests expect that page to link "View source" to
  `https://github.com/troupe-run/troupe/blob/<the release's tag>/docs/the-company/gates-and-decisions.md` and to have no
  "Improve this page" link, and they pass

#### Scenario: A current page still on troupe's main
- **WHEN** troupe's latest release and troupe's `main` both have `docs/the-company/flows.md`
- **THEN** the live tests expect its "Improve this page" link to be
  `https://github.com/troupe-run/troupe/edit/main/docs/the-company/flows.md` and expect no "View source" link

#### Scenario: The build records a wrong edit link
- **WHEN** the sync writes a current page's `editUrl` as anything other than that page's edit URL on `main` or `false`
- **THEN** the live tests fail, naming the page

#### Scenario: troupe's main renames the page a smoke test used to name
- **WHEN** troupe's `main` renames `docs/programme/what-is-troupe.md`
- **THEN** the live smoke test of the "Improve this page" label still passes, on a page the version built from `main`
  has

### Requirement: website's tests build delivered wording from the delivered scripts
A test in website SHALL NOT expect a sentence of a script delivered from troupe-run/infrastructure as written. It
SHALL build any it needs from the delivered script (an exported constant, an exported function called with the test's
values, or the delivered function website wraps called with the same inputs), and assert what website owns: how it
calls the script and which case was hit. A stand-in for a delivered script SHALL speak in website's own words.

#### Scenario: infrastructure rewords a delivered sentence
- **WHEN** a delivery that only rewords a sentence of a delivered script, such as one of `ci_paths.py`'s reasons, is
  written over website's `main`, and `uv run scripts/check.py --delivery` runs
- **THEN** it exits 0

#### Scenario: The delivered-wording rule judges website's tests
- **WHEN** the delivered `delivered-wording` rule judges every test file website tracks
- **THEN** it names none

#### Scenario: A test asserts a machine contract
- **WHEN** a test expects a delivered script's output key such as `check-args=`, a `::warning::` line, an exit code
  or a rule id
- **THEN** it may assert it as written, since changing one is a breaking change made in both repositories
