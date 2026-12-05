# Design

## Context

The source is a review of website's 17 session memories against `origin/main` (2026-12-05), which proposed a CLAUDE.md
diff, a README line and an `openspec/config.yaml` line. Each claim was re-checked on `origin/main` before writing it:

- `claude-review.yml` runs on `merge_group` only so `claude review completed` reports, and skips every job there.
- `gh pr view <n> --json isInMergeQueue` fails with "Unknown JSON field".
- infrastructure's `tofu/auto_merge.tf` turns auto-merge on for website; its auto-merge spec requires a
  `Signed-off-by:` trailer on every commit "in every repository", with a website scenario.
- The development-workflow guide lists `gh event listen` as an allowed read (infrastructure#477) and says the
  `commit-checks` rule refuses a commit that leaves tracked edits out.
- `scripts/check-paths.toml` skips the check for `openspec/**`, `.claude/**`, `docs/superpowers/**` and `CLAUDE.md`,
  so "only `openspec/**` skips the check" was too narrow: the text says "planning files alone".
- `vitest.config.ts` uses `getViteConfig` and `playwright.config.ts` serves a preview build, so both sync troupe.
- website#145 is open; `tests/unit/vocabulary.test.ts` reads troupe's glossary; the `troupe-fixture` test and its name
  exist; `scripts/linkcheck-external.mjs` lists issues and filters in code, with the search problem in a comment.

## Goals / Non-Goals

**Goals:**
- Everything still true and useful from the memories is in the repository, in the file an agent already reads.
- CLAUDE.md's merge step says what the queue and the auto-merge App actually do.

**Non-Goals:**
- Deleting the memory files: they're outside the repository, and the orchestrator removes them after the merge.
- Raising the follow-ups the review found in infrastructure (the delivered `quality_audit.py` searching for its
  issue; auto-merge's sign-off condition against website's no-sign-off rule). Those are the orchestrator's.

## Decisions

- **D1. CLAUDE.md, not new docs.** The notes are short and only matter to someone working here; CLAUDE.md is read at
  the start of every session. The one note for anyone running tests goes in README's "Running it locally", and the
  brand-art working preference goes next to "Visual and copy changes show the owner the result" in the config's
  context, which every OpenSpec artifact is written under.
- **D2. Auto-merge is stated as it is today.** Whether the App should queue website's pull requests is an open owner
  question; CLAUDE.md says what happens now (it doesn't, so the owner merges) and changes when that's decided.
- **D3. The landing-page copy line is left out.** The review offered it as optional; the decision is recorded on
  website#192 and is outside #193's list.
- **D4. The fixture-flake note gives the guess as a guess.** It failed once and passed on a rerun; whether it has
  failed since wasn't checked. The note says to propose an issue if it fails again, and names the unconfirmed cause.

## Risks / Trade-offs

- CLAUDE.md grows by a section. Each bullet is one tangle seen at least once, so it earns its place; drop one when the
  cause goes (for example, when #145 is fixed).
