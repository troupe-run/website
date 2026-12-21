## MODIFIED Requirements

### Requirement: Skipped external URLs are few and each one has a reason
The check SHALL skip only URLs listed with a written reason next to them. The product repository,
github.com/troupe-run/troupe, SHALL be checked. GitHub's REST API host, api.github.com, SHALL be skipped: it answers
403 to unauthenticated requests once the runner's shared IP has used up its hourly limit, so a request from the check
can't tell a working link from a broken one.

#### Scenario: The product repository link is checked
- **WHEN** the built site links to https://github.com/troupe-run/troupe
- **THEN** that link is requested and its result counts toward the run's outcome

#### Scenario: Every skip carries a reason
- **WHEN** the external check's skip list is read
- **THEN** every entry has a URL pattern and a non-empty reason, and the check takes its skips from that list alone

#### Scenario: GitHub's API host is skipped
- **WHEN** the built site links to https://api.github.com/ or any other URL on that host
- **THEN** the check doesn't request it, so a rate-limited 403 isn't reported as a broken link, and links to
  github.com are still requested
