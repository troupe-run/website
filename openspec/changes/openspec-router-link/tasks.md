# Tasks

## 1. The link and the line

- [ ] 1.1 From the repository's root, `ln -s ../../.agents/skills/openspec .claude/skills/openspec`. Verify
  `readlink .claude/skills/openspec` prints `../../.agents/skills/openspec`, `.claude/skills/openspec/SKILL.md`
  resolves, and once committed `git ls-tree HEAD .claude/skills/openspec` shows mode `120000`.
- [ ] 1.2 Add `skillsScope: project` to `openspec/config.yaml`, as `openspec init --scope project --tools claude`
  writes it at 2.4.1. Verify `git diff --stat` shows one added line in that file and nothing else changed besides the
  link.

## 2. Verify

- [ ] 2.1 `npx --yes @fission-ai/openspec@2.4.1 update --dry-run --json` reports `"asks": false` and no change. If it
  wants anything else changed, stop and tell the coordinator rather than widening the change.
- [ ] 2.2 `npx --yes @fission-ai/openspec@2.4.1 validate --all --strict` passes.
- [ ] 2.3 The guard's `skill-links` rule finds the link without its pending exception: `skill_links` from
  `scripts/guard.py`, run on the committed head with `pending=frozenset()`, returns no refusal and no "pending" note.
- [ ] 2.4 `uv run scripts/check.py` passes, with the slot from the coordinator.

## Workflow follow-up

- Draft PR closing #230, act on Claude's review, archive on the branch, then ready-to-queue to the coordinator.
- After the merge, check #230 is closed and its card says Done, and tell the coordinator this one has landed, for
  infrastructure#579.
