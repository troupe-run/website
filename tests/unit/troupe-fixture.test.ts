import { describe, it, expect } from 'vitest';
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import {
  MILESTONES_FIXTURE,
  makeFixtureRepo,
  withFixtureMilestones,
  withFixtureRepo,
} from '../../scripts/troupe-fixture.mjs';

// The fixture troupe the fixture build runs against (spec: quality-check; design D9).
const git = (path: string, ...args: string[]) => execFileSync('git', args, { cwd: path, encoding: 'utf8' }).trim();

describe('the fixture troupe', () => {
  it('has three bundle release tags, two core tags, three protocol tags of two majors, commits after the last ones, and no remote', () => {
    const repo = makeFixtureRepo();
    try {
      expect(git(repo.path, 'tag', '--list').split('\n')).toEqual([
        'protocol-v0.1.0',
        'protocol-v0.2.0',
        'protocol-v1.0.0',
        'troupe-run-v0.1.0',
        'troupe-run-v0.1.1',
        'troupe-run-v0.2.0',
        'troupe-v0.1.0',
        'troupe-v0.3.0',
      ]);
      expect(Number(git(repo.path, 'rev-list', '--count', 'troupe-run-v0.2.0..main'))).toBeGreaterThan(0);
      expect(Number(git(repo.path, 'rev-list', '--count', 'protocol-v1.0.0..main'))).toBeGreaterThan(0);
      expect(git(repo.path, 'diff', '--stat', 'protocol-v1.0.0', 'main', '--', 'protocol/')).not.toBe('');
      expect(git(repo.path, 'remote')).toBe('');
    } finally {
      repo.remove();
    }
  });

  it("tags core higher than the bundle, on an earlier bundle release's commit, so reading core's tag would publish other versions (design D3)", () => {
    const repo = makeFixtureRepo();
    try {
      const commit = (ref: string) => git(repo.path, 'rev-parse', `${ref}^{commit}`);
      expect(commit('troupe-v0.3.0')).toBe(commit('troupe-run-v0.1.1'));
      expect(commit('troupe-v0.3.0')).not.toBe(commit('troupe-run-v0.2.0'));
      expect(git(repo.path, 'tag', '--list', 'troupe-v*', '--points-at', 'troupe-run-v0.2.0')).toBe('');
    } finally {
      repo.remove();
    }
  });

  it('tags one commit with both a docs release and a protocol release, holding both docs/ and protocol/', () => {
    const repo = makeFixtureRepo();
    try {
      const show = (ref: string, path: string) => git(repo.path, 'show', `${ref}:${path}`);
      expect(show('troupe-run-v0.1.0', 'protocol/schemas/pinned.schema.json')).toContain('protocol-v0.1.0');
      expect(git(repo.path, 'ls-tree', '-r', '--name-only', 'troupe-run-v0.1.0', '--', 'docs/')).not.toBe('');
      expect(git(repo.path, 'rev-parse', 'troupe-run-v0.1.0^{commit}')).toBe(
        git(repo.path, 'rev-parse', 'protocol-v0.1.0^{commit}'),
      );
    } finally {
      repo.remove();
    }
  });

  it('commits a step with only docs/ or only protocol/ and keeps the other from the step before', () => {
    const dir = mkdtempSync(join(tmpdir(), 'fixture-steps-'));
    try {
      const put = (path: string, text: string) => {
        mkdirSync(dirname(join(dir, path)), { recursive: true });
        writeFileSync(join(dir, path), text);
      };
      put('1-troupe-run-v0.1.0+protocol-v0.1.0/docs/programme/a.md', 'one');
      put('1-troupe-run-v0.1.0+protocol-v0.1.0/protocol/schemas/a.schema.json', '{}');
      put('2-troupe-run-v0.2.0/docs/programme/a.md', 'two');
      put('3-main/protocol/schemas/a.schema.json', '{"main": true}');
      const repo = makeFixtureRepo(dir);
      try {
        const show = (ref: string, path: string) => git(repo.path, 'show', `${ref}:${path}`);
        expect(show('troupe-run-v0.2.0', 'protocol/schemas/a.schema.json')).toBe('{}');
        expect(show('main', 'docs/programme/a.md')).toBe('two');
        expect(show('main', 'protocol/schemas/a.schema.json')).toBe('{"main": true}');
        expect(git(repo.path, 'tag', '--list', '--points-at', 'HEAD~2').split('\n')).toEqual([
          'protocol-v0.1.0',
          'troupe-run-v0.1.0',
        ]);
      } finally {
        repo.remove();
      }
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  // A detached `git maintenance` still deleting files in the folder made `rmSync` on Linux stop early and report
  // success, leaving the folder behind (#208; design fixture-no-auto-maintenance D3). The fixture is made in a child
  // process because `ENV` is read when the module is imported, and the environment gives maintenance work to do, as a
  // larger repository would.
  it('starts no background git maintenance, even when the environment would give it work', () => {
    const dir = mkdtempSync(join(tmpdir(), 'fixture-trace-'));
    try {
      const trace = join(dir, 'trace.json');
      const module = new URL('../../scripts/troupe-fixture.mjs', import.meta.url).href;
      const path = execFileSync(
        process.execPath,
        [
          '--input-type=module',
          '-e',
          `const { makeFixtureRepo } = await import(${JSON.stringify(module)});
           const repo = makeFixtureRepo();
           process.stdout.write(repo.path);`,
        ],
        {
          encoding: 'utf8',
          env: {
            ...process.env,
            GIT_TRACE2_EVENT: trace,
            GIT_CONFIG_COUNT: '2',
            GIT_CONFIG_KEY_0: 'maintenance.loose-objects.enabled',
            GIT_CONFIG_VALUE_0: 'true',
            GIT_CONFIG_KEY_1: 'maintenance.loose-objects.auto',
            GIT_CONFIG_VALUE_1: '1',
          },
        },
      );
      try {
        const commands = readFileSync(trace, 'utf8')
          .split('\n')
          .filter(Boolean)
          .map((line) => JSON.parse(line) as { event: string; argv?: string[] })
          .filter((event) => event.event === 'start')
          .map((event) => (event.argv ?? []).slice(1).join(' '));
        expect(commands).toContain('commit --quiet -m 4-main');
        expect(commands.filter((command) => command.startsWith('maintenance'))).toEqual([]);
        expect(git(path, 'config', '--get', 'maintenance.auto')).toBe('false');
      } finally {
        rmSync(path, { recursive: true, force: true });
      }
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it('is deleted after the build, when it passes', () => {
    const path = withFixtureRepo((p: string) => p);
    expect(existsSync(path)).toBe(false);
  });

  it('is deleted after the build, when it fails', () => {
    let seen = '';
    expect(() =>
      withFixtureRepo((p: string) => {
        seen = p;
        throw new Error('build failed');
      }),
    ).toThrow('build failed');
    expect(seen).not.toBe('');
    expect(existsSync(seen)).toBe(false);
  });
});

// The fixture milestones the fixture build reads instead of troupe-run/infrastructure's (spec: quality-check, roadmap;
// design D9).
describe('the fixture milestones', () => {
  it('are a folder shaped like an infrastructure checkout, holding tests/fixtures/milestones.json as tofu/milestones.json', () => {
    const text = withFixtureMilestones((p: string) => readFileSync(join(p, 'tofu', 'milestones.json'), 'utf8'));
    expect(text).toBe(readFileSync(MILESTONES_FIXTURE, 'utf8'));
  });

  it('are deleted after the build, when it passes and when it fails', () => {
    const path = withFixtureMilestones((p: string) => p);
    expect(existsSync(path)).toBe(false);
    let seen = '';
    expect(() =>
      withFixtureMilestones((p: string) => {
        seen = p;
        throw new Error('build failed');
      }),
    ).toThrow('build failed');
    expect(existsSync(seen)).toBe(false);
  });
});
