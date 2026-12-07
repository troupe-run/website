# Proposal

## Why

troupe's glossary gained three terms that the brand guide's §6 gives no status: tool and waiting (troupe dd1d0188,
2026-12-05) and question (troupe c6205e95, 2026-12-07). `tests/unit/vocabulary.test.ts` reads the glossary from
troupe's `main`, so since those commits its check "every glossary row has a status there" fails on main and on every
website pull request, the open Dependabot updates included (#205, which arose from #145).

## What Changes

- Give tool, waiting and question a status in the brand guide's §6, in the shape the guide already uses for terms
  troupe added in a release ("In use, date: from 0.5.0"), as the owner set them (2026-12-07):
  - tool, waiting and question: "In use, 2026-12-07: from 0.6.0". troupe's latest release is 0.5.0
    (2026-12-05), so these terms ship in the next one; flow and step were listed "from 0.5.0" the same way before it
    shipped.
- They go in the table beside the terms they relate to: tool after step (a flow's step runs an actor or a tool),
  waiting after escalation (a performance waits at its gate), and question after cue (a question is a cue addressed
  to a role).
- The glossary rows read as product terms with the meanings expected: a tool is what a flow's step runs instead of
  an actor, waiting is a performance stopped until something answers it, and a question is a cue to a role carrying
  a brief. They're plain product nouns, not stage devices, so §6's rule on theatre in body copy doesn't limit them.
  No term lost its glossary row, so nothing is removed.

## Capabilities

### New Capabilities

### Modified Capabilities

None. The vocabulary spec already says the check fails until §6 gives a new glossary term a status ("troupe adds a
term"); this change gives the statuses, which is data, not a requirement (`skip_specs: true`).

## Impact

- `docs/brand-guide.md` (§6) only.
- Out of scope: website#145, which stops a troupe glossary change from breaking website's main, in its own change.
- Dependabot's #55 also fails `guard (workflow rules)`. That's a separate, intended refusal (a major TypeScript
  update needs its own OpenSpec change, tracked by #64), not this cause.
