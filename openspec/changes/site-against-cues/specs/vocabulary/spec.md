# Spec Delta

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
  counterpart of a performance), system (troupe acting by itself, written as a plain term) and cue (marked
  provisional; from 0.6.0 it means what lets a waiting performance carry on, and a question is a cue addressed to a
  role, owner 2026-12-05)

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

## ADDED Requirements

### Requirement: The site's own words don't make research troupe's step
The landing copy, the site's own pages and the brand guide SHALL NOT say that troupe researches before an agent asks,
or that a theatre defines research steps: troupe defines none (owner, 2026-12-05, troupe-run/troupe#126). They MAY say
that an agent's question brings a brief and a recommendation, and that its instructions can tell it to research first.

#### Scenario: Copy brings back a research step
- **WHEN** the landing copy, a site page or the brand guide says research steps a theatre or troupe defines or runs (the
  phrases troupe's own docs check refuses), "with the research done", or that an agent "researches the standard"
- **THEN** the check fails, naming the file, the line and the words

#### Scenario: Copy says the agent's instructions can ask for research
- **WHEN** the copy says an agent's instructions can tell it to "do the research first", or names "no research done" as
  a problem
- **THEN** the check passes

#### Scenario: Copy says what a question brings
- **WHEN** the landing copy says a decision goes to whoever owns it "with a brief and a recommendation"
- **THEN** the check passes
