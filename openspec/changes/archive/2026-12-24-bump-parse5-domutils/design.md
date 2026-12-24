# Design

## Context

See proposal.md for why. The dependency paths on `main`:

- `@astrojs/starlight` → `@astrojs/markdown-remark` → rehype-raw → hast-util-raw 9.1.0 → parse5 7.3.0
- starlight-blog → hast-util-from-html 2.0.3 → parse5 7.3.0
- linkinator → htmlparser2 12.0.0 → domutils 4.0.2
- astro → svgo 4.1.0 → css-select 6.0.0 → domutils 3.2.2

`quality-gates.toml` blocks on `high` and `critical`. `package.json` already holds one scoped override (linkinator →
glob), listed in #164 with its removal condition.

## Goals / Non-Goals

**Goals:**

- `npm audit` lists no high or critical advisory.
- The built site is unchanged, or every difference is explained.

**Non-Goals:**

- The moderate css-what and semver advisories. They don't block, and #189's weekly report tracks them.
- Upgrading astro, Starlight or starlight-blog themselves.

## Decisions

### D1. Reach domutils 4.1 under svgo with `"svgo": { "css-select": "^7.0.0" }`

Owner's choice, 2026-12-24, between two scoped overrides:

- **Chosen: svgo → css-select 7.** css-select 7.0.0 declares `domutils ^4.0.2`, `domhandler ^6` and `css-what ^8`, a
  combination its author publishes. svgo calls only css-select's `is`, `selectAll` and `selectOne`, with its own
  adapter (`lib/xast.js`). css-select 7's breaking changes (ESM only, Node 20.19 or later, removed deprecated
  exports, `:enabled` matching form elements only) don't touch those calls: svgo is ESM, the site's Node is newer,
  and SVG has no form elements.
- **Rejected: css-select → domutils 4.1.** It would run css-select 6.0.0, which declares `domhandler ^5`, against
  domutils 4.1, which needs `domhandler ^6`: a pairing no one publishes.
- No override is possible without one: no domutils 3.x is fixed, and no svgo or astro release allows newer.

### D2. Prove no change by comparing builds, and svgo's output directly

The site doesn't set `experimental.svgOptimizer`, so astro never loads svgo while building, and a build can't
exercise the override. So there are two comparisons:

- **The build.** `npm run build` at `main` and on this change, from the same troupe docs (the build's sync fetches
  them), and `diff -r` of the two `dist/` folders. parse5 parses the raw HTML in markdown (rehype-raw) and the blog's
  HTML (hast-util-from-html), so this is where parse5 8 could show. SVG files in `dist/` are compared as part of it.
- **svgo itself.** svgo's `optimize` with its default preset, run under both lockfiles (css-select 6 and 7) over every
  SVG file in `public/`, `src/` and `dist/`, and over a fixture whose `<style>` uses the selector kinds css-select
  matches for svgo's `inlineStyles` (the site's own SVGs have few selectors). The outputs are compared byte for
  byte. That's the code the override changes.

Any difference is recorded in the pull request with its cause.

## Risks / Trade-offs

- [The override outlives its need and holds css-select back] → It goes into #164's list with its condition.
- [parse5 8 changes how some HTML parses] → The `dist/` comparison shows it; the full check's unit and e2e tests run
  over the built site.
- [Builds differ for reasons unrelated to dependencies (timestamps, hashes)] → Both builds run from the same troupe
  docs; any difference is traced to its cause before it's called unrelated.
