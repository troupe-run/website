import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import {
  DRIFT_TITLE,
  PIN_FILE,
  WORKFLOW_AUTHOR,
  decideDrift,
  driftBoardUrl,
  formatDrift,
  lastReported,
  mainFromLsRemote,
  marker,
  matchDriftIssues,
  parsePin,
  pinText,
  section,
  table,
  vocabularyDrift,
} from '../../scripts/vocabulary-lib.mjs';

// The vocabulary comparison and the daily drift job's decisions (spec: vocabulary; pin-troupe-glossary design D1, D3,
// D4, D5), tested without git, GitHub or the network.

const guide = (rows: [string, string][]) =>
  `# Brand\n\n## 5. Before\n\n| a | b |\n|---|---|\n| x | y |\n\n## 6. The theatre metaphor\n\nText.\n\n` +
  `| Term | Status |\n|---|---|\n${rows.map(([t, s]) => `| ${t} | ${s} |`).join('\n')}\n\n- after\n\n## 7. Next\n`;
const glossary = (terms: string[]) =>
  `---\ntitle: Glossary\n---\n\n| Term | Meaning |\n|---|---|\n${terms.map((t) => `| ${t} | the ${t} |`).join('\n')}\n`;
const none = { keptMissing: [], noStatus: [], rejectedPresent: [] };

describe('vocabularyDrift', () => {
  it('finds nothing when every kept term has a row and every row a status', () => {
    expect(
      vocabularyDrift(
        guide([
          ['actor', 'In use'],
          ['part', 'Rejected: role'],
        ]),
        glossary(['actor']),
      ),
    ).toEqual(none);
  });

  it('names a glossary term §6 has no status for', () => {
    expect(vocabularyDrift(guide([['actor', 'In use']]), glossary(['actor', 'tool'])).noStatus).toEqual(['tool']);
  });

  it('names a term §6 keeps that the glossary lacks', () => {
    expect(
      vocabularyDrift(
        guide([
          ['actor', 'In use'],
          ['cue', 'Provisional'],
        ]),
        glossary(['actor']),
      ).keptMissing,
    ).toEqual(['cue']);
  });

  it('names a rejected word the glossary has, in both lists, as the check always has', () => {
    const d = vocabularyDrift(
      guide([
        ['actor', 'In use'],
        ['part', 'Rejected, 2026-10-19: role'],
      ]),
      glossary(['actor', 'part']),
    );
    expect(d.rejectedPresent).toEqual(['part']);
    expect(d.noStatus).toEqual(['part']);
  });

  it('reports a rename both ways: the new term needs a status, the old one has no row', () => {
    expect(vocabularyDrift(guide([['cue', 'Provisional']]), glossary(['signal']))).toEqual({
      keptMissing: ['cue'],
      noStatus: ['signal'],
      rejectedPresent: [],
    });
  });

  it('reads only §6, not a table in another section', () => {
    expect(vocabularyDrift(guide([['actor', 'In use']]), glossary(['actor'])).keptMissing).toEqual([]);
  });
});

// Task 3.1: the cases that must stay the same. The comparison the vocabulary test made inline on main, before this
// change, copied here word for word, against vocabularyDrift on generated §6 tables and glossaries.
function oldComparison(guideText: string, glossaryText: string) {
  const vocab = table(section(guideText, '6.'));
  const isRejected = (status: string) => /^rejected\b/i.test(status);
  const kept = vocab.rows.filter((r) => !isRejected(r[1])).map((r) => r[0]);
  const rejected = vocab.rows.filter((r) => isRejected(r[1])).map((r) => r[0]);
  const terms = table(glossaryText).rows.map((r) => r[0]);
  return {
    keptMissing: kept.filter((t) => !terms.includes(t)),
    noStatus: terms.filter((t) => !kept.includes(t)),
    rejectedPresent: terms.filter((t) => rejected.includes(t)),
  };
}

describe('vocabularyDrift agrees with the comparison the check made before the pin', () => {
  it('on the real brand guide and the glossary the sync fetched', () => {
    const manifest = JSON.parse(readFileSync('src/generated/troupe-docs.json', 'utf8'));
    const g = readFileSync('docs/brand-guide.md', 'utf8');
    const text = readFileSync(manifest.glossary, 'utf8');
    expect(vocabularyDrift(g, text)).toEqual(oldComparison(g, text));
  });

  it('on 500 generated tables and glossaries', () => {
    let seed = 12345;
    const rand = (n: number) => {
      seed = (seed * 1103515245 + 12345) % 2 ** 31;
      return seed % n;
    };
    const words = ['actor', 'role', 'cue', 'part', 'tool', 'flow', 'step', 'house rules', 'the house', 'rep'];
    const statuses = ['In use', 'Rejected: no', 'rejected', 'Reserved', 'Provisional, 2026-10-11', 'Rejected, 2026'];
    for (let i = 0; i < 500; i++) {
      const rows: [string, string][] = words.filter(() => rand(2)).map((w) => [w, statuses[rand(statuses.length)]]);
      const terms = words.filter(() => rand(2));
      const g = guide(rows.length ? rows : [['actor', 'In use']]);
      const gl = glossary(terms.length ? terms : ['actor']);
      expect(vocabularyDrift(g, gl), `case ${i}`).toEqual(oldComparison(g, gl));
    }
  });
});

describe('parsePin', () => {
  const id = 'a'.repeat(40);
  const problem = (text: string | undefined) => {
    const r = parsePin(text);
    return 'problem' in r ? r.problem : '';
  };

  it('accepts one field, ref, holding a full lower-case commit id', () => {
    expect(parsePin(pinText(id))).toEqual({ ref: id });
  });

  it.each([
    ['a missing file', undefined, 'is missing'],
    ['invalid JSON', '{ref: x}', 'not valid JSON'],
    ['an array', '[]', 'must be a JSON object'],
    ['null', 'null', 'must be a JSON object'],
    ['a string', `"${id}"`, 'must be a JSON object'],
    ['no ref', '{}', 'has no ref'],
    ['another field', JSON.stringify({ ref: id, note: 'x' }), 'fields other than ref: note'],
    ['main', JSON.stringify({ ref: 'main' }), 'got "main"'],
    ['a tag', JSON.stringify({ ref: 'troupe-run-v0.5.0' }), 'got "troupe-run-v0.5.0"'],
    ['a short id', JSON.stringify({ ref: 'abc1234' }), 'got "abc1234"'],
    ['upper-case hex', JSON.stringify({ ref: 'A'.repeat(40) }), `got "${'A'.repeat(40)}"`],
    ['41 characters', JSON.stringify({ ref: 'a'.repeat(41) }), 'full commit id'],
    ['a number', JSON.stringify({ ref: 1 }), 'got 1'],
  ])('refuses %s, naming the file and the fix', (_, text, says) => {
    const p = problem(text);
    expect(p).toContain(says);
    expect(p.startsWith(`${PIN_FILE}: `)).toBe(true);
    expect(p).toContain('npm run vocabulary:pin');
  });
});

describe('mainFromLsRemote', () => {
  const id = 'b'.repeat(40);
  it("reads main's id from one line", () => expect(mainFromLsRemote(`${id}\trefs/heads/main\n`)).toBe(id));
  it.each([
    ['no output', ''],
    ['another ref', `${id}\trefs/heads/other\n`],
    ['two lines', `${id}\trefs/heads/main\n${id}\trefs/heads/main\n`],
    ['a short id', `abc123\trefs/heads/main\n`],
    ['no tab', `${id} refs/heads/main\n`],
  ])('refuses %s', (_, out) => expect(() => mainFromLsRemote(out)).toThrow());
});

describe('the drift issue', () => {
  const drift = { keptMissing: ['cue'], noStatus: ['signal', 'tool'], rejectedPresent: [] };
  type Issue = {
    number: number;
    title: string;
    createdAt: string;
    state: string;
    url: string;
    author: { login: string };
    body?: string;
    comments?: { body: string }[];
  };
  const issue = (over: Partial<Issue> = {}): Issue => ({
    number: 7,
    title: DRIFT_TITLE,
    createdAt: '2026-12-08T00:00:00Z',
    state: 'OPEN',
    url: 'https://github.com/troupe-run/website/issues/7',
    author: { login: WORKFLOW_AUTHOR },
    ...over,
  });

  it('matches only open issues with the exact title, opened by the workflow, oldest first', () => {
    const older = issue({ number: 3, createdAt: '2026-12-01T00:00:00Z' });
    expect(
      matchDriftIssues([
        issue(),
        older,
        issue({ number: 4, title: `${DRIFT_TITLE}!` }),
        issue({ number: 5, author: { login: 'someone' } }),
        issue({ number: 6, state: 'CLOSED' }),
      ]).map((i) => i.number),
    ).toEqual([3, 7]);
  });

  it('opens an issue for drift when none is open', () => expect(decideDrift({ drift })).toEqual({ action: 'open' }));
  it('does nothing when there is no drift and no issue', () =>
    expect(decideDrift({ drift: none })).toEqual({ action: 'none' }));
  it('closes the open issue when the drift is fixed', () =>
    expect(decideDrift({ drift: none, openIssue: issue({ body: marker(drift) }) })).toEqual({ action: 'close' }));

  it('leaves the issue alone when the drift is what it last reported, in any order', () => {
    const body = marker({ keptMissing: ['cue'], noStatus: ['tool', 'signal'], rejectedPresent: [] });
    expect(decideDrift({ drift, openIssue: issue({ body }) })).toEqual({ action: 'none' });
  });

  it('comments when the drift differs from what the newest marked comment reported', () => {
    const openIssue = issue({
      body: marker(drift),
      comments: [{ body: marker({ ...drift, noStatus: ['tool'] }) }, { body: 'a person says hello' }],
    });
    expect(lastReported(openIssue)).toEqual({ ...drift, noStatus: ['tool'] });
    expect(decideDrift({ drift, openIssue })).toEqual({ action: 'comment' });
  });

  it('comments when the open issue has no marker it can read', () => {
    expect(decideDrift({ drift, openIssue: issue({ body: 'edited by hand' }) })).toEqual({ action: 'comment' });
    expect(decideDrift({ drift, openIssue: issue({ body: '<!-- vocabulary-drift: {bad} -->' }) })).toEqual({
      action: 'comment',
    });
    for (const body of [
      '<!-- vocabulary-drift: {} -->',
      '<!-- vocabulary-drift: {"keptMissing":[],"noStatus":"tool","rejectedPresent":[]} -->',
      '<!-- vocabulary-drift: {"keptMissing":[1],"noStatus":[],"rejectedPresent":[]} -->',
    ]) {
      expect(lastReported({ body }), body).toBeNull();
      expect(decideDrift({ drift, openIssue: issue({ body }) }), body).toEqual({ action: 'comment' });
    }
  });

  it('hands the board job the issue it opened or commented on, and nothing otherwise', () => {
    expect(driftBoardUrl({ action: 'open', openedUrl: 'https://x/1' })).toBe('https://x/1');
    expect(driftBoardUrl({ action: 'comment', openIssue: issue() })).toBe(issue().url);
    expect(driftBoardUrl({ action: 'close', openIssue: issue() })).toBe('');
    expect(driftBoardUrl({ action: 'none', openIssue: issue() })).toBe('');
  });

  it('says each term and its direction, both commits, the fix and the run, and records what it reported', () => {
    const main = 'c'.repeat(40);
    const pin = 'd'.repeat(40);
    const body = formatDrift({ drift, main, pin, runUrl: 'https://run/1' });
    expect(body).toMatch(/with no status in §6[^\n]*\n- signal\n- tool/);
    expect(body).toMatch(/with no glossary row[^\n]*\n- cue/);
    expect(body).not.toContain('Rejected in §6');
    expect(body).toContain(`https://github.com/troupe-run/troupe/commit/${main}`);
    expect(body).toContain(`https://github.com/troupe-run/troupe/commit/${pin}`);
    expect(body).toContain('npm run vocabulary:pin');
    expect(body).toContain('https://run/1');
    expect(lastReported({ body })).toEqual(drift);
  });
});
