# Spec Delta

## ADDED Requirements

### Requirement: No git command a unit test runs leaves a process behind
Every git command a unit test runs, directly or through the code it tests, SHALL start no background maintenance,
whether the repository was made by `git init`, cloned, or fetched into, so that nothing is still writing in a
repository's folder when the test deletes it. Git config the environment already sets SHALL still apply. The sync's
cache outside the tests, `.cache/` in the working tree, SHALL keep git's own maintenance.

#### Scenario: A test fetches into a cache it then deletes
- **WHEN** a unit test opens the docs source or the roadmap source a second time on a cache it made, so the cache is
  fetched into, and then deletes the cache
- **THEN** the fetch starts no `git maintenance`, as git's trace shows, and the folder is gone once the deletion
  returns, on Linux and macOS alike

#### Scenario: The environment already sets git config
- **WHEN** the unit tests run with `GIT_CONFIG_COUNT` and its keys already set in the environment
- **THEN** those settings still apply, and automatic maintenance is off as well
