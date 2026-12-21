# Proposal

## Why

The sweep before 0.8.0 (owner, 2026-12-21) found three small website fixes, bundled into one change:

- [#164](https://github.com/troupe-run/website/issues/164) (in part): the `@typescript-eslint/typescript-estree` → `minimatch`
  override in `package.json` is stale. typescript-eslint is at 8.74.0, whose typescript-estree declares
  `minimatch ^11.0.1` itself, and a stale override can hold back a patch the parent would otherwise take. The
  `linkinator` → `glob` override stays: linkinator 8.1.0 is still the latest, and it declares `glob ^13.0.0`.
- [#237](https://github.com/troupe-run/website/issues/237): troupe's glossary on main has a term, "person", that the
  brand guide's §6 has no status for. It came in with troupe d34dee895bcf (2026-12-19) and ships in 0.7.0.
- [#246](https://github.com/troupe-run/website/issues/246): the weekly external link check reported
  https://api.github.com/ as broken (403) on the three config-schema pages. That URL is a bare autolink of the github
  source's default `endpoint`. It answers 200 from a desk, and the five previous weekly runs passed it. The 403 is
  GitHub's per-IP limit on unauthenticated API requests, which shared Actions runners use up. So it isn't a broken link.
  It's a host the check can't check from CI, and any other api.github.com URL on the site would fail the same way.

## What Changes

- `package.json`: drop the `@typescript-eslint/typescript-estree` override. `package-lock.json`: refresh
  typescript-eslint (`npm update typescript-eslint --package-lock-only`). `npm audit` must still list no glob or
  minimatch advisory. The `linkinator` → `glob` override stays.
- `troupe-glossary.json`: pin troupe's main (`npm run vocabulary:pin`, now 9ccf83e1f8ed). `docs/brand-guide.md` §6:
  a row for "person", "In use, 2026-12-21: from 0.7.0" (owner, 2026-12-22).
- `scripts/external-skips.mjs`: skip `https://api.github.com`, with the reason. GitHub's REST API host answers 403
  to unauthenticated requests once a runner's shared IP has used up its hourly limit, so a request from the weekly
  check proves nothing about the link. The product repository, github.com/troupe-run/troupe, is still checked.
- `tests/unit/external-skips.test.ts`: the skip covers api.github.com URLs and nothing on github.com.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `link-checking`: "Skipped external URLs are few and each one has a reason" gains a scenario. GitHub's API host is
  skipped because a runner can't check it.

## Impact

- Files: `package.json`, `package-lock.json`, `troupe-glossary.json`, `docs/brand-guide.md`,
  `scripts/external-skips.mjs`, `tests/unit/external-skips.test.ts`.
- #164 asks for both overrides to go once their conditions hold, and only the minimatch one's holds now. So the pull
  request is "Part of #164", and #164 stays open for the glob override (orchestrator, 2026-12-21). After the merge, a
  comment on #164 records what went and what's left.
- #246 closes itself after the next clean weekly run, which needs this change on main. The pull request closes it.
