# Design

## Context

See proposal.md for why. The review read every page and component the site owns (everything outside the generated
`src/content/docs/docs/`) against troupe's `main` at 1265a6d0: its `openspec/specs` (`questions`, `wait-for`,
`pauses`, `tools`, `step-tools`, `sources`) and `docs/` (`the-company/escalation.md`, `prompt-book/glossary.md`,
`programme/principles.md`, `programme/what-is-troupe.md`). The meanings come from the owner's 0.6.0 decisions recorded
on troupe-run/troupe#126 (scoping questions 6 to 9).

troupe-run/troupe#746 is still open and rewords troupe's own principles page, whose "Escalation that does its
homework" says "the research steps your theatre defines". The landing's Principles section is the same list in
shorter words.

## Goals / Non-Goals

**Goals:** nothing on the site's own pages says what 0.6.0 made untrue; a check keeps the research-step wording out.

**Non-Goals:**
- Rewording the vision copy (owner, 2026-12-05). "Decisions go to whoever owns them" and "each question goes to the
  person who owns it" stay: they're the direction, and only `director` answers in 0.6.0 until roles (#148) land.
- The blog post (2026-10-10): a dated record, not a description of troupe.
- `/docs` and `/protocol/`: generated from troupe.

## Decisions

### D1. Fix the body, keep the principle's title, match troupe's wording

"Escalation that does its homework" stays: an agent's question in 0.6.0 must carry a recommendation, and troupe's
escalation page says an agent that can't recommend anything "hasn't done the research to ask". What's wrong is the
body's claim that the agent researches before asking as troupe's step. troupe-run/troupe#746 rewords the same
principle on troupe's principles page; the coordinator shared its staged wording. The landing body is a short form of
it, as the old one was of the old docs paragraph, keeping #746's phrases:

> When an agent reaches a decision that isn't its own, it asks the role that owns it and brings a decision brief, with
> its recommendation. Its instructions can tell it to do the research first.

#746's full paragraph also lists what the brief holds and what the research is (the issues, the docs, the relevant
standard). Built at 1280px it made the card twice the height of its neighbours, so the landing leaves those to the
docs.

Alternative: retitle it ("Questions that come with a brief"). Rejected: it rewrites vision copy the owner kept, for
a claim the body alone made. The re-check after #746 merges compares the body with troupe's page as merged.

### D2. "with a brief and a recommendation"

The How step and the brand guide's §7 example both said "with the research done". "A brief and a recommendation" is
what troupe's glossary says a question carries, and what an agent's question must include. It is checkable, which §7
asks of every claim.

### D3. The check matches phrases, troupe's and the site's, and says so

The check reads `src/content/copy/*.md`, the site's own pages and the brand guide line by line. It fails on troupe's
own docs check's four patterns from #746 (research steps a theatre or troupe defines or runs), copied so both
repositories refuse the same claims, and on the site's old "with the research done" and "researches the standard". It
is named for the phrases, not for "copy describes escalation correctly", which a phrase list can't prove. "Do the
research first", which an agent's instructions can ask for (#746's own wording), and §7's "no research done", a
problem the copy names, pass. A bare "research first" pattern was tried and dropped: it caught #746's wording.

The landing copy is one line per field, so a phrase can't wrap there. The brand guide wraps, and a phrase split across
two of its lines would pass; troupe's check joins pairs of lines for its pages, and this one doesn't, as the guide is
reviewed by hand.

### D4. New glossary terms get "In use, 2026-12-16: from 0.6.0"

`output`, `step tools` and `source` all shipped on `main` after 0.5.0, so they're in 0.6.0, as `tool`, `waiting` and
`question` (given "In use, 2026-12-07: from 0.6.0") are. The date is the day the status is recorded.

### D5. `sources` follows `walk-through-every-cue`

`stagecraft/sources.md` explains the sources a `wait-for` asks, and the walk-through is where a reader first meets a
`wait-for`. Listing it straight after keeps the 0.6.0 pages together instead of at the end of Stagecraft by title. A
version without the page leaves it out, as `ordered` already does.

### D6. Prompt book names #747's pages, and the glossary stays last

troupe-run/troupe#747 adds Value types, Error codes and Notice codes to Prompt book. Left unnamed, they'd follow the
glossary, sorted by title. Value types describes the declarations the config schema uses, so it follows Config schema;
the two code lists are what commands and events report, so they follow Events. The glossary stays last, where a
reader looks for it.

## Risks / Trade-offs

- [#746 rewords the glossary's escalation, question and tool rows] → statuses only live here, so the rows' new
  meanings need no change on the site; the re-check moves the pin to #746's merge and runs the vocabulary check.
- [#747 adds pages to Prompt book] → unnamed pages would follow the glossary by title; the re-check names them
  (D6).
- [The copy is the owner's to review] → the pull request shows the old and new text side by side.
