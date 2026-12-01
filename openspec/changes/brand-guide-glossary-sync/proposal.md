# Proposal

## Why

troupe's glossary gained three terms that the brand guide's §6 gives no status: approver (troupe-run/troupe#531,
merged 2026-11-26, shipped in 0.4.0) and flow and step (troupe-run/troupe#553, merged 2026-12-01, in the coming
0.5.0). `tests/unit/vocabulary.test.ts` reads the glossary from troupe's `main`, so since those merges its check
"every glossary row has a status there" fails on main and on every website pull request (#175).

## What Changes

- Give approver, flow and step a status in the brand guide's §6, in the shape the guide already uses for terms
  troupe added in a release (runner, runtime, engine: "In use, date: from 0.2.0"):
  - approver: "In use, 2026-11-26: from 0.4.0".
  - flow and step: "In use, 2026-12-01: from 0.5.0". 0.5.0 is the version troupe's open release pull request
    (troupe-run/troupe#552) names; audition was listed "from 0.2.0" the same way before 0.2.0 shipped.
- They go in the table beside the terms they relate to: flow and step after performance, approver after gate.
- These are plain product nouns, like theatre, actor and role, not stage devices, so §6's rule on theatre in body
  copy doesn't limit them. No term lost its glossary row, so nothing is removed.

## Capabilities

### New Capabilities

### Modified Capabilities

None. The vocabulary spec already says the check fails until §6 gives a new glossary term a status ("troupe adds a
term"); this change gives the statuses, which is data, not a requirement (`skip_specs: true`).

## Impact

- `docs/brand-guide.md` (§6) only.
- Out of scope: website#145, which is about warning on the troupe pull request that adds a term, before the website
  breaks.
