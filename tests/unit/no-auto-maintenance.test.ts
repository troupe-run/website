import { describe, it, expect, afterEach } from 'vitest';
import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { openSource } from '../../scripts/troupe-docs-lib.mjs';
import { readMilestones } from '../../scripts/roadmap-lib.mjs';
import { makeRepo, page } from './support/git-repo';
import { withoutAutoMaintenance } from './support/no-auto-maintenance';

// No git a unit test runs starts background maintenance, so deleting a repository a test made, inited, cloned or
// fetched into never races a writer (spec: quality-check; design cache-tests-no-auto-maintenance D3; #209).
const cleanup: (() => void)[] = [];
afterEach(() => cleanup.splice(0).forEach((f) => f()));
function tempDir(): string {
  const d = mkdtempSync(join(tmpdir(), 'no-maintenance-'));
  cleanup.push(() => rmSync(d, { recursive: true, force: true }));
  return d;
}

describe('withoutAutoMaintenance', () => {
  it('adds maintenance.auto=false as the first setting when the environment sets none', () => {
    expect(withoutAutoMaintenance({ PATH: '/bin' })).toEqual({
      PATH: '/bin',
      GIT_CONFIG_COUNT: '1',
      GIT_CONFIG_KEY_0: 'maintenance.auto',
      GIT_CONFIG_VALUE_0: 'false',
    });
  });

  it("appends to the environment's own settings, and leaves the environment it's given alone", () => {
    const env = {
      GIT_CONFIG_COUNT: '2',
      GIT_CONFIG_KEY_0: 'a.b',
      GIT_CONFIG_VALUE_0: '1',
      GIT_CONFIG_KEY_1: 'c.d',
      GIT_CONFIG_VALUE_1: '2',
    };
    expect(withoutAutoMaintenance(env)).toEqual({
      ...env,
      GIT_CONFIG_COUNT: '3',
      GIT_CONFIG_KEY_2: 'maintenance.auto',
      GIT_CONFIG_VALUE_2: 'false',
    });
    expect(env.GIT_CONFIG_COUNT).toBe('2');
  });

  it.each(['', '-1', 'two', '1.5'])('refuses a GIT_CONFIG_COUNT of %j, naming it', (count) => {
    expect(() => withoutAutoMaintenance({ GIT_CONFIG_COUNT: count })).toThrow(/GIT_CONFIG_COUNT/);
  });
});

// Runs `open` with git's trace on and returns the command each git process ran, as `fetch --quiet ...`. Each git
// writes its trace before it returns, and with no detached child the file is complete once `open` returns.
function traced(open: () => void): string[] {
  const trace = join(tempDir(), 'trace.json');
  const before = process.env.GIT_TRACE2_EVENT;
  process.env.GIT_TRACE2_EVENT = trace;
  try {
    open();
  } finally {
    if (before === undefined) delete process.env.GIT_TRACE2_EVENT;
    else process.env.GIT_TRACE2_EVENT = before;
  }
  return readFileSync(trace, 'utf8')
    .split('\n')
    .filter(Boolean)
    .map((line) => JSON.parse(line) as { event: string; argv?: string[] })
    .filter((event) => event.event === 'start')
    .map((event) => (event.argv ?? []).slice(1).join(' '));
}

describe('a unit test fetching into a cache it then deletes', () => {
  const sources = [
    [
      'the docs source',
      'troupe.git',
      { 'docs/programme/a.md': page('A') },
      (cacheDir: string, remote: string) => openSource({}, { cacheDir, remote }),
    ],
    [
      'the roadmap source',
      'infrastructure.git',
      { 'tofu/milestones.json': '{"milestones": []}' },
      (cacheDir: string, remote: string) => readMilestones({}, { cacheDir, remote }),
    ],
  ] as const;

  it.each(sources)('starts no git maintenance through %s', (_, name, files, open) => {
    const r = makeRepo();
    cleanup.push(r.remove);
    r.commit(files, '2026-01-02T03:04:05Z');
    const cacheDir = join(tempDir(), name);
    open(cacheDir, r.path);
    const commands = traced(() => open(cacheDir, r.path));
    expect(commands.some((command) => command.includes(' fetch '))).toBe(true);
    expect(commands.filter((command) => command.startsWith('maintenance'))).toEqual([]);
    rmSync(cacheDir, { recursive: true, force: true });
    expect(existsSync(cacheDir)).toBe(false);
  });
});
