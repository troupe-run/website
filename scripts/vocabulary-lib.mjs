// troupe's product vocabulary, checked against the brand guide (spec: vocabulary; pin-troupe-glossary design). The
// glossary in troupe holds each term's meaning and the brand guide's §6 each term's status. The vocabulary check reads
// the glossary at the commit troupe-glossary.json pins; the daily drift job (scripts/vocabulary-drift.mjs) reads it on
// troupe's main. Both compare with `vocabularyDrift`, so they can't disagree about what drift is. Everything here is
// pure, so it's tested without git, GitHub or the network.

// ---- Markdown readers (also used by the unit tests, through tests/unit/support/markdown.ts) ----

/**
 * The text of a `## ` section whose heading starts with `prefix`, up to the next `## ` heading.
 * @param {string} text
 * @param {string} prefix
 */
export function section(text, prefix) {
  const start = text.indexOf(`\n## ${prefix}`);
  if (start < 0) throw new Error(`no section "## ${prefix}"`);
  const end = text.indexOf('\n## ', start + 1);
  return text.slice(start, end < 0 ? undefined : end);
}

/**
 * The first Markdown table in `text`: its header cells and its rows. Backticks are stripped from cells.
 * @param {string} text
 * @returns {{ header: string[], rows: string[][] }}
 */
export function table(text) {
  const lines = text.split('\n');
  const first = lines.findIndex((l) => l.trimStart().startsWith('|'));
  if (first < 0) throw new Error('no table');
  const block = [];
  for (const l of lines.slice(first)) {
    if (!l.trimStart().startsWith('|')) break;
    block.push(l);
  }
  const cells = (/** @type {string} */ l) =>
    l
      .trim()
      .replace(/^\||\|$/g, '')
      .split('|')
      .map((c) => c.trim().replace(/`/g, ''));
  return { header: cells(block[0]), rows: block.slice(2).map(cells) };
}

// ---- The comparison ----

export const isRejected = (/** @type {string} */ status) => /^rejected\b/i.test(status);

/** The brand guide's §6 vocabulary table. */
export const vocabulary = (/** @type {string} */ guideText) => table(section(guideText, '6.'));

/** The terms of a glossary, in its order. */
export const glossaryTerms = (/** @type {string} */ glossaryText) => table(glossaryText).rows.map((r) => r[0]);

/**
 * What differs between the brand guide's §6 and a glossary: each list empty when they agree.
 * - `keptMissing`: kept in §6 (any status but rejected), with no glossary row.
 * - `noStatus`: a glossary row with no kept status in §6 (a rejected word in the glossary is here too).
 * - `rejectedPresent`: rejected in §6, yet the glossary has a row.
 * @param {string} guideText
 * @param {string} glossaryText
 */
export function vocabularyDrift(guideText, glossaryText) {
  const rows = vocabulary(guideText).rows;
  const kept = rows.filter((r) => !isRejected(r[1])).map((r) => r[0]);
  const rejected = rows.filter((r) => isRejected(r[1])).map((r) => r[0]);
  const glossary = glossaryTerms(glossaryText);
  return {
    keptMissing: kept.filter((t) => !glossary.includes(t)),
    noStatus: glossary.filter((t) => !kept.includes(t)),
    rejectedPresent: glossary.filter((t) => rejected.includes(t)),
  };
}

/** @param {ReturnType<typeof vocabularyDrift>} drift */
export const hasDrift = (drift) => drift.keptMissing.length + drift.noStatus.length + drift.rejectedPresent.length > 0;

// ---- The pin (design D1, D5) ----

export const PIN_FILE = 'troupe-glossary.json';
export const PIN_COMMAND = 'npm run vocabulary:pin';
const FULL_ID = /^[0-9a-f]{40}$/;

/**
 * The pinned commit from the pin file's text (`undefined` when the file is missing), or what's wrong with it. A
 * malformed pin is an error, never a fall-through to main.
 * @param {string | undefined} text
 * @returns {{ ref: string } | { ref?: string, problem: string }}
 */
export function parsePin(text) {
  const fix = `Fix: run ${PIN_COMMAND}, which sets it to troupe-run/troupe's current main.`;
  const bad = (/** @type {string} */ why, /** @type {string} */ ref) => ({
    ...(ref === undefined ? {} : { ref }),
    problem: `${PIN_FILE}: ${why}. ${fix}`,
  });
  if (text === undefined)
    return bad('is missing; it names the troupe commit whose glossary the check reads', undefined);
  let value;
  try {
    value = JSON.parse(text);
  } catch {
    return bad('is not valid JSON; it holds one object, { "ref": "<full commit id>" }', undefined);
  }
  if (value === null || typeof value !== 'object' || Array.isArray(value))
    return bad(`must be a JSON object, { "ref": "<full commit id>" }; got ${JSON.stringify(value)}`, undefined);
  const extra = Object.keys(value).filter((k) => k !== 'ref');
  if (extra.length) return bad(`has fields other than ref: ${extra.join(', ')}; remove them`, undefined);
  if (!('ref' in value)) return bad('has no ref; it holds { "ref": "<full commit id>" }', undefined);
  const { ref } = value;
  if (typeof ref !== 'string' || !FULL_ID.test(ref))
    return bad(
      `ref must be a full commit id of troupe-run/troupe (40 lower-case hexadecimal characters), not a branch, a tag ` +
        `or a short id; got ${JSON.stringify(ref)}`,
      typeof ref === 'string' ? ref : undefined,
    );
  return { ref };
}

/** The problem for a well-formed pin that names a commit the troupe source doesn't have, or one with no glossary. */
export const pinNotFound = (/** @type {string} */ ref, /** @type {string} */ why) =>
  `${PIN_FILE}: ref ${ref} ${why}. Fix: run ${PIN_COMMAND}, which sets it to troupe-run/troupe's current main.`;

/**
 * troupe's main from `git ls-remote <troupe> refs/heads/main` output, refusing anything but exactly one full id.
 * @param {string} output
 */
export function mainFromLsRemote(output) {
  const lines = output.split('\n').filter((l) => l.trim() !== '');
  const main = lines.filter((l) => /\trefs\/heads\/main$/.test(l));
  if (main.length !== 1 || lines.length !== 1)
    throw new Error(`expected one line for refs/heads/main from git ls-remote, got ${JSON.stringify(output)}`);
  const id = main[0].split('\t')[0];
  if (!FULL_ID.test(id)) throw new Error(`git ls-remote gave ${JSON.stringify(id)}, which isn't a full commit id`);
  return id;
}

/** The pin file's text for a commit. */
export const pinText = (/** @type {string} */ ref) => `${JSON.stringify({ ref }, null, 2)}\n`;

// ---- The daily drift issue (design D4) ----

export const DRIFT_TITLE = "troupe's glossary has terms the brand guide has no status for";
// How `gh issue list --json author` names the GITHUB_TOKEN's bot.
export const WORKFLOW_AUTHOR = 'app/github-actions';
const MARKER = /<!-- vocabulary-drift: (\{.*?\}) -->/;

/**
 * @typedef {{ number: number, title: string, createdAt: string, state?: string, url?: string, author?: { login: string } }} Issue
 * @typedef {{ keptMissing: string[], noStatus: string[], rejectedPresent: string[] }} Drift
 */

/**
 * Open issues that are the drift issue, oldest first: the exact title, opened by the workflow's bot.
 * @param {Issue[]} issues
 */
export function matchDriftIssues(issues) {
  return issues
    .filter((i) => i.title === DRIFT_TITLE && i.author?.login === WORKFLOW_AUTHOR && (i.state ?? 'OPEN') === 'OPEN')
    .sort((a, b) => Date.parse(a.createdAt) - Date.parse(b.createdAt));
}

/** The hidden line that records which drift a body reported, so a later run can tell whether it changed. */
export const marker = (/** @type {Drift} */ drift) =>
  `<!-- vocabulary-drift: ${JSON.stringify({
    keptMissing: drift.keptMissing,
    noStatus: drift.noStatus,
    rejectedPresent: drift.rejectedPresent,
  })} -->`;

/**
 * The drift the issue last reported: the marker in its newest comment that has one, else in its body. Null if none.
 * @param {{ body?: string, comments?: { body: string }[] }} issue
 * @returns {Drift | null}
 */
export function lastReported({ body = '', comments = [] }) {
  for (const text of [...comments.map((c) => c.body)].reverse().concat(body)) {
    const m = MARKER.exec(text);
    if (m) {
      let value;
      try {
        value = JSON.parse(m[1]);
      } catch {
        return null;
      }
      // A marker edited by hand may parse yet lack a list; it then reads as no marker, so the run comments.
      const lists = ['keptMissing', 'noStatus', 'rejectedPresent'];
      const valid = lists.every((k) => Array.isArray(value?.[k]) && value[k].every((t) => typeof t === 'string'));
      return valid ? value : null;
    }
  }
  return null;
}

const sameDrift = (/** @type {Drift} */ a, /** @type {Drift} */ b) =>
  ['keptMissing', 'noStatus', 'rejectedPresent'].every(
    (k) => JSON.stringify([...a[k]].sort()) === JSON.stringify([...b[k]].sort()),
  );

/**
 * What to do with the drift issue. Drift opens one, or comments when it differs from what the open one last reported;
 * agreement closes an open one; anything else does nothing.
 * @param {{ drift: Drift, openIssue?: Issue & { body?: string, comments?: { body: string }[] } }} input
 * @returns {{ action: 'open' | 'comment' | 'close' | 'none' }}
 */
export function decideDrift({ drift, openIssue }) {
  if (!hasDrift(drift)) return { action: openIssue ? 'close' : 'none' };
  if (!openIssue) return { action: 'open' };
  const last = lastReported(openIssue);
  return { action: last && sameDrift(last, drift) ? 'none' : 'comment' };
}

/**
 * The issue the board job adds to the board: the one this run opened or commented on; empty otherwise.
 * @param {{ action: string, openedUrl?: string, openIssue?: Issue }} input
 */
export function driftBoardUrl({ action, openedUrl = '', openIssue }) {
  if (action === 'open') return openedUrl;
  if (action === 'comment') return openIssue?.url ?? '';
  return '';
}

/**
 * The drift issue's body or comment: each term with its direction, the commits, and how to fix it.
 * @param {{ drift: Drift, main: string | null, pin: string | undefined, runUrl: string }} input
 */
export function formatDrift({ drift, main, pin, runUrl }) {
  const list = (/** @type {string[]} */ terms, /** @type {string} */ what) =>
    terms.length ? [`**${what}:**`, ...terms.map((t) => `- ${t}`), ''] : [];
  const commit = (/** @type {string | null | undefined} */ id) =>
    id ? `[\`${id.slice(0, 12)}\`](https://github.com/troupe-run/troupe/commit/${id})` : '(unknown)';
  return [
    `troupe's glossary on main (${commit(main)}) and the brand guide's §6 disagree. Website's vocabulary check ` +
      `reads the glossary at the commit \`${PIN_FILE}\` pins (${commit(pin)}), so this doesn't fail unrelated pull ` +
      'requests.',
    '',
    ...list(drift.noStatus, 'In the glossary, with no status in §6 (give each a status)'),
    ...list(drift.keptMissing, 'Kept in §6, with no glossary row (reject it in §6, or remove it if it was renamed)'),
    ...list(drift.rejectedPresent, 'Rejected in §6, yet in the glossary (troupe should drop the row, or §6 keep it)'),
    `**Fix**, in one website commit: run \`${PIN_COMMAND}\`, then make §6 agree with the lists above. The vocabulary ` +
      'check then passes, and the next daily run closes this issue.',
    '',
    `Run: ${runUrl}`,
    '',
    marker(drift),
  ].join('\n');
}
