// The daily vocabulary drift check (vocabulary-daily.yml; spec: vocabulary; pin-troupe-glossary design D4). Run after
// `npm run docs:sync`, it compares the brand guide's §6 with troupe's glossary on troupe's main, and keeps one issue:
// opened for drift, commented on when the drift changes, closed when it's fixed. When it opens or comments on the
// issue, it hands the issue's URL to the workflow's board job as the `issue-url` output. Drift leaves the run green
// (the issue is the signal); a check that can't run, or can't update the issue, fails it. Outside GitHub Actions it
// only prints what it would do. The decisions are in vocabulary-lib.mjs; this file reads files and runs gh.
import { spawnSync } from 'node:child_process';
import { appendFileSync, existsSync, readFileSync } from 'node:fs';
import {
  DRIFT_TITLE,
  decideDrift,
  driftBoardUrl,
  formatDrift,
  hasDrift,
  matchDriftIssues,
  vocabularyDrift,
} from './vocabulary-lib.mjs';

const MANIFEST = 'src/generated/troupe-docs.json';
const { GITHUB_ACTIONS, GITHUB_OUTPUT, GITHUB_STEP_SUMMARY, GITHUB_SERVER_URL, GITHUB_REPOSITORY, GITHUB_RUN_ID } =
  process.env;
const runUrl = GITHUB_RUN_ID
  ? `${GITHUB_SERVER_URL}/${GITHUB_REPOSITORY}/actions/runs/${GITHUB_RUN_ID}`
  : '(local run)';

const gh = (...args) => {
  const r = spawnSync('gh', args, { encoding: 'utf8' });
  if (r.status !== 0) throw new Error(`gh ${args[0]} ${args[1]} failed: ${r.stderr.trim()}`);
  return r.stdout;
};

function act(decision, openIssue, body, drift) {
  if (decision.action === 'open') {
    const url = gh('issue', 'create', '--title', DRIFT_TITLE, '--body', body).trim();
    console.log(`Opened ${url}`);
    return url;
  }
  if (decision.action === 'comment') {
    gh('issue', 'comment', String(openIssue.number), '--body', body);
    console.log(`Commented on #${openIssue.number}`);
  }
  if (decision.action === 'close') {
    const comment = `The brand guide's §6 and troupe's glossary on main agree again: ${runUrl}`;
    gh('issue', 'close', String(openIssue.number), '--comment', comment);
    console.log(`Closed #${openIssue.number}`);
  }
  if (decision.action === 'none')
    console.log(hasDrift(drift) ? 'Drift issue: already reports this drift' : 'Drift issue: nothing to do');
  return '';
}

/** The open drift issue, with its body and comments, or undefined. */
function openDriftIssue() {
  // List every open issue and filter in code: `--author` and `--search` go through GitHub's search, which can miss an
  // issue an Action opened minutes before (as scripts/linkcheck-external.mjs found).
  const listed = JSON.parse(
    gh('issue', 'list', '--state', 'open', '--limit', '1000', '--json', 'number,title,author,createdAt,state,url'),
  );
  const [issue, ...more] = matchDriftIssues(listed);
  if (more.length)
    console.warn(`! ${more.length + 1} open "${DRIFT_TITLE}" issues; using #${issue.number}, the oldest`);
  if (!issue) return undefined;
  return { ...issue, ...JSON.parse(gh('issue', 'view', String(issue.number), '--json', 'body,comments')) };
}

let failed = false;
try {
  if (!existsSync(MANIFEST)) throw new Error(`${MANIFEST} is missing: run npm run docs:sync first`);
  const manifest = JSON.parse(readFileSync(MANIFEST, 'utf8'));
  const drift = vocabularyDrift(readFileSync('docs/brand-guide.md', 'utf8'), readFileSync(manifest.glossary, 'utf8'));
  const body = formatDrift({ drift, main: manifest.troupeMain, pin: manifest.glossaryPin?.ref, runUrl });
  if (hasDrift(drift)) {
    console.log(`::warning::troupe's glossary on main has drifted from the brand guide's §6\n${body}`);
  } else console.log(`✓ the brand guide's §6 and troupe's glossary on main (${manifest.troupeMain}) agree`);
  if (GITHUB_STEP_SUMMARY)
    appendFileSync(GITHUB_STEP_SUMMARY, `## Vocabulary drift\n\n${hasDrift(drift) ? body : 'None.'}\n`);
  if (GITHUB_ACTIONS) {
    const openIssue = openDriftIssue();
    const decision = decideDrift({ drift, openIssue });
    const openedUrl = act(decision, openIssue, body, drift);
    // The board job (vocabulary-daily.yml) adds this issue to the roadmap board. It runs only when this is set.
    const issueUrl = driftBoardUrl({ action: decision.action, openedUrl, openIssue });
    if (issueUrl && GITHUB_OUTPUT) appendFileSync(GITHUB_OUTPUT, `issue-url=${issueUrl}\n`);
  } else {
    const { action } = decideDrift({ drift });
    console.log(`Not in GitHub Actions: the drift issue would get "${action}" (assuming none is open)`);
  }
} catch (e) {
  failed = true;
  console.error(`✗ the vocabulary drift check failed: ${e.message}`);
}
process.exit(failed ? 1 : 0);
