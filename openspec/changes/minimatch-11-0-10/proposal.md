# Proposal

## Why

`package-lock.json` locks minimatch 11.0.9, which low-severity advisory GHSA-3924-r96c-gp9w (a proto key bypasses
cache-key weighting in minimatch's shared matcher cache, `>= 11.0.6, <= 11.0.9`) affects. Dependabot alert #22 is open
for it. 11.0.10 fixes it. Dependabot's own update (#203) was closed after it ignored `rebase` and `recreate`, its branch
is gone, and it has since marked 11.0.10 as declined, so this change makes the update by hand. Tracked by #211.

minimatch is a dev dependency only. Its parents are eslint and `@eslint/config-array` (`^11.0.5`), glob under
linkinator (`^11.0.5`), and `@typescript-eslint/typescript-estree` (`^11.0.1`, through the override in
`package.json`). 11.0.10 is within every one of those ranges.

## What Changes

- minimatch moves from 11.0.9 to 11.0.10 by `npm update minimatch --package-lock-only`. No override or
  `package.json` change is needed.
- Nothing else in the lockfile changes: 11.0.10 declares the same dependencies as 11.0.9
  (`@isaacs/nonrecursive-glob-match ^1.1.0`, `brace-expansion ^5.0.12`) and the same engines.

No spec changes: this updates a dependency, not the site's behaviour (`skip_specs: true`).

## Capabilities

### New Capabilities

None.

### Modified Capabilities

None.

## Impact

- `package-lock.json` only.
- Affects eslint (its config matching), typescript-eslint and linkinator's glob. `npm run lint` and the full check
  prove they still work.
