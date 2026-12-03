# Design

## Context

Starlight 0.42 set Astro's `scopedStyleStrategy` to `"where"` for the whole project, not only /docs, so every
component's scoped styles, including the landing page's, compile to `.x:where(.astro-HASH)`. That has the
specificity of the plain class. The site's global rules (`src/styles/global.css`, `src/styles/starlight.css`) were
written and reviewed against that cascade. See proposal.md for why the update needs code.

The site overrides six Starlight components (astro.config.mjs). Of the ones 0.43 changes, only `ThemeProvider` and
`ThemeSelect` are overridden here. The site's `ThemeSelect` renders nothing, and its `ThemeProvider` sets
`data-theme` from `prefers-color-scheme`, plus a no-op `window.StarlightThemeProvider` for 0.42's code to call.

## Goals / Non-Goals

**Goals:**

- The built site renders as it does on 0.42.11, shown by comparing the built output and screenshots before and after.
- A later update that changes the scoping strategy fails a test rather than shifting the layout quietly.

**Non-Goals:**

- Moving to Astro's `"attribute"` strategy, and fixing the scoped rules that never applied under `:where()` (such as
  the landing header's `padding-block`).
- Taking up 0.43's new Pagefind options (`excludeSelectors`, `includeCharacters`).

## Decisions

### D1. Pin `scopedStyleStrategy: 'where'` in astro.config.mjs

This is the option the 0.43.0 release notes give for keeping the old behaviour. Measured on the built site:

- With `where`, every HTML page matches 0.42.11's, apart from the generator `<meta>` and the order of two attributes
  on Starlight's icons. Screenshots of ten pages (light and dark, 1280px and 390px) match pixel for pixel, apart from
  the "Last updated" date, which the scratch build couldn't read from git.
- With `attribute`, the landing page's header bar grows from 37px to 65px. Its scoped `.bar { padding-block: 14px }`
  now outranks the global `.wrap { padding: 0 16px }`. Under `:where()` it never applied.

Alternative: take `attribute` and fix what moves. That changes how the site looks, which a dependency update
shouldn't do, and each scoped style would need checking against the global rules it competes with. If that's wanted,
it's a separate change.

### D2. Remove the `StarlightThemeProvider` stub, and keep the override

0.43's own `ThemeProvider` no longer defines the global, and no code in Starlight 0.43.1 or starlight-blog 0.30.2
reads it (searched `node_modules`). The stub is dead code, so it goes. The rest of the override is unchanged, and
`tests/e2e/theme.spec.ts` still covers it: system scheme, runtime switching, a stored theme ignored, and no picker.

### D3. Test the strategy on the built site

An e2e test loads the landing page and a docs page, fetches each stylesheet the page links, and checks that the
component scopes are `:where(.astro-…)` and that no `[data-astro-cid-…]` selector appears. It reads what the browser
receives, not the config, so it also catches the strategy changing through Astro or an integration. It fails under
`attribute`: confirm by building once without the setting.

## Risks / Trade-offs

- [Starlight could later drop support for `"where"`] → The e2e test fails, and the move to `"attribute"` becomes
  that update's work.
- [Pinning keeps scoped rules that never apply, like the header's padding] → Recorded here and in the pull request,
  so the follow-up is visible. Nothing renders differently because of it.
- [The scratch comparison had no git history] → The final before/after runs in the worktree, so "Last updated" reads
  from git in both.
