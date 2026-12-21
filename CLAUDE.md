# troupe.run

This repository is the troupe.run website: the landing page, the docs at /docs and the blog. troupe itself lives in
troupe-run/troupe, and so does the text of /docs (`docs/` there), which every build fetches and renders one version per
release. Change a docs page in troupe, never in `src/content/docs/docs/`, which is generated. The same goes for the
schemas at /protocol/: they come from troupe's `protocol/schemas/`, one copy per protocol release, and
`public/protocol/` is generated. See [openspec/config.yaml](openspec/config.yaml) for the constraints every change
respects, [README.md](README.md) for setting up and running the site, and the org's
[contributing guide](https://github.com/troupe-run/.github/blob/main/CONTRIBUTING.md), which applies here as in every
troupe-run repository.

## How work happens here

Every change, however small, follows one path.

1. **An issue** says what and why.
2. **An OpenSpec change** says how: `/openspec-propose <name>`, on a branch named exactly `<name>`. Its proposal
   cites the issue. Design decisions are surfaced in the proposal or design before code depends on them. Commit the
   proposal (`docs(openspec): propose <name>`) before editing any code: the guard refuses a commit that leaves
   tracked edits out, and runs only the complexity and size gates for a commit of planning files alone
   (`scripts/check-paths.toml`).
3. **`/openspec-apply-change`** builds it. A task is ticked only when its verification has run and passed.
4. **A draft pull request** closes the issue (`Closes #n`): `gh pr create --draft`. Claude reviews it; CI's `test`
   waits until it's marked ready.
5. **Claude's review is acted on**, after the review of the last push: fix or answer each finding, resolve only nits,
   and raise decisions and disputed must-fixes with the owner. A must-fix fixed by a push gets no "fixed" reply;
   reply only when it needs a discussion, and then before pushing. The review resolves its own must-fixes once they're
   addressed, judging a reply to one when it's posted (if that run fails, re-run it: `gh run rerun <id>`), and its
   nits once a push has fixed them, so a nit fixed by a push needs no reply or resolve. Once the review of the last
   push has completed (the required `claude review completed` check passed; if it failed, re-run the run it names) and
   leaves no must-fix or decision open, **mark it ready** (`gh pr ready <n>`): CI's `test` runs and passes. A merge
   needs every conversation resolved
   ([development-workflow.md, "Claude's review"](https://github.com/troupe-run/infrastructure/blob/main/docs/development-workflow.md#claudes-review)).
6. **`/openspec-archive-change`** runs on the branch before merging, so the PR lands code, tests and specs together.
   To fold another issue into a change that's archived but not merged, `git revert` the archive commit, update and
   apply the change, and archive it again. Once `test` has passed and every conversation is resolved, **ask the owner
   to merge**. The owner merges by rebase, through the merge queue (`gh pr merge <n>`, or **Merge when ready**), which
   lands it once `test` and `guard (workflow rules)` pass on the queued commit. `claude review completed` must have
   passed on the pull request's head first: the review skips a merge group, which counts as passed. Merging,
   queueing and auto-merge are the owner's: the guard refuses them from an agent as `owner-only`. The
   `troupe-run-merge` App also queues a pull request by itself once it judges it safe
   ([development-workflow.md, "Auto-merge"](https://github.com/troupe-run/infrastructure/blob/main/docs/development-workflow.md#auto-merge)),
   and asks for a sign-off only where `main`'s rules require DCO, which website's don't. The owner's
   `gh pr merge <n> --rebase --admin` skips the queue; it's for emergencies, such as clearing a stuck queue.
   `gh pr view` can't show the queue: ask GraphQL for
   `pullRequest(number: <n>) { isInMergeQueue mergeQueueEntry { state } }`. To wait for a pull request's events, use
   `gh event listen --resource <pull request URL> --timeout 30m` rather than polling.
7. **After the merge**, comment on the issue with the pull request and the archived change. That record goes on the
   closed issue. Any other note goes only where someone is waiting: check that an issue or pull request is still open
   before commenting on it, even when a plan says to.

Commits are Conventional Commits (`feat(docs): ...`), with **no sign-off**: this repository takes no DCO and no
CLA. `uv run scripts/check.py` passes before each commit; it's the same check CI runs.

## When things get tangled

- **troupe's glossary is pinned.** `tests/unit/vocabulary.test.ts` reads it at the commit `troupe-glossary.json`
  names, so a term troupe adds doesn't fail website's commits; the daily `vocabulary-daily.yml` opens an issue
  instead. To take up troupe's newer terms, run `npm run vocabulary:pin` and add their brand guide §6 statuses in the
  same commit. A bad pin fails the check, never the build (#145).
- **Two changes that each fail the check without the other** land, with the owner's agreement, as one commit and one
  pull request: `git reset -q` (so the index is empty), cherry-pick the other change's proposal commit, apply its
  diff, commit once, close both issues and archive both changes.
- **A Dependabot update that needs an OpenSpec change:** apply its own diff (`gh pr diff <n> > <file>`, then
  `git apply <file>` and `npm ci`) rather than `npm install`, and check that only its packages moved in the lockfile.
- **A script that finds an existing issue** lists issues and filters in code. `gh issue list --author` and `--search`
  go through GitHub's search, which can miss an issue an Action opened minutes before
  (`scripts/linkcheck-external.mjs`).
- **A git repository a test makes and deletes turns automatic maintenance off** (`git config maintenance.auto false`
  right after `git init`, as `scripts/troupe-fixture.mjs` and `tests/unit/support/git-repo.ts` do). Otherwise each
  commit leaves a detached `git maintenance` deleting files in `.git`. If one goes while `rmSync` is removing the
  folder, `rmSync` on Linux stops early and reports success, so the folder is left behind. That was the
  "is deleted after the build, when it passes" flake (#208). On macOS the same race throws `ENOTEMPTY` instead.
  `git fetch` starts one too, so the unit tests also turn it off through the environment, for every git they run,
  the sync's fetches into a test's cache included (`tests/unit/support/no-auto-maintenance.setup.ts`, #209). A test
  that gives a child process its own `env` spreads `process.env` into it, and sets `GIT_CONFIG_COUNT` itself only
  when it means to drop that setting, as `troupe-fixture.test.ts`'s trace test does to show the fixture's own config
  holds.
- **Run `npx vitest` one at a time in a worktree.** Each run's Astro config runs the docs sync into `public/`, so
  parallel runs collide. If the sync then says `public/protocol` "holds files the docs sync didn't write", move that
  generated folder aside and run `npm run docs:sync`.

## Guardrails

Git hooks and Claude Code hooks enforce the path above. They're delivered from troupe-run/infrastructure, and
[development-workflow.md](https://github.com/troupe-run/infrastructure/blob/main/docs/development-workflow.md) lists
every rule. Their files (`scripts/guard.py`, `scripts/guard_pytest.py`, `.githooks/`, `.claude/settings.json`,
`.github/workflows/guard.yml`, `.github/guard-delivery.json`) are changed there, never here. When a guardrail refuses
an action:

- **Follow its fix.** Don't look for another route to the same action. The hooks aren't a security boundary, so
  getting round one is possible, and it's exactly the shortcut they exist to stop.
- **If the rule seems wrong for the situation, stop and ask the owner.** Only a person, in their own terminal, can
  grant an override, and every use is logged.

This repository's GitHub settings (rulesets, required checks, labels, Pages) and troupe.run's DNS are declared in
troupe-run/infrastructure too. Change them there, by an issue in that repository.
