## MODIFIED Requirements

### Requirement: The glossary page defines every term in the vocabulary
The glossary, `docs/prompt-book/glossary.md` in troupe-run/troupe, SHALL hold the meaning of every product term
the brand guide's §6 keeps (any status but rejected), one row per term, and no other terms. A rejected word SHALL NOT
have a row. Each meaning SHALL follow the owner's decision recorded for that term (troupe-run/troupe#15). This
repository's check SHALL read the glossary at the troupe commit `troupe-glossary.json` pins, as the docs sync fetched it.

#### Scenario: A kept term the glossary lacks
- **WHEN** the brand guide's §6 lists a term that isn't rejected and the pinned glossary has no row for it
- **THEN** the check fails, names the term, and says that a term only troupe's `main` has needs the pin moved

#### Scenario: A glossary term with no status
- **WHEN** the pinned glossary has a row for a term the brand guide's §6 doesn't list
- **THEN** the check fails and names the term, so a new word gets a status as well as a meaning

#### Scenario: A rejected word in the glossary
- **WHEN** the pinned glossary has a row for a word the brand guide's §6 lists as rejected
- **THEN** the check fails and names the word

#### Scenario: The terms decided on 2026-10-19 are defined
- **WHEN** the pinned glossary is read
- **THEN** it has rows for stage (where an actor runs: on the host, in a container, elsewhere), rehearsal (the dry-run
  counterpart of a performance), system (troupe acting by itself, written as a plain term) and cue (an open request
  addressed to a role, marked provisional)

#### Scenario: troupe adds a term
- **WHEN** a push to troupe's `main` adds a glossary row that the brand guide's §6 doesn't list
- **THEN** this repository's check still passes on main and on every pull request that doesn't move the pin, and the
  next daily drift check reports the term

#### Scenario: A pull request moves the pin and adds the statuses
- **WHEN** a pull request sets the pin to troupe's current `main` and gives §6 a status for each term `main` added
- **THEN** the check passes on it

#### Scenario: A pull request moves the pin but leaves a term without a status
- **WHEN** a pull request sets the pin to a troupe commit whose glossary has a term §6 doesn't list
- **THEN** the check fails on that pull request, naming the term

### Requirement: "Audition" is in use from 0.2.0, apart from rehearsal
The brand guide's §6 SHALL list "audition" with an In use status, dated 2026-11-01 (troupe-run/troupe#232). Its status
SHALL name `troupe init --audition` and the release it arrives in (0.2.0), and say audition is not a rehearsal (the
`--rehearse` dry run). troupe's glossary SHALL have a row for audition, as for every kept term.

#### Scenario: The guide lists audition as in use from 0.2.0
- **WHEN** the brand guide's §6 is read
- **THEN** audition has a status starting "In use", dated 2026-11-01, that names `troupe init --audition` and 0.2.0,
  and says it isn't a rehearsal

#### Scenario: The glossary defines audition
- **WHEN** the pinned glossary is read
- **THEN** it has a row for audition

#### Scenario: The glossary lacks audition
- **WHEN** the pinned glossary has no row for audition
- **THEN** the check fails and names audition, as for any kept term the glossary lacks

## ADDED Requirements

### Requirement: The pinned glossary commit is a full troupe commit id
`troupe-glossary.json` SHALL hold exactly one field, `ref`, whose value is the full 40-character id of a commit in
troupe-run/troupe that has the glossary. Anything else SHALL fail the vocabulary check with a message that names the
file, the value it found, and how to fix it. The check SHALL NOT fall back to `main` or any other ref.

#### Scenario: The pin names a branch or a tag
- **WHEN** `troupe-glossary.json`'s `ref` is `main`, `v0.5.0`, or any value that isn't 40 hexadecimal characters
- **THEN** the check fails, names the file and the value, and says to set it with `npm run vocabulary:pin`

#### Scenario: The pin names a commit troupe doesn't have
- **WHEN** `ref` is a full commit id the troupe source doesn't have, or a commit with no glossary
- **THEN** the check fails, names the file and the commit, and says to set it with `npm run vocabulary:pin`

#### Scenario: The pin file is missing or malformed
- **WHEN** `troupe-glossary.json` is missing, isn't a JSON object, lacks `ref`, or has another field
- **THEN** the check fails, naming the file and what's wrong

#### Scenario: Moving the pin
- **WHEN** `npm run vocabulary:pin` runs
- **THEN** `troupe-glossary.json`'s `ref` is the full id of troupe-run/troupe's current `main`

### Requirement: The pin never stops the build
The docs sync, and so every build and deploy, SHALL succeed whatever `troupe-glossary.json` holds and however far it
lags troupe's `main`. It SHALL record the glossary at the pin, or what's wrong with the pin, for the vocabulary check
to report. /docs SHALL keep being built from troupe's `main` and its release tags, not from the pin.

#### Scenario: troupe's main has moved past the pin
- **WHEN** troupe's `main` has commits after the pinned one, glossary changes among them, and the site is built
- **THEN** the build succeeds, /docs/next/ shows `main`'s glossary, and the check reads the pinned one

#### Scenario: A bad pin reaches a build
- **WHEN** the pin is malformed or names a commit the troupe source doesn't have, and the site is built or deployed
- **THEN** the build succeeds, and the vocabulary check fails as the pin requirement says

### Requirement: A daily check reports glossary drift in one issue
A scheduled workflow SHALL compare the brand guide's §6 with troupe's glossary on troupe's current `main`, once a day
and when started by hand, never on pull requests. It SHALL keep one open "troupe's glossary has terms the brand guide
has no status for" issue while they differ, put it on the troupe roadmap board, and close it when they agree.

#### Scenario: troupe adds a term
- **WHEN** the daily check finds a glossary term on troupe's `main` with no §6 status, and no drift issue is open
- **THEN** it opens the issue, naming the term, its direction, the troupe commit, and how to move the pin, and the
  issue goes on the board

#### Scenario: The drift changes while the issue is open
- **WHEN** the check finds drift and a drift issue is open, and the terms differ from the ones the issue last named
- **THEN** it comments on that issue with the new list, and opens no second issue

#### Scenario: The drift is unchanged
- **WHEN** the check finds the same drift the open issue last named
- **THEN** it leaves the issue alone

#### Scenario: troupe renames a term
- **WHEN** troupe's `main` renames a glossary term
- **THEN** the issue lists the new term as needing a status and the old one as kept in §6 with no glossary row

#### Scenario: The drift is fixed
- **WHEN** the check finds §6 and troupe's `main` agree, and a drift issue is open
- **THEN** it closes the issue with a comment naming the run

#### Scenario: The check can't run
- **WHEN** the check can't fetch troupe or can't read or update the issue
- **THEN** the run fails and says why, and an open issue is left as it was
