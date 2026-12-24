# Proposal

## Why

The dependency audit on `main` fails, so `test` fails on every pull request that changes `package-lock.json`
(Dependabot's #253, #254 and #255; run 51484476878; tracked in #189). The lockfile holds three high advisories:

- parse5 7.3.0: GHSA-wp8c-jm64-5g84 (`>= 7.0.0, < 8.1.1`), fixed in 8.1.1.
- domutils 4.0.2 and 3.2.2: GHSA-42h4-gpjh-8xhf (`>= 1.3.0, <= 4.0.2`) and GHSA-67qx-9g9r-35qr (`>= 2.8.0, <= 4.0.2`),
  both fixed in 4.1.0. The same release fixes four medium domutils advisories (GHSA-qx47-vpjg-465w,
  GHSA-f3vc-4w2g-4762, GHSA-5pwf-qwq7-cwxj, GHSA-pvqx-4ghw-x6gp).

Dependabot's #248 bumps parse5 with hast-util-from-html and hast-util-raw, the two packages that pin parse5 7. The
guard refuses it as a multi-dependency update (`commit-branch-change`), so it goes through this change, for its issue
#249 ([Dependabot pull requests](https://github.com/troupe-run/infrastructure/blob/main/docs/development-workflow.md#dependabot-pull-requests)).
domutils is folded in because the audit stays red until both are cleared.

## What Changes

- parse5 7.3.0 → 8.1.1, hast-util-from-html 2.0.3 → 2.1.0 (under starlight-blog), hast-util-raw 9.1.0 → 9.2.2
  (under rehype-raw, under `@astrojs/markdown-remark`): the same update as #248, made with `npm update`. Each new
  version declares `parse5 ^8.x`, inside its parent's range, so no `package.json` change is needed for them.
- domutils under linkinator's htmlparser2 12.0.0 (`^4.0.2`) moves 4.0.2 → 4.1.2 within its range.
- domutils under svgo 4.1.0's css-select 6.0.0 (`^3.2.2`) can't reach 4.1.0: no domutils 3.x is fixed, svgo 4.1.0 is
  svgo's latest and declares `css-select ^6.0.0`, and astro's latest (7.5.3) still declares `svgo ^4.1.0`. A scoped
  override in `package.json`, `"svgo": { "css-select": "^7.0.0" }`, moves svgo to css-select 7.0.0, which declares
  `domutils ^4.0.2` and so takes 4.1.2 (owner's choice, 2026-12-24; design D1).
- The override is added to #164's list of overrides to remove, with its condition: remove it once svgo's published
  range allows css-select 7 (`npm view svgo@latest dependencies.css-select`).
- The moderate advisories `npm audit` still lists (css-what, semver) don't block the audit and are left to #189's
  weekly report.

No spec changes: this updates dependencies, not the site's behaviour (`skip_specs: true`).

## Capabilities

### New Capabilities

None.

### Modified Capabilities

None.

## Impact

- `package.json` (`overrides` gains `svgo`) and `package-lock.json`.
- parse5 is what rehype-raw (Starlight's markdown pipeline) and starlight-blog parse HTML with, so the built pages are
  compared before and after (design D2). svgo is loaded only when `experimental.svgOptimizer` is set, which this
  site doesn't set; its css-select is exercised directly instead.
- Unblocks the audit for #253, #254 and #255 once they're rebased. Dependabot closes #248 as up to date after the
  merge.
