# Proposal

## Why

troupe-run/infrastructure#577 moved the OpenSpec pin to 2.4.1 and now delivers OpenSpec's skills here, including the
new `/openspec` router skill at `.agents/skills/openspec/`. Its delivery has landed on main (apply run 49576085500).
Two things it can't carry stay in this repository (#230):

- Claude Code finds a skill through its link in `.claude/skills/`, and the delivery writes through GitHub's Contents
  API, which can't write symlinks. Without `.claude/skills/openspec`, Claude can't find the router. The guard's
  `skill-links` rule accepts the missing link only because `SKILL_LINKS_PENDING` names `openspec`; infrastructure#579
  removes that exception once this lands, with its siblings in troupe and claude-plugins.
- OpenSpec 2.4.1's `openspec init --scope project --tools claude` writes `skillsScope: project` into
  `openspec/config.yaml`. Without it, `openspec update` asks whether to keep the skills in the repository or move them
  global.

## What Changes

- A new symlink `.claude/skills/openspec` → `../../.agents/skills/openspec`, like the six `.claude/skills/openspec-*`
  links already here.
- One added line, `skillsScope: project`, in `openspec/config.yaml`.

Nothing else changes. No spec changes: this is tooling for the agents that work on the repository, not the site's
behaviour (`skip_specs: true`).

## Capabilities

### New Capabilities

None.

### Modified Capabilities

None.

## Impact

- `.claude/skills/openspec` (new symlink) and `openspec/config.yaml` (one line).
- The site, its build and its tests are untouched. `npx --yes @fission-ai/openspec@2.4.1 update --dry-run --json`
  reports `"asks": false` and no change afterwards, and the guard's `skill-links` rule finds the link without the
  pending exception.
