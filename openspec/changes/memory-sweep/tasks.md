# Tasks

## 1. CLAUDE.md

- [x] 1.1 Step 2: commit the proposal before editing code, and why.
- [x] 1.2 Step 6: `claude review completed` on the head before queueing; the `troupe-run-merge` App and sign-off;
      reopening an archived change; the queue's state by GraphQL; `gh event listen` rather than polling.
- [x] 1.3 Step 7: the record goes on the closed issue; other notes only where it's still open.
- [x] 1.4 New section "When things get tangled", after the commit paragraph.

## 2. README.md and openspec/config.yaml

- [x] 2.1 README "Running it locally": both suites sync the real troupe; testing against a tagless clone.
- [x] 2.2 `openspec/config.yaml` Working: brand art starts with option sheets.

## 3. Specs and checks

- [x] 3.1 The spec delta for `contributing` matches the text; `openspec validate memory-sweep` passes.
- [x] 3.2 Every command and path the text names exists on `origin/main` (re-checked, design Context).
- [x] 3.3 `uv run scripts/check.py` passes.

## 4. Pull request

- [ ] 4.1 Draft pull request that closes #193.
- [ ] 4.2 Act on Claude's review of the last push: fix or answer each finding, resolve only nits, raise decisions and
      disputed must-fixes with the owner; mark ready once the review of the last push leaves none open.
- [ ] 4.3 Archive the change on the branch; ask the owner to merge.
