// External URLs the weekly link check doesn't request. This list is the only place skips are defined, and every
// entry says why it's here: a skip hides a link from the check for good, so it needs a reason someone can check.
//
// Empty from 2026-10-16 to 2026-12-21. github.com/troupe-run/troupe was skipped while that repository was private
// (design spec §10). gc.zgo.at was skipped with no recorded reason; fetching count.js answers 200 and records no visit
// (GoatCounter counts from the browser, through troupe-run.goatcounter.com/count), so it's checked.
//
// api.github.com is skipped from 2026-12-21 (#246): the docs autolink the github source's default endpoint.
//
// Entry shape: { pattern: 'regex matched against the full URL', reason: 'why it cannot be checked' }
export const EXTERNAL_SKIPS = [
  {
    pattern: '^https?://api\\.github\\.com(?:[/?#:]|$)',
    reason:
      "GitHub's REST API answers 403 to unauthenticated requests once the runner's shared IP has used up its hourly " +
      'limit (60 an hour), so a request from the weekly check cannot tell a working link from a broken one. ' +
      'It answered 200 from a desk and 403 from the 2026-12-21 run (#246).',
  },
];

/** Returns what's wrong with a skip list: entries missing a pattern or reason, or with a pattern that won't compile. */
export function skipProblems(skips) {
  const problems = [];
  skips.forEach((s, i) => {
    if (typeof s?.pattern !== 'string' || !s.pattern.trim()) problems.push(`entry ${i}: no pattern`);
    if (typeof s?.reason !== 'string' || !s.reason.trim()) problems.push(`entry ${i}: no reason`);
    try {
      new RegExp(s?.pattern);
    } catch {
      problems.push(`entry ${i}: pattern is not a valid regex`);
    }
  });
  return problems;
}
