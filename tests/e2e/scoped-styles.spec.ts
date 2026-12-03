import { test, expect } from './fixtures';

// Components' scoped styles compile to `.x:where(.astro-HASH)`, which has the specificity of the plain class, and the
// site's global rules were written against that cascade. Starlight 0.43 stopped forcing that strategy, and Astro's
// default, `[data-astro-cid-HASH]`, outranks the global rules: on the landing page the header grows by 28px.
// astro.config.mjs sets `scopedStyleStrategy: 'where'` (troupe-run/website#172, change starlight-0-43, design D1, D3).
// This reads the CSS the browser gets, so it also fails if Astro or an integration changes the strategy another way.
for (const path of ['/', '/docs/programme/what-is-troupe/']) {
  test(`${path} scopes component styles with :where(), never [data-astro-cid-…]`, async ({ page, request }) => {
    await page.goto(path);
    const inline = await page.locator('style').allTextContents();
    const hrefs = await page
      .locator('link[rel="stylesheet"]')
      .evaluateAll((links) => links.map((l) => (l as HTMLLinkElement).href));
    const linked = await Promise.all(hrefs.map(async (href) => (await request.get(href)).text()));
    const css = [...inline, ...linked].join('\n');
    const attributeScopes = [...new Set(css.match(/\[data-astro-cid-[a-z0-9]+\]/g) ?? [])];
    expect(attributeScopes, 'scoped by attribute selector').toEqual([]);
    expect((css.match(/:where\(\.astro-[a-z0-9]+\)/g) ?? []).length, ':where() scopes').toBeGreaterThan(0);
  });
}
