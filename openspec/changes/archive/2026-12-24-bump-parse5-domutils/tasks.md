# Tasks

## 1. Baseline

- [x] 1.1 From `main`'s lockfile with `node_modules` matching it (`npm ci`), build the site (`npm run build`) and
  copy `dist/` aside. Run svgo's `optimize` (default preset) over every SVG file in `public/`, `src/` and `dist/`,
  and over a fixture whose `<style>` uses class, attribute, combinator, `:not`, `nth-child`, `:only-child` and
  `:enabled` selectors (svgo's `inlineStyles` matches them with css-select), and save the outputs. Verify the build
  exits 0 and every SVG has an output.
  Done: `npm ci` from `main`'s lockfile, then `npm run build`: 262 pages, 1,320 files in `dist/`, exit 0. svgo's
  `optimize` ran under css-select 6.0.0 over `public/favicon.svg`, the fixture, and the 27 distinct inline `<svg>`s in
  `dist/`'s HTML (`dist/` holds no other SVG file than the favicon): 29 outputs. The fixture's output shows
  `inlineStyles` matched its selectors (styles inlined onto the matching elements).

## 2. Update the dependencies

- [x] 2.1 Add `"svgo": { "css-select": "^7.0.0" }` to `overrides` in `package.json`, then
  `npm update parse5 hast-util-from-html hast-util-raw domutils --package-lock-only` and `npm install
  --package-lock-only`. Verify `npm ls parse5 domutils css-select --all` shows parse5 8.1.1, hast-util-from-html
  2.1.0, hast-util-raw 9.2.2, css-select 7.0.0 under svgo and domutils 4.1.2 under every parent.
  Done: `npm ls` shows parse5 8.1.1 under hast-util-raw 9.2.2 and hast-util-from-html 2.1.0 (starlight-blog's and
  `@astrojs/markdown-remark`'s, deduped), css-select 7.0.0 under svgo 4.1.0, and domutils 4.1.2 under css-select and
  htmlparser2 (deduped).
- [x] 2.2 Diff the lockfile by package, not text: compare each `packages` key and version in
  `git show HEAD:package-lock.json` with the working copy. Verify every changed, added or removed entry is one of
  the updated packages or their own dependencies, and record the comparison for the pull request body.
  Done: 16 of 740 entries differ, all the updated packages or their own dependencies: changed css-select 6.0.0 →
  7.0.0, domutils 4.0.2 → 4.1.2, dom-serializer 3.1.1 → 3.2.0 (domutils 4.1.2 declares `^3.2.0`), hast-util-from-html
  2.0.3 → 2.1.0, hast-util-raw 9.1.0 → 9.2.2, parse5 7.3.0 → 8.1.1, parse5's entities 6.0.1 → 9.0.0; added under
  css-select boolbase 2.0.0, css-what 8.1.0, nth-check 3.0.1, and dom-serializer's entities 9.0.0; removed
  css-select's nested dom-serializer 2.0.0, domelementtype 2.3.0, domhandler 5.0.3, domutils 3.2.2 and entities 4.5.0.
- [x] 2.3 Check that no new version was published inside the org's Dependabot cooldown (`npm view <pkg> time`), and
  run `npm audit`. Verify it lists no high or critical advisory.
  Done: the newest is hast-util-raw 9.2.2, published 2026-12-05, 19 days ago, past the org's longest cooldown (14
  days, majors). `npm audit` lists 7 moderate (css-what under svgo's own `^7.0.0`, semver) and no high or critical;
  `npm audit --audit-level=high` exits 0.

## 3. Compare

- [x] 3.1 `npm ci`, build again, and `diff -r` the two `dist/` folders. Verify they're identical, or record each
  difference and its cause.
  Done: `diff -rq` of the two `dist/` folders lists nothing: all 1,320 files are byte-identical, `favicon.svg`
  included. Both builds took /docs/next/ from troupe's main.
- [x] 3.2 Run the same svgo `optimize` over the same SVGs with css-select 7 and compare with the baseline byte for
  byte. Verify they're identical, or record each difference.
  Done: the 29 outputs under css-select 7.0.0 are byte-identical to the baseline's under 6.0.0 (`diff -r` lists
  nothing), the selector fixture included. css-select 6 ran from a scratch install of `main`'s lockfile.

## 4. Record and verify

- [x] 4.1 Add the override to #164's list, with its condition: remove it once
  `npm view svgo@latest dependencies.css-select` allows css-select 7. Verify the issue body shows it.
  Done: #164's list now has `svgo` → `css-select ^7.0.0` with "Remove it once svgo's published range allows css-select
  7 or later", and its check line names `npm view svgo@latest dependencies.css-select`.
- [x] 4.2 Run `uv run scripts/check.py`. Verify it passes.
  Done: all gates passed, e2e included (286 passed).
- [x] 4.3 Open a draft pull request with `Closes #249`, the package comparison and the two comparisons' results, using
  `--body-file`, and act on Claude's review. Verify the review of the last push completed with no must-fix or
  decision open.
  Done: #259. Claude's review of 8182af0 had no findings: no must-fix, nit or decision. CI's `test` runs once the
  pull request is marked ready, after this change is archived.

## Workflow follow-up

- Archive the change in the last implementation commit, mark the pull request ready, and ask the owner to merge.
- After the merge, Dependabot closes #248 as up to date; comment on #249 with the pull request and archived change.
