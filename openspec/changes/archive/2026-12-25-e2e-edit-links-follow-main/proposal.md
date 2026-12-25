# Proposal

## Why

website's `main` has been red since 2026-12-25 06:48Z (#262). `tests/e2e/docs.spec.ts` expects every page of troupe's
current release to link "Improve this page" to the page on troupe's `main`. troupe main's 70c7483c4 (2026-12-24)
renamed `docs/the-company/gates-and-decisions.md` to `approvals-and-decisions.md`, and v0.7.0 still has the old page.
So the site rightly gives that page no edit link and links "View source" at `troupe-run-v0.7.0`
(`scripts/troupe-docs-lib.mjs:476`, the `onMain` rule; spec: versioned-docs), and the test fails. Every website commit
whose guard hook runs the full check fails with it, which blocks #260.

The class is wider than the one page. A live e2e test that assumes a page is on troupe's `main` breaks whenever troupe
removes or renames that page, and troupe's 0.8.0 work will remove and rename more. `tests/e2e/smoke.spec.ts:15` has the
same latent assumption: it expects "Improve this page" on `/docs/programme/what-is-troupe/`.

| Input | Today the test expects | The site shows (correct), and the test will expect |
|---|---|---|
| `the-company/gates-and-decisions.md`: in v0.7.0, gone from troupe's `main`; front matter `editUrl: false` | "Improve this page" → `…/troupe/edit/main/docs/the-company/gates-and-decisions.md` | "View source" → `…/troupe/blob/troupe-run-v0.7.0/docs/the-company/gates-and-decisions.md`, and no "Improve this page" |
| `the-company/flows.md`: in v0.7.0 and on `main`; front matter `editUrl: …/edit/main/docs/the-company/flows.md` | "Improve this page" → that URL | the same, and no "View source" |

## What Changes

- `tests/e2e/docs.spec.ts`'s per-page test takes whether a current page is on troupe's `main` from what the build
  recorded: the `editUrl` the sync wrote into the page's generated front matter (owner decision, 2026-12-25, option A).
  It asserts that `editUrl` is exactly the page's edit URL on `main` or `false`, then expects "Improve this page" with
  that URL and no "View source", or "View source" at the release's tag and no "Improve this page".
- `tests/e2e/smoke.spec.ts`'s edit-link test checks the "Improve this page" label on the first page of the version built
  from troupe's `main`, which always has edit links, instead of a named page.
- No site or sync code changes. The `onMain` rule itself stays covered by the unit tests (`troupe-sync.test.ts`) and,
  against fixed tags, by `tests/e2e/versions.spec.ts` on the fixture build.

## Capabilities

### New Capabilities

### Modified Capabilities

- `quality-check`: gains a requirement that the live build's tests hold whatever pages troupe's `main` has: no live e2e
  test assumes a page is, or isn't, on troupe's `main`.

## Impact

- `tests/e2e/docs.spec.ts`, `tests/e2e/smoke.spec.ts`, the quality-check spec.
- Closes #262. Unblocks #260.
