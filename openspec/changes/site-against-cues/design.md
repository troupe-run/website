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

### D1. Fix the body, keep the principle's title

"Escalation that does its homework" stays: an agent's question in 0.6.0 must carry a recommendation, and troupe's
escalation page says an agent that can't recommend anything "hasn't done the research to ask". What's wrong is the
body's claim that the agent runs research before asking as troupe's step. The new body:

> When an agent asks, it brings a brief and a recommendation, not a bare question. Its instructions can have it check
> the issues, read the docs and research the standard first.

Alternative: retitle it ("Questions that come with a brief"). Rejected: it rewrites vision copy the owner kept, for
a claim the body alone made.

When #746 merges, the body is compared with troupe's reworded principles page and brought in line if they disagree.

### D2. "with a brief and a recommendation"

The How step and the brand guide's §7 example both said "with the research done". "A brief and a recommendation" is
what troupe's glossary says a question carries, and what an agent's question must include. It is checkable, which §7
asks of every claim.

### D3. The check matches phrases, and says so

The check reads `src/content/copy/*.md`, the site's own pages and the brand guide line by line and fails on "with the
research done", "research first", "research steps" and "researches the standard". It is named for the phrases it
rejects, not for "copy describes escalation correctly", which a phrase list can't prove. §7's "no research done", a
problem the copy names, is allowed.

### D4. New glossary terms get "In use, 2026-12-16: from 0.6.0"

`output`, `step tools` and `source` all shipped on `main` after 0.5.0, so they're in 0.6.0, as `tool`, `waiting` and
`question` (given "In use, 2026-12-07: from 0.6.0") are. The date is the day the status is recorded.

### D5. `sources` follows `walk-through-every-cue`

`stagecraft/sources.md` explains the sources a `wait-for` asks, and the walk-through is where a reader first meets a
`wait-for`. Listing it straight after keeps the 0.6.0 pages together instead of at the end of Stagecraft by title. A
version without the page leaves it out, as `ordered` already does.

## Risks / Trade-offs

- [#746 rewords the glossary's escalation, question and tool rows] → statuses only live here, so the rows' new
  meanings need no change on the site; the re-check moves the pin to #746's merge and runs the vocabulary check.
- [#747 adds pages to Prompt book] → unnamed pages are listed after the named ones, so nothing breaks; the re-check
  decides whether to name them.
- [The copy is the owner's to review] → the pull request shows the old and new text side by side.
