import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { parse } from 'yaml';

// The daily vocabulary drift check's shape (spec: vocabulary, "A daily check reports glossary drift in one issue";
// pin-troupe-glossary design D4). Its board job is built as links-weekly.yml's is (troupe-run/website#18): the key that
// can write the board is never readable where `npm ci` and the sync run. That GitHub grants the environment on main
// only, and that the card appears, are proved by real runs, not here.
type Step = { id?: string; uses?: string; run?: string; with?: Record<string, unknown>; env?: Record<string, string> };
type Job = {
  needs?: string | string[];
  if?: string;
  environment?: unknown;
  permissions?: unknown;
  outputs?: Record<string, string>;
  steps?: Step[];
};
type Workflow = { on: Record<string, unknown>; permissions?: unknown; jobs: Record<string, Job> };

const workflow: Workflow = parse(readFileSync('.github/workflows/vocabulary-daily.yml', 'utf8'));
const { drift, board } = workflow.jobs;
const steps = (job: Job) => job.steps ?? [];
const check = steps(drift).find((s) => s.run === 'node scripts/vocabulary-drift.mjs');

describe('vocabulary-daily.yml: triggers', () => {
  it('runs daily and by hand, never on pull requests or pushes', () => {
    expect(Object.keys(workflow.on).sort()).toEqual(['schedule', 'workflow_dispatch']);
    expect(workflow.on.schedule).toEqual([{ cron: expect.stringMatching(/^\d+ \d+ \* \* \*$/) }]);
  });

  it('grants nothing at the workflow level', () => expect(workflow.permissions).toEqual({}));

  it('no run step expands an expression, so outputs reach the shell only through env', () => {
    for (const job of Object.values(workflow.jobs))
      for (const step of steps(job)) expect(step.run ?? '').not.toContain('${{');
  });
});

describe('vocabulary-daily.yml: the drift job', () => {
  it('fetches troupe with the docs sync, then runs the drift check', () => {
    const runs = steps(drift)
      .map((s) => s.run)
      .filter(Boolean);
    expect(runs).toEqual(['npm ci', 'npm run docs:sync', 'node scripts/vocabulary-drift.mjs']);
  });

  it("gives the check the job's token through env, and maps outputs.issue-url from it", () => {
    expect(check?.env).toEqual({ GH_TOKEN: '${{ github.token }}' });
    expect(drift.outputs).toEqual({ 'issue-url': `\${{ steps.${check?.id}.outputs.issue-url }}` });
  });

  it('has contents: read and issues: write, and no environment', () => {
    expect(drift.permissions).toEqual({ contents: 'read', issues: 'write' });
    expect(drift.environment).toBeUndefined();
    expect(JSON.stringify(drift)).not.toContain('BOARD_APP_PRIVATE_KEY');
  });
});

describe('vocabulary-daily.yml: the board job', () => {
  it('needs drift and runs only when drift handed over an issue URL and the run was not cancelled', () => {
    expect(Object.keys(workflow.jobs).sort()).toEqual(['board', 'drift']);
    expect([board.needs].flat()).toEqual(['drift']);
    expect(board.if?.replace(/\s+/g, ' ')).toBe("${{ !cancelled() && needs.drift.outputs.issue-url != '' }}");
  });

  it('uses the board environment, with an empty permissions map, and no checkout, setup or npm step', () => {
    expect(board.environment).toBe('board');
    expect(board.permissions).toEqual({});
    for (const step of steps(board)) {
      expect(step.uses ?? '').not.toMatch(/^actions\/(checkout|setup-)/);
      expect(step.run ?? '').not.toMatch(/\bnpm\b|\bnpx\b|\bnode\b/);
    }
  });

  it("mints the board App's token asking only for organisation projects: write", () => {
    const token = steps(board).find((s) => s.uses?.startsWith('actions/create-github-app-token@'));
    expect(token?.with).toEqual({
      'client-id': '${{ vars.BOARD_APP_CLIENT_ID }}',
      'private-key': '${{ secrets.BOARD_APP_PRIVATE_KEY }}',
      owner: 'troupe-run',
      'permission-organization-projects': 'write',
    });
  });

  it("checks the issue URL's shape before adding it to project 1, reading both through env", () => {
    const token = steps(board).find((s) => s.uses?.startsWith('actions/create-github-app-token@'));
    const add = steps(board).find((s) => s.run?.includes('gh project item-add'));
    expect(add?.env).toEqual({
      GH_TOKEN: `\${{ steps.${token?.id}.outputs.token }}`,
      ISSUE_URL: '${{ needs.drift.outputs.issue-url }}',
    });
    expect(add?.run).toContain('^https://github\\.com/troupe-run/website/issues/[0-9]+$');
    expect(add!.run!.indexOf('troupe-run/website/issues')).toBeLessThan(add!.run!.indexOf('gh project item-add'));
  });
});
