# Design

## Context

The sync decides each page's edit link once (`buildVersions`, `scripts/troupe-docs-lib.mjs:474-476`): a page of the
version built from `main` always gets `EDIT + path`, and a page of the current release gets it only when troupe's
`main` lists the same path; otherwise `editUrl: false`, and `MarkdownContent.astro` shows "View source" at the
version's ref (`sourceUrl`). The decision is written into each generated page's front matter. The manifest
(`src/generated/troupe-docs.json`) records only each page's path and title. `docs.spec.ts` already reads generated
front matter (`front(p)`) for `status` and `prerelease`.

## Goals / Non-Goals

**Goals:** the live tests pass for any set of pages troupe's `main` has, and still catch a page whose link doesn't match
what the build decided, or a decision that isn't one of the two the rule allows.

**Non-Goals:** changing the sync, the manifest or the site; re-testing the `onMain` rule itself, which the unit tests
(`troupe-sync.test.ts`, "removed.md" → `false`) and the fixture build's `versions.spec.ts` cover.

## Decisions

- **D1: the test reads `editUrl` from the generated front matter** (owner decision, 2026-12-25, option A). It's what
  the build recorded, and no sync change is needed. Rejected: B, an `onMain` flag in the manifest (a sync and
  manifest-shape change for the same information); C, the test running `git ls-tree` on troupe's `main` (copies the
  rule, ties the test to the cache).
- **D2: the test pins the two allowed values.** `expect([EDIT + p.path, false]).toContain(front(p).editUrl)` before
  checking the page, so a sync that wrote some other URL fails here rather than passing because the page matches it.
  The test title names both outcomes, since which one a page gets depends on troupe.
- **D3: the smoke test uses the version whose ref is `main`.** Every page there gets `EDIT + path` (`editable`), so its
  first page always shows "Improve this page", whatever troupe renames. That version is "next" once troupe has a
  release, and "current" before one, so the test holds either way.

## Risks / Trade-offs

- D1 trusts the sync's decision rather than recomputing it, so a wrong `onMain` set would pass the live test. The unit
  tests cover that rule against a fixture source, which is where behaviour that depends on troupe's state belongs.
