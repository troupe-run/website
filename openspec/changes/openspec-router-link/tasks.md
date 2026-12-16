# Tasks

## 1. The link and the line

- [x] 1.1 From the repository's root, `ln -s ../../.agents/skills/openspec .claude/skills/openspec`. Verify
  `readlink .claude/skills/openspec` prints `../../.agents/skills/openspec`, `.claude/skills/openspec/SKILL.md`
  resolves, and once committed `git ls-tree HEAD .claude/skills/openspec` shows mode `120000`.
  Done: `readlink` prints `../../.agents/skills/openspec`, `SKILL.md` resolves to the router (`name: openspec`), and
  f094722's tree holds `120000 blob eaf41c6… .claude/skills/openspec`.
- [x] 1.2 Add `skillsScope: project` to `openspec/config.yaml`, as `openspec init --scope project --tools claude`
  writes it at 2.4.1. Verify `git diff --stat` shows one added line in that file and nothing else changed besides the
  link.
  Done: line 2, straight after `schema:`, where 2.4.1's `init` puts it in a scratch repository. `git diff --stat`:
  `openspec/config.yaml | 1 +`, plus the untracked link.

## 2. Verify

- [x] 2.1 `npx --yes @fission-ai/openspec@2.4.1 update --dry-run --json` reports `"asks": false` and no change. If it
  wants anything else changed, stop and tell the coordinator rather than widening the change.
  Done: before, `"asks": true` and `.claude/skills/openspec` to add; after, `"asks": false`, `changes`, `notes` and
  `failures` all empty, and no `globalSkills` block.
- [x] 2.2 `npx --yes @fission-ai/openspec@2.4.1 validate --all --strict` passes.
  Done: 14 passed, 0 failed.
- [x] 2.3 The guard's `skill-links` rule finds the link without its pending exception: `skill_links` from
  `scripts/guard.py`, run on the committed head with `pending=frozenset()`, returns no refusal and no "pending" note.
  Done: on f094722, no refusal and no notes. Control: on a8adff9 (main, before the link) the same call refuses with
  `openspec: .claude/skills/openspec is missing`.
- [x] 2.4 `uv run scripts/check.py` passes, with the slot from the coordinator.
  Done: on f094722, `check: all gates passed` (unit 658 passed, e2e 279 passed). The commit's own hook ran only the
  planning scope, as `scripts/check-paths.toml` says for `.claude/**` and `openspec/**`, so the full check was run
  by hand.

## Workflow follow-up

- Draft PR closing #230, act on Claude's review, archive on the branch, then ready-to-queue to the coordinator.
- After the merge, check #230 is closed and its card says Done, and tell the coordinator this one has landed, for
  infrastructure#579.
