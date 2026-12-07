import { describe, it, expect, afterEach } from 'vitest';
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { sync } from '../../scripts/troupe-docs-lib.mjs';
import { pinText } from '../../scripts/vocabulary-lib.mjs';
import { makeRepo, page, SCHEMAS, type Repo } from './support/git-repo';

// The docs sync reads troupe's glossary at the commit troupe-glossary.json pins, for the vocabulary check, and never
// fails on the pin, so a build or a deploy carries on whatever it holds (spec: vocabulary, "The pin never stops the
// build"; pin-troupe-glossary design D2). /docs keeps being built from main and the tags.
const cleanup: (() => void)[] = [];
afterEach(() => cleanup.splice(0).forEach((f) => f()));

const glossary = (terms: string[]) =>
  page('Glossary', `| Term | Meaning |\n|---|---|\n${terms.map((t) => `| ${t} | the ${t} |`).join('\n')}`);

/** A troupe whose glossary gains `tool` after the first commit, which it returns with main's id. */
function troupe(): { repo: Repo; first: string; main: string } {
  const repo = makeRepo();
  cleanup.push(repo.remove);
  repo.commit({ ...SCHEMAS, 'docs/prompt-book/glossary.md': glossary(['actor']) }, '2026-01-01T00:00:00Z');
  const first = repo.git('rev-parse', 'HEAD').trim();
  repo.commit({ 'docs/prompt-book/glossary.md': glossary(['actor', 'tool']) }, '2026-02-01T00:00:00Z');
  return { repo, first, main: repo.git('rev-parse', 'HEAD').trim() };
}
function site(pin?: string): string {
  const root = mkdtempSync(join(tmpdir(), 'troupe-pin-site-'));
  cleanup.push(() => rmSync(root, { recursive: true, force: true }));
  if (pin !== undefined) writeFileSync(join(root, 'troupe-glossary.json'), pin);
  return root;
}
const manifest = (root: string) => JSON.parse(readFileSync(join(root, 'src/generated/troupe-docs.json'), 'utf8'));
const PINNED = 'src/generated/troupe-glossary-pinned.md';

describe('the sync and the pinned glossary', () => {
  it("reads the glossary at a pin behind main, while /docs/ shows main's", async () => {
    const { repo, first, main } = troupe();
    const root = site(pinText(first));
    await sync({ env: {}, root, remote: repo.path });
    const m = manifest(root);
    expect(m.glossaryPin).toEqual({ ref: first, glossary: join(root, PINNED) });
    expect(readFileSync(m.glossaryPin.glossary, 'utf8')).not.toContain('| tool |');
    expect(readFileSync(m.glossary, 'utf8')).toContain('| tool |');
    expect(m.troupeMain).toBe(main);
  });

  it('reads the pinned glossary from a local checkout too, and records its HEAD as main', async () => {
    const { repo, first, main } = troupe();
    const root = site(pinText(first));
    await sync({ env: { TROUPE_DOCS: repo.path }, root });
    const m = manifest(root);
    expect(readFileSync(m.glossaryPin.glossary, 'utf8')).not.toContain('| tool |');
    expect(m.troupeMain).toBe(main);
  });

  it.each([
    ['no pin file', undefined, /troupe-glossary\.json: is missing/],
    ['a branch name', JSON.stringify({ ref: 'main' }), /ref must be a full commit id[^]*got "main"/],
    ['a commit troupe lacks', pinText('0'.repeat(40)), /ref 0{40} isn't a commit of troupe-run\/troupe/],
    ['invalid JSON', '{', /is not valid JSON/],
  ])('with %s, the sync still succeeds, records the problem and writes no pinned glossary', async (_, pin, problem) => {
    const { repo } = troupe();
    const root = site(pin);
    await sync({ env: {}, root, remote: repo.path });
    const m = manifest(root);
    expect(m.glossaryPin.problem).toMatch(problem);
    expect(m.glossaryPin.problem).toContain('npm run vocabulary:pin');
    expect(m.glossaryPin.glossary).toBeUndefined();
    expect(existsSync(join(root, PINNED))).toBe(false);
    expect(existsSync(join(root, 'src/content/docs/docs/prompt-book/glossary.md'))).toBe(true);
  });

  it('records a pinned commit with no glossary as a problem', async () => {
    const repo = makeRepo();
    cleanup.push(repo.remove);
    repo.commit({ ...SCHEMAS, 'docs/programme/a.md': page('A') }, '2026-01-01T00:00:00Z');
    const bare = repo.git('rev-parse', 'HEAD').trim();
    repo.commit({ 'docs/prompt-book/glossary.md': glossary(['actor']) }, '2026-02-01T00:00:00Z');
    const root = site(pinText(bare));
    await sync({ env: {}, root, remote: repo.path });
    expect(manifest(root).glossaryPin).toEqual({
      ref: bare,
      problem: expect.stringMatching(`ref ${bare} has no docs/prompt-book/glossary.md`),
    });
  });

  it('removes a pinned glossary left by an earlier run when the pin goes bad', async () => {
    const { repo, first } = troupe();
    const root = site(pinText(first));
    await sync({ env: {}, root, remote: repo.path });
    expect(existsSync(join(root, PINNED))).toBe(true);
    writeFileSync(join(root, 'troupe-glossary.json'), JSON.stringify({ ref: 'main' }));
    await sync({ env: {}, root, remote: repo.path });
    expect(existsSync(join(root, PINNED))).toBe(false);
  });

  it('takes a commit by its full id only, not an abbreviated one that would resolve', async () => {
    const { repo, first } = troupe();
    const root = site(JSON.stringify({ ref: first.slice(0, 12) }));
    await sync({ env: {}, root, remote: repo.path });
    expect(manifest(root).glossaryPin.problem).toMatch(/full commit id/);
  });
});
