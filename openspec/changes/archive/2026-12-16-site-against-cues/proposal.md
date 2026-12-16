# Proposal

## Why

troupe 0.6.0 ("Cues") changes words troupe.run's own pages use (troupe-run/website#192). A cue is now whatever a
waiting performance waits for, a question is a cue addressed to a role, and troupe defines no research steps: an
agent's instructions can tell it to research before it asks (owner, 2026-12-05, troupe-run/troupe#126). Two lines of
landing copy, an example in the brand guide and a scenario in the `vocabulary` spec still say the old thing. The
glossary pin is also behind troupe's `main`, which has three terms the brand guide gives no status (#213).

The landing page's vision copy stays (owner, 2026-12-05). This change touches only what is now wrong or misleading.

## What Changes

- **Landing, Principles** (`src/content/copy/principles.md`): "Escalation that does its homework" keeps its title, and
  its body stops saying troupe researches before asking. It says what 0.6.0 ships: an agent's question brings a brief
  and a recommendation, and its instructions can have it research first.
- **Landing, How the show runs** (`src/content/copy/how.md`): the Cue step's "with the research done" becomes "with a
  brief and a recommendation".
- **Brand guide §7** (`docs/brand-guide.md`): the "Yes" example "Decisions go to whoever owns them, with the research
  done." follows the How step's new wording.
- **Glossary pin**: moved to troupe's current `main` (`npm run vocabulary:pin`), and §6 gives `output`, `step tools`
  and `source` the status "In use, 2026-12-16: from 0.6.0", as `tool` got on 2026-12-07. Closes #213.
- **`vocabulary` spec**: the 2026-10-19 scenario's meaning for cue, "an open request addressed to a role", becomes
  0.6.0's, and a new requirement keeps the site's own words from describing research steps as troupe's.
- **A check** (`tests/unit/vocabulary.test.ts`) fails when the landing copy, the site's own pages or the brand guide
  bring back that wording.
- **Docs sidebar** (`src/lib/docs-nav.ts`): Stagecraft names `sources`, troupe's page for 0.6.0's `wait-for`
  sources, straight after `walk-through-every-cue`, instead of leaving it at the end of the section by title.
  Prompt book names troupe-run/troupe#747's Value types, Error codes and Notice codes, so the glossary stays last.

Everything else on the site's own pages was checked and is unchanged; the pull request lists it. The re-check against
the 0.6.0 release candidate, after troupe-run/troupe#746, #747 and #748 merge, may move the pin again and adjust the
Principles wording to match troupe's `docs/programme/principles.md`, which #746 rewords.

## Capabilities

### New Capabilities

(none)

### Modified Capabilities

- `vocabulary`: the scenario naming cue's meaning follows 0.6.0, and a new requirement says the site's own words
  don't describe research steps as troupe's.

## Impact

- Copy: `src/content/copy/principles.md`, `src/content/copy/how.md` (owner reviews the text in the pull request).
- `docs/brand-guide.md` §6 and §7; `troupe-glossary.json`.
- `src/lib/docs-nav.ts` and `tests/unit/docs-versions.test.ts`; `tests/unit/vocabulary.test.ts`.
- No dependency or build change.
