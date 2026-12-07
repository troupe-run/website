# Spec Delta

## MODIFIED Requirements

### Requirement: The check builds the site against a fixture troupe with releases
The check SHALL build the site a second time against a troupe repository generated for the run, with release tags,
removed and added pages, and commits after the last tag, so that `/docs/next/`, archived versions, the version menu and
the per-version sidebars are tested before troupe has a release. The repository SHALL be made in a fresh temporary
folder, SHALL have no remote, and SHALL be deleted after the build. Its output SHALL never be published.

#### Scenario: Before troupe's first release
- **WHEN** the check runs while troupe-run/troupe has no tags
- **THEN** the fixture build has `/docs/`, `/docs/next/` and an archived version, and the version tests run against it

#### Scenario: Nothing is left behind
- **WHEN** the fixture build finishes, passing or failing
- **THEN** its temporary repository is gone, and no tag was created in any repository but that one

#### Scenario: No git process outlives its command in the fixture troupe
- **WHEN** a git command runs in the fixture troupe, while it's made, during the build or afterwards, including when
  the environment's git config would give background maintenance work to do
- **THEN** it starts no background maintenance, so nothing is still writing in the folder when it's deleted, and the
  folder is gone once the deletion returns, on Linux and macOS alike

#### Scenario: A broken version feature
- **WHEN** a change makes the version menu link an archived page to the wrong version
- **THEN** the end-to-end tests of the fixture build fail, naming the page and the link

#### Scenario: Releases are the bundle's tags
- **WHEN** the fixture troupe is made
- **THEN** its releases are tagged `troupe-run-v*`, and it also has core `troupe-v*` tags whose versions and commits
  disagree with the bundle's, so that a build that read core's tag as the release would publish different versions
  and fail the version tests
