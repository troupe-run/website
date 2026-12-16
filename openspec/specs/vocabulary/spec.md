# vocabulary Specification

## Purpose

Says where troupe's product vocabulary is defined and how the site uses it: the glossary page is the single source of
each term's meaning, the brand guide keeps only the brand rules about the words, and site copy names a theatre
"theatre".

## Requirements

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

### Requirement: The brand guide holds no meanings
The brand guide's §6 SHALL link to the glossary page for what each term means, and its vocabulary table SHALL hold
each term's status only. The rejected words SHALL stay in the guide, each with its reason where the owner gave one.

#### Scenario: The guide's table carries a meaning again
- **WHEN** the brand guide's §6 vocabulary table has a column other than the term and its status
- **THEN** the check fails

#### Scenario: The guide links to the glossary
- **WHEN** the brand guide's §6 is read
- **THEN** it links to the glossary's source in troupe-run/troupe
  (`https://github.com/troupe-run/troupe/blob/main/docs/prompt-book/glossary.md`) and to its published page
  (`https://troupe.run/docs/prompt-book/glossary/`)

#### Scenario: Words dropped on 2026-10-19 are listed as rejected
- **WHEN** the brand guide's §6 is read
- **THEN** "part" is rejected because role is clearer, and "house rules" is rejected in favour of "policy"

### Requirement: "The house" is an agreed name
Nothing in the brand guide or the site's own pages SHALL mark "the house" as not final: no "TBC", no "name isn't final",
and no open point about its name. The docs pages, the glossary and the house's page among them, are held to this by
troupe-run/troupe's docs check.

#### Scenario: The house page and the glossary
- **WHEN** the house's docs page or the glossary says "TBC" or that the name isn't final
- **THEN** troupe-run/troupe's docs check fails, so the page never reaches a version the site builds from `main`

#### Scenario: The brand guide
- **WHEN** the brand guide is read
- **THEN** "the house" has status agreed, and §10 has no open point on "the house" or "house rules"

#### Scenario: The site's own pages
- **WHEN** `/status/` or the landing copy says "TBC" or "isn't final" about the house
- **THEN** the check fails, naming the file and the line

### Requirement: Site copy says "theatre", not "project", for a theatre
The landing copy and the site's own pages (outside `/docs` and the blog) SHALL call a theatre "theatre", never
"project". "Project" SHALL appear there only to explain what a theatre is, or
where it means something other than a theatre (troupe itself as a project). Every "project" that stays SHALL be recorded
with its reason. Blog posts are dated and written about many projects, so the record doesn't cover them (owner,
2026-10-19).

#### Scenario: A new "project" in site copy
- **WHEN** a landing copy file or one of the site's own pages gains the word "project" or "projects" at a place not
  recorded with a reason
- **THEN** the check fails, names the file and the line, and says how to fix it

#### Scenario: A blog post says "project"
- **WHEN** a blog post says "project" or "projects"
- **THEN** the check doesn't fail

#### Scenario: A recorded "project" that has gone
- **WHEN** a recorded place no longer says "project"
- **THEN** the check fails and names the stale record, so the record can't outlive the copy it covers

#### Scenario: The landing page explains the word when it first uses it
- **WHEN** the landing page's principles say "theatre"
- **THEN** the same principle says what a theatre is, in plain words

#### Scenario: The fetched docs aren't scanned here
- **WHEN** the check scans for "project"
- **THEN** it reads the landing copy and the site's own pages, and none of the pages fetched from troupe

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
