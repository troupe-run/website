# Proposal

## Why

`package-lock.json` locks cross-spawn 7.0.6, which critical advisory GHSA-ghv9-86vm-4v8m (command injection on Windows
when spawning batch files, `>= 7.0.0, < 7.1.0`) affects. CI's audit gate fails on it, so every open website pull
request is red. cross-spawn is a dev dependency only, and its one parent is eslint 10.15.0, which asks for `^7.0.6`.
7.1.0 fixes it, and 7.1.2 is the latest. This change is tracked by #177.

## What Changes

- cross-spawn moves from 7.0.6 to the latest 7.1.x, within eslint's `^7.0.6`, by
  `npm update cross-spawn --package-lock-only`. No override is needed.
- Nothing else in the lockfile changes: 7.1.x declares the same dependencies as 7.0.6 (`which ^2.0.1`,
  `path-key ^3.1.0`, `shebang-command ^2.0.0`).

No spec changes: this updates a dependency, not the site's behaviour (`skip_specs: true`).

## Capabilities

### New Capabilities

None.

### Modified Capabilities

None.

## Impact

- `package-lock.json` only.
- Affects eslint, which uses cross-spawn to run processes. `npm run lint` and the full check prove it still works.
