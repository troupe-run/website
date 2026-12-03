# Proposal

## Why

Dependabot's #168 updates `@astrojs/starlight` from 0.42.11 to 0.43.1, and its `test` check has failed since
2026-12-01. The failure isn't Starlight's. #168 is based on f7b97fe, from before a5b3e8b moved cross-spawn to 7.1.2.
Because the pull request changes `package-lock.json`, the dependency audit runs and finds the old cross-spawn
(GHSA-ghv9-86vm-4v8m). Rebased onto main, the update builds, but 0.43.0 has two breaking changes that reach this
site. One of them changes how the landing page renders, so the update needs code, not just a rebase. This change is
tracked by #172 and replaces #168.

## What Changes

- `@astrojs/starlight` 0.42.11 → 0.43.1. The only other lockfile change is the one Starlight brings in: i18next
  26.4.2 → 27.2.6. astro stays at 7.4.13, starlight-blog at 0.30.2, and TypeScript isn't touched.
- **BREAKING (upstream), kept from reaching the site:** Starlight no longer forces Astro's `scopedStyleStrategy` to
  `"where"`, so Astro's default `"attribute"` would apply. Attribute selectors outrank `:where()`, which changes the
  cascade the site's styles were written against. On the landing page, the header's scoped
  `.bar { padding-block: 14px }` would start beating the global `.wrap` padding, and the header would grow by 28px.
  `astro.config.mjs` sets `scopedStyleStrategy: 'where'`, so the site renders as it does today.
- **BREAKING (upstream):** the `ThemeSelect` refactor removes the global `window.StarlightThemeProvider` API. The
  site's `ThemeProvider` override set a no-op `StarlightThemeProvider.updatePickers` only so Starlight 0.42's theme
  code wouldn't fail. Nothing reads it in 0.43, so the line goes. The override itself is unchanged: the theme still
  follows the system, with no picker and nothing stored.
- An end-to-end test holds the scoping strategy: the stylesheets a page loads scope components with `:where()`, and
  no `[data-astro-cid-…]` selectors. A later Starlight or Astro update that changes the strategy fails it.
- i18next 27 needs no change. The site doesn't call Starlight's translation APIs.

No spec changes: this updates a dependency and keeps the site's behaviour as it is (`skip_specs: true`).

## Capabilities

### New Capabilities

None.

### Modified Capabilities

None.

## Impact

- `package.json`, `package-lock.json`, `astro.config.mjs`, `src/components/docs/ThemeProvider.astro`, and a new test
  in `tests/e2e/`.
- Every page is rebuilt with Starlight 0.43.1. A before/after comparison of the built site (HTML diff and screenshots
  of ten pages, light and dark, desktop and phone) shows what changes.
- Dependabot's #168 is closed with a link to this change's pull request, as the development workflow says for a
  Dependabot update that needs work.
- Moving to the `"attribute"` strategy later is possible, but it's a separate piece of work: every scoped style
  would need checking against the global rules it competes with. The landing header shows at least one would
  change.
