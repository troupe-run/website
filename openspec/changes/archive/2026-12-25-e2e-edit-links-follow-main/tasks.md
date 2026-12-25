# Tasks

## 1. The live tests follow the build's edit links

- [x] 1.1 `tests/e2e/docs.spec.ts` (design D1, D2): the per-page test reads `editUrl` from the page's generated front
      matter, expects it to be `EDIT + path` or `false`, then expects "Improve this page" → that URL and no "View
      source", or "View source" → `https://github.com/troupe-run/troupe/blob/<current.ref>/docs/<path>` and no
      "Improve this page". Verify with troupe's `main` as it is now: the gates-and-decisions test passes (it failed
      before), and record its `editUrl: false` and a page with an edit URL for the PR.
- [x] 1.2 `tests/e2e/smoke.spec.ts` (design D3): the edit-link test goes to the first page of the version whose ref is
      `main`, read from the manifest, and expects "Improve this page". Verify it passes.
- [x] 1.3 Verify the class: `grep -rn "edit/main\|Improve this page" tests/e2e` shows no live test that names a page
      and expects its edit link, apart from `versions.spec.ts` on the fixture build. Then `uv run scripts/check.py`
      passes (with the full-check slot).

## Workflow follow-up

- Draft PR closing #262, with the input and outcome table. Act on Claude's review, archive into the last commit, mark
  it ready.
