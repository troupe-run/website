![troupe](brand/out/readme-banner.png)

# website
troupe.run — website and landing page

## Development

This repository follows [troupe-run's contributing guide](https://github.com/troupe-run/.github/blob/main/CONTRIBUTING.md),
like every repository in the org: it says how work flows, how commit messages are written, and the terms
contributions come in on. There's no sign-off here. [CLAUDE.md](CLAUDE.md) has the workflow for coding agents.
`/docs` is built from [troupe-run/troupe](https://github.com/troupe-run/troupe)'s `docs/`, one version per release:
edit the docs there.
Design: `docs/superpowers/specs/2026-10-07-troupe-run-site-design.md`.
Brand: `docs/brand-guide.md`.

## Setting up

- [uv](https://docs.astral.sh/uv/getting-started/installation/), which runs the check (`brew install uv` on a Mac).
- Node 26 or later (the version in `.nvmrc`), then `npm ci`, which installs exactly what `package-lock.json` lists.
- git, and a network connection: every build fetches troupe-run/troupe for `/docs` (below).

## Running it locally

- `npm run dev` serves the site at http://localhost:4321.
- Every Astro command (`dev`, `check`, `build`) first fetches troupe-run/troupe into `.cache/` and writes `/docs`'s
  pages into `src/content/docs/docs/`, one folder per version, and `/protocol/`'s schemas, from troupe's
  `protocol/schemas/`, into `public/protocol/`, one folder per copy. All three are git-ignored and rewritten on each
  run, so an edit there is lost: edit the page or the schema in troupe. `npm run docs:sync` does just that step.
  - To preview troupe edits you haven't pushed, or to work offline, set `TROUPE_DOCS` to your troupe checkout:
    `TROUPE_DOCS=../troupe npm run dev`. Its working tree is `main`, for the docs and the schemas alike, and its tags
    are the releases (the bundle's `troupe-run-v*` for the docs, `protocol-v*` for the schemas).
- The same step fetches troupe-run/infrastructure's `main` into `.cache/` and reads `tofu/milestones.json`, the
  release list on `/status/`. A release's wording is changed there, not here.
  - To preview a milestone edit, or to work offline, set `TROUPE_MILESTONES` to your infrastructure checkout:
    `TROUPE_MILESTONES=../infrastructure npm run dev`. Its working tree is read, uncommitted edits included.
- `uv run scripts/check.py` runs every check CI runs, in the same order: the complexity gate, the size gate, the
  OpenSpec gate, `npm ci`, ESLint, Prettier's format check, Playwright's browser, `astro check`, `tsc --noEmit`, the unit tests, the
  build, the fixture build, the rebuild test, the brand-asset check, the internal link check of both builds (with the check of every reference in `/protocol/`'s
  schemas) and the end-to-end tests. It stops at the first failure and says which one. `npm ci` reinstalls
  `node_modules`, so a dev server that's running at the time may need a restart. uv runs it on Python 3.14 or later,
  and installs one if the machine has none.
- The OpenSpec gate validates every OpenSpec spec and active change strictly, as CI's guard does, with exactly the
  OpenSpec version `.github/workflows/guard.yml` pins (`OPENSPEC_VERSION`), read on every run. It uses an `openspec` on
  your PATH if that reports the pin, and otherwise `npx @fission-ai/openspec@<pin>`, which downloads the pin once into
  npm's cache (about 17 MB, shared by every checkout) and then runs from it, offline too. A commit of OpenSpec files
  alone runs it as well, with the complexity and size gates. It fails, rather than skipping, when it can't run the
  pin: the message names the pin and the fix (install Node, or `npm install --global @fission-ai/openspec@<pin>`;
  offline with nothing cached, run the check once online). On CI it doesn't run: the guard job does the same
  validation.
- `uv run scripts/check.py --delivery` runs the checks for a delivery. Before troupe-run/infrastructure applies a
  change to the files it delivers here, it writes them over a checkout of `main`, uncommitted, and runs this command
  from the root ([infrastructure#460](https://github.com/troupe-run/infrastructure/issues/460)). It runs every test
  under `scripts/tests/`, which load the delivered `guard.py` and `quality_gates.py`, so a new test there is in it
  with no list to update. It needs no Node, measures nothing against a base, and leaves the git hooks alone. It stops
  saying `check: check.py tests failed` when a test fails. `--delivery` with `--base` is refused.
- The merge gates (troupe-run/infrastructure's `docs/development-workflow.md`, "The merge gates") have their thresholds
  in `quality-gates.toml`. The complexity gate fails a TypeScript or JavaScript function the work adds or edits whose
  cyclomatic complexity is over the limit and is new or higher than before: split it first. The size gate fails a
  text file the work adds or changes that's over 48 KiB and new or bigger than before, unless `[size.allow]` gives it
  a ceiling, and notes one over 32 KiB; fixtures, archived changes, the lock file and delivered files aren't measured.
  CI's `test` job also audits `package-lock.json` when it changed, which doesn't run locally. website measures no
  coverage: only the repositories infrastructure names do (owner, 2026-11-18).
- The fixture build (`npm run build:fixture`) builds the site into `dist-fixture/` against a throwaway troupe with
  releases, made from `tests/fixtures/troupe-docs/`, so `/docs/next/`, earlier versions, the version menu and every
  `/protocol/` copy are tested before troupe has a release. It's never published.
- The rebuild test (`npm run test:rebuild`) builds the fixture site three times on one content store, as the deploy
  does on a restored cache. The second build changes only the milestones and the third only troupe's tags, and each
  time `/status/` and `/protocol/` must show the new data, not what an earlier build rendered.
- `npm run lint`, `npm run format:check` and `npm run typecheck` run ESLint, Prettier's check and `tsc --noEmit` on
  their own; `npx prettier --write "**/*.{ts,mts,mjs,js,astro,css}"` formats the code. Rules live in
  `eslint.config.js` and `.prettierrc.json`, and a rule turned off carries its reason there. `typecheck` reads the
  types `astro check` generates, so run that first in a fresh clone.
- `npm run test:unit` and `npm run test:e2e` run the tests on their own. The e2e suite builds the site and serves it
  on a port that's free at the time (`E2E_PORT` chooses one), so it never reuses your dev server or another
  worktree's. It serves `dist-fixture/` on a second port (`E2E_FIXTURE_PORT`), so run `npm run build:fixture` first.
  `npm run preview` serves a build on 4321 for you.
- Both suites sync the real troupe-run/troupe when they start: vitest loads the Astro config, and the e2e preview
  rebuilds `dist/`. To show a test fails against code the real tags would break, point `TROUPE_DOCS` at a clone with
  no tags (`git clone --depth 1 --no-tags https://github.com/troupe-run/troupe <dir>`). Afterwards, rebuild `dist/`
  and `dist-fixture/` with the real code. In a new worktree, run `npm ci` before reading any test result.
- Brand images are rendered from `brand/`. If you change anything there, run `npm run assets:render` and commit
  the results. The check makes sure they match.

## Fixing or improving a page

- **A docs page** (`/docs/…`): its **Improve this page** link opens its source in troupe-run/troupe, where the org's
  guide applies, sign-off included. Each earlier release's pages (`/docs/v0.1/…`) link **View source** at their tag
  instead: they can't change, so a fix goes to the current page.
- **Any other page** (the blog, Status and roadmap): its **Improve this page** link opens its source here. If you
  don't have write access, GitHub makes a fork and a pull request for you.

Your pull request's `guard` check will fail, and that's expected. The check wants every change to arrive through
the org's workflow, on a branch named after an OpenSpec change, and GitHub's editor can't do that. The org guide's
[A fix from outside](https://github.com/troupe-run/.github/blob/main/CONTRIBUTING.md#a-fix-from-outside) says what
happens to your fix next. You don't need to do anything else.

## Licence

- **Site code** (templates, components, styles, scripts, build config): [MIT](LICENSE).
- **Content** (page copy, docs prose, images and diagrams): [CC BY 4.0](LICENSE-CONTENT).
- **The troupe name, logo and mark** are trademarks of HPS.GD PTY LTD and are not licensed under either of the above.

Contributions come in on the same terms, with no separate agreement to sign: see the org guide's
[Licence and sign-off](https://github.com/troupe-run/.github/blob/main/CONTRIBUTING.md#licence-and-sign-off).

Copyright © 2026 HPS.GD PTY LTD.
