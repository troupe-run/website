import { test, expect } from './fixtures';
import { readFileSync } from 'node:fs';

// The version built from troupe's main, whose pages always have an edit link: "next" once troupe has a release, and
// "current" before one. A named page could be gone from main (spec: quality-check).
const manifest: { versions: { base: string; ref: string; pages: { path: string }[] }[] } = JSON.parse(
  readFileSync('src/generated/troupe-docs.json', 'utf8'),
);
const main = manifest.versions.find((v) => v.ref === 'main')!;

test('landing page responds 200 with an h1', async ({ page }) => {
  const res = await page.goto('/');
  expect(res?.status()).toBe(200);
  await expect(page.locator('h1')).toHaveCount(1);
});

test('docs page "What is troupe?" renders under /docs/', async ({ page }) => {
  const res = await page.goto('/docs/programme/what-is-troupe/');
  expect(res?.status()).toBe(200);
  await expect(page.getByRole('heading', { level: 1, name: 'What is troupe?' })).toBeVisible();
});

test('docs page edit link is labelled "Improve this page"', async ({ page }) => {
  await page.goto(`${main.base}${main.pages[0].path.replace(/\.md$/, '')}/`);
  await expect(page.getByRole('link', { name: 'Improve this page' })).toBeVisible();
});
