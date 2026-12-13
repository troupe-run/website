# Proposal

## Why

troupe adds a stagecraft page, **Walk a flow through every cue** (`stagecraft/walk-through-every-cue.md`,
troupe-run/troupe#672, pull request troupe-run/troupe#773). It walks a flow like the one Build a flow builds through
every cue. `NAV` in `src/lib/docs-nav.ts` doesn't name it, so the sidebar lists it after the named Stagecraft pages,
sorted by title, at the end of the section and away from Build a flow (troupe-run/website#217). The coordinator
decided on 2026-12-13 to place it explicitly.

## What Changes

- `src/lib/docs-nav.ts`: the Stagecraft section's `pages` names `'walk-through-every-cue'` straight after
  `'build-a-flow'`.
- `tests/unit/docs-versions.test.ts`: a test that a version with the page lists it straight after Build a flow, and
  that a version without it lists Stagecraft as before.

A version that lacks the page leaves it out, as `ordered` already does for any named page, so every released version's
sidebar is unchanged.

## Capabilities

### New Capabilities

(none)

### Modified Capabilities

(none: `versioned-docs` already says the page order within each section is the website's, and a named page a version
lacks is left out. This change edits that order, not the requirement, so it sets `skip_specs`.)

## Impact

- `src/lib/docs-nav.ts` and its unit test. No dependency, build or content change.
- It should merge only after troupe-run/troupe#773: until then no docs version has the page, so the entry does
  nothing.
