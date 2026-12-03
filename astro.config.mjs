import { defineConfig } from 'astro/config';
import starlight from '@astrojs/starlight';
import starlightBlog from 'starlight-blog';
import { isSatteriProcessor } from '@astrojs/markdown-satteri';
import { fileURLToPath } from 'node:url';
import { rmSync } from 'node:fs';
import { join } from 'node:path';
import { sync } from './scripts/troupe-docs-lib.mjs';
import { MARKER as PROTOCOL_MARKER } from './scripts/protocol-lib.mjs';
import { syncRoadmap } from './scripts/roadmap-lib.mjs';
import { GENERATED_PAGES } from './scripts/generated-pages.mjs';
import { troupeLinks } from './scripts/troupe-links.mjs';
import { CONTRIBUTING, firstPage, pageUrl } from './src/lib/docs-nav.ts';

// Writes /docs's pages, and /protocol/'s schemas into public/protocol/, from troupe-run/troupe before Astro reads
// content, for every command (dev, check, build, sync; spec: protocol-schemas), redirects each version's root to its first page, and rewrites the pages' .md links to the site's URLs
// (spec: versioned-docs; design D2, D5, D6). Then reads the release milestones from troupe-run/infrastructure for
// /status/, marked against the release tags /docs was built from (spec: roadmap).
function troupeDocs() {
  return {
    name: 'troupe-docs',
    hooks: {
      // public/protocol/'s marker is for the sync, not the site (protocol-schemas design D6).
      'astro:build:done': ({ dir }) => rmSync(new URL(`protocol/${PROTOCOL_MARKER}`, dir), { force: true }),
      'astro:config:setup': async ({ command, config, updateConfig, logger }) => {
        // Preview serves a finished build, so it mustn't rewrite the pages another command may be building from.
        if (command === 'preview') return;
        const root = fileURLToPath(new URL('.', import.meta.url));
        const manifest = await sync({ root });
        const redirects = {};
        for (const v of manifest.versions) {
          const first = firstPage(v.pages);
          if (first) redirects[v.base.slice(0, -1)] = pageUrl(v.base, first.path);
          logger.info(`${v.base} from ${v.ref}, ${v.pages.length} pages`);
        }
        logger.info(
          `/protocol/ has ${manifest.protocol.copies.length} copies, the latest from ${manifest.protocol.copies[0].ref}`,
        );
        const roadmap = syncRoadmap({ root, tags: manifest.releases });
        logger.info(
          `/status/ lists ${roadmap.releases.length} releases, the latest released ${roadmap.latest ?? 'none yet'}`,
        );
        // The pages the website keeps moved out of /docs (design D10). troupe's "What is troupe?" links the first.
        redirects['/docs/programme/status-and-roadmap'] = '/status/';
        redirects['/docs/backstage/contributing'] = CONTRIBUTING;
        updateConfig({ redirects });
        // Added to the processor's own list, as Starlight adds its plugins, so neither replaces the other.
        const { processor } = config.markdown;
        if (!isSatteriProcessor(processor))
          throw new Error(`troupe-docs needs the Sätteri Markdown processor, not ${processor.name}`);
        processor.options.mdastPlugins.push(
          troupeLinks(fileURLToPath(new URL('src/content/docs/docs/', import.meta.url))),
        );
        // /status/'s status line and release lists, and /protocol/'s release list, where their pages mark them (spec:
        // roadmap, protocol-schemas). Registered from scripts/generated-pages.mjs, the table src/content.config.ts's
        // docs loader reads to render a page again when its inputs change (troupe-run/website#35).
        for (const { page, load, plugin } of GENERATED_PAGES) {
          processor.options.mdastPlugins.push(plugin({ page: join(root, page), load: () => load(root) }));
        }
      },
    },
  };
}

export default defineConfig({
  site: 'https://troupe.run',
  trailingSlash: 'always',
  // Components' scoped styles as `:where(.astro-HASH)`, the cascade the site's global rules were written against.
  // Starlight forced this until 0.43.0; Astro's default, `[data-astro-cid-HASH]`, outranks the global rules and moves
  // the landing header (troupe-run/website#172, change starlight-0-43, design D1). tests/e2e/scoped-styles.spec.ts
  // holds it.
  scopedStyleStrategy: 'where',
  integrations: [
    troupeDocs(),
    starlight({
      title: 'troupe docs',
      editLink: { baseUrl: 'https://github.com/troupe-run/website/edit/main/' },
      lastUpdated: true,
      plugins: [starlightBlog({ title: 'Blog', prefix: 'blog', navigation: 'none', recentPostCount: 5 })],
      favicon: '/favicon.svg',
      head: [
        { tag: 'link', attrs: { rel: 'icon', href: '/favicon.svg', type: 'image/svg+xml' } },
        { tag: 'link', attrs: { rel: 'icon', href: '/favicon.ico', sizes: '32x32' } },
        { tag: 'link', attrs: { rel: 'apple-touch-icon', href: '/apple-touch-icon.png' } },
        { tag: 'meta', attrs: { property: 'og:image', content: 'https://troupe.run/og.png' } },
        { tag: 'meta', attrs: { name: 'twitter:card', content: 'summary_large_image' } },
      ],
      customCss: [
        '@fontsource-variable/bricolage-grotesque',
        '@fontsource-variable/dm-sans',
        '@fontsource/dm-mono/400.css',
        '@fontsource/dm-mono/500.css',
        './src/styles/tokens.css',
        './src/styles/starlight.css',
      ],
      routeMiddleware: './src/route-middleware.ts',
      components: {
        Header: './src/components/docs/Header.astro',
        MobileMenuFooter: './src/components/docs/MobileMenuFooter.astro',
        Head: './src/components/docs/Head.astro',
        MarkdownContent: './src/components/docs/MarkdownContent.astro',
        ThemeProvider: './src/components/docs/ThemeProvider.astro',
        ThemeSelect: './src/components/docs/ThemeSelect.astro',
      },
      // The docs sidebar is built per version from src/lib/docs-nav.ts, in src/route-middleware.ts (design D6).
    }),
  ],
});
