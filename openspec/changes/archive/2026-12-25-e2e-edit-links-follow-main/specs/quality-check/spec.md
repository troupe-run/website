# Spec Delta

## ADDED Requirements

### Requirement: The live build's tests hold whatever pages troupe's main has
The end-to-end tests of the live build SHALL pass whichever of a release's pages troupe-run/troupe's `main` still has.
No live test SHALL assume that a named page is, or isn't, on troupe's `main`. A test that checks a page's edit link
SHALL take whether the page is on `main` from what the build recorded, and expect the link the versioned-docs rule
gives: "Improve this page" on `main` for a current page still there, and "View source" at the release's tag for one
that isn't.

#### Scenario: A current page troupe's main has removed
- **WHEN** troupe's latest release has `docs/the-company/gates-and-decisions.md`, troupe's `main` doesn't, and the site
  is built from it
- **THEN** the live tests expect that page to link "View source" to
  `https://github.com/troupe-run/troupe/blob/<the release's tag>/docs/the-company/gates-and-decisions.md` and to have no
  "Improve this page" link, and they pass

#### Scenario: A current page still on troupe's main
- **WHEN** troupe's latest release and troupe's `main` both have `docs/the-company/flows.md`
- **THEN** the live tests expect its "Improve this page" link to be
  `https://github.com/troupe-run/troupe/edit/main/docs/the-company/flows.md` and expect no "View source" link

#### Scenario: The build records a wrong edit link
- **WHEN** the sync writes a current page's `editUrl` as anything other than that page's edit URL on `main` or `false`
- **THEN** the live tests fail, naming the page

#### Scenario: troupe's main renames the page a smoke test used to name
- **WHEN** troupe's `main` renames `docs/programme/what-is-troupe.md`
- **THEN** the live smoke test of the "Improve this page" label still passes, on a page the version built from `main`
  has
