# Tasks

## 1. The statuses

- [x] 1.1 Add tool (after step), waiting (after escalation) and question (after cue) to the brand guide's §6 table,
  each "In use, 2026-12-07: from 0.6.0"; `npx vitest run tests/unit/vocabulary.test.ts` passes against troupe's
  `main` as `npm run docs:sync` fetched it.
- [x] 1.2 `uv run scripts/check.py` passes.

## Workflow follow-up

- `/openspec-archive-change` before merging; after the merge, check #205 closed and its card says Done.
- Once it's on main, rerun an open Dependabot pull request's `test` and check it passes.
