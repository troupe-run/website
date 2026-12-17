import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { parse } from 'yaml';

// CI's `test` job is a required check, so it has to report on every pull request, every push to main and every commit
// the merge queue tests (spec: quality-check; troupe-run/infrastructure merge-queue design D6). Without merge_group the
// queue waits for `test` until it times out and lands nothing. `changes` decides whether `test` runs: not on a draft,
// and not on a push to main the merge queue already passed (ci-once-per-commit design D1, D5).
type Step = {
  id?: string;
  uses?: string;
  run?: string;
  if?: string;
  env?: Record<string, string>;
  with?: Record<string, unknown>;
};
type Job = {
  name?: string;
  env?: Record<string, string>;
  if?: string;
  needs?: string | string[];
  permissions?: Record<string, string>;
  outputs?: Record<string, string>;
  steps?: Step[];
};
const workflow = parse(readFileSync('.github/workflows/ci.yml', 'utf8')) as {
  on: Record<string, unknown>;
  jobs: Record<string, Job>;
};
const changes = workflow.jobs.changes;
const test = workflow.jobs.test;
const step = (id: string) => changes.steps!.find((s) => s.id === id)!;

describe('ci.yml', () => {
  it("runs on a pull request's default events and on being marked ready for review", () => {
    expect(workflow.on.pull_request).toEqual({ types: ['opened', 'synchronize', 'reopened', 'ready_for_review'] });
  });

  it('runs on a push to main, and on no other branch', () => {
    expect(workflow.on.push).toEqual({ branches: ['main'] });
  });

  it('runs on every commit the merge queue tests', () => {
    expect(Object.keys(workflow.on)).toContain('merge_group');
    expect(workflow.on.merge_group).toBeNull();
  });

  it('has two jobs: changes, which decides, and test, the required check', () => {
    expect(Object.keys(workflow.jobs)).toEqual(['changes', 'test']);
  });

  it("test's only run step is the check, scoped only by what changes answered (ci-openspec-push-scope D4)", () => {
    const runs = test.steps!.filter((s) => s.run !== undefined);
    expect(runs).toHaveLength(1);
    // Unquoted: empty runs every gate, and `--scope planning` is two words.
    expect(runs[0].run!.trim().split('\n').at(-1)!.trim()).toBe('uv run scripts/check.py --base "$BASE" $CHECK_ARGS');
    expect(runs[0].env).toMatchObject({ CHECK_ARGS: '${{ needs.changes.outputs.check-args }}' });
  });

  it("is the audit leg, judging the work against each event's base (quality-gates design D4)", () => {
    const check = test.steps!.find((s) => s.run !== undefined)!;
    expect(check.env).toMatchObject({
      QUALITY_GATES_LEG: 'true',
      MERGE_GROUP_BASE: '${{ github.event.merge_group.base_sha }}',
      BEFORE: '${{ github.event.before }}',
    });
    expect(check.run).toContain('pull_request) BASE=$(git rev-parse HEAD^1)');
  });
});

describe("ci.yml's changes job", () => {
  it("doesn't run on a merge group, so the queue's commit always runs test", () => {
    expect(changes.if).toBe("github.event_name != 'merge_group'");
  });

  it('may read Actions runs, for the merge-queue lookup, and contents, and nothing else', () => {
    expect(changes.permissions).toEqual({ contents: 'read', actions: 'read' });
  });

  it('answers test from whichever of its three answering steps ran, and check-args from the ready step alone', () => {
    // check-args is empty on a push, a draft, a merge group (changes skipped) and a failed changes: every gate runs.
    expect(changes.outputs).toEqual({
      test: '${{ steps.draft.outputs.test || steps.main.outputs.test || steps.ready.outputs.test }}',
      'check-args': '${{ steps.ready.outputs.check-args }}',
    });
  });

  it('answers test=false on a draft, with a notice saying when test runs', () => {
    const draft = step('draft');
    expect(draft.if).toBe("github.event_name == 'pull_request' && github.event.pull_request.draft");
    expect(draft.run).toContain('::notice::');
    expect(draft.run).toContain('marked ready');
    expect(draft.run).toContain('echo \'test=false\' >> "$GITHUB_OUTPUT"');
  });

  it('answers test=true on a pull request that is ready for review, and asks ci_scope.py for check-args', () => {
    const ready = step('ready');
    expect(ready.if).toBe("github.event_name == 'pull_request' && !github.event.pull_request.draft");
    expect(ready.run).toContain('echo \'test=true\' >> "$GITHUB_OUTPUT"');
    expect(ready.env).toEqual({
      GH_TOKEN: '${{ github.token }}',
      ACTION: '${{ github.event.action }}',
      BASE: '${{ github.event.pull_request.base.sha }}',
      HEAD: '${{ github.event.pull_request.head.sha }}',
      BEFORE: '${{ github.event.before }}',
    });
    // --job test: ci_paths.py counts the previous head as passed only when this job ran and passed on it.
    // Inside `if !`: a script that can't start at all (an import or usage error) warns and writes no check-args, so
    // every gate runs and changes stays green (design D3).
    expect(ready.run).toContain(
      'if ! uv run --no-config --no-project --python 3.15 scripts/ci_scope.py --repository "$GITHUB_REPOSITORY" ' +
        '--workflow ci.yml --job test --action "$ACTION" --base "$BASE" --head "$HEAD" --before "$BEFORE" ' +
        '>> "$GITHUB_OUTPUT"; then',
    );
    expect(ready.run).toMatch(/then\n\s+echo "::warning::ci_scope\.py failed, so every gate runs\."\n\s*fi/);
  });

  it('checks out with history and sets up uv on a push or a ready pull request, never on a draft', () => {
    const when =
      "github.event_name == 'push' || (github.event_name == 'pull_request' && !github.event.pull_request.draft)";
    for (const action of ['actions/checkout@', 'astral-sh/setup-uv@']) {
      const uses = changes.steps!.filter((s) => s.uses?.startsWith(action));
      expect(uses).toHaveLength(1);
      expect(uses[0].if).toBe(when);
      for (const id of ['main', 'ready']) {
        expect(changes.steps!.indexOf(uses[0])).toBeLessThan(changes.steps!.indexOf(step(id)));
      }
    }
    // ci_paths.py diffs the pull request's base...head and the previous head.
    expect(changes.steps!.find((s) => s.uses?.startsWith('actions/checkout@'))!.with).toEqual({ 'fetch-depth': 0 });
  });

  it('on a push, asks queue_passed.py about the pushed commit', () => {
    const main = step('main');
    expect(main.if).toBe("github.event_name == 'push'");
    expect(main.env).toMatchObject({ GH_TOKEN: '${{ github.token }}', SHA: '${{ github.sha }}' });
    // On the supported Python, never the runner's python3 (spec: quality-check; delivery-entry design D4).
    expect(main.run).toContain(
      'uv run --no-config --no-project --python 3.15 scripts/queue_passed.py --repository "$GITHUB_REPOSITORY" ' +
        '--sha "$SHA" >> "$GITHUB_OUTPUT"',
    );
  });
});

describe("ci.yml's test job", () => {
  it('needs changes, and runs unless changes succeeded and said test=false', () => {
    // !cancelled() keeps test running when changes was skipped (a merge group) or failed: its output is then empty.
    expect(test.needs).toBe('changes');
    expect(test.if).toBe("${{ !cancelled() && needs.changes.outputs.test != 'false' }}");
  });
});
