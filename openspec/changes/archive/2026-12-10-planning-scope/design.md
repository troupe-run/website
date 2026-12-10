# Design

## Context

The guard (delivered from troupe-run/infrastructure) reads `scripts/check-paths.toml` before each commit. For staged
paths all skipped it runs nothing; for paths all skipped or in scopes it runs `scripts/check.py --scope <name>...`;
otherwise the full check. website declared no scopes because its `check.py` took no `--scope`, and the guard's
tag check (which narrows tests by scope) has no adapter for the site's JavaScript test runners.

Today the size gate measures 16 tracked files the declaration skips: 13 under `openspec/` (the main specs and
`openspec/config.yaml`), the two files under `docs/superpowers/`, and `CLAUDE.md`. It measures none under `.claude/`:
`.claude/settings.json` is delivered, so never measured, and `.claude/skills/*` are symlinks, which aren't text files
to git.

## Goals / Non-Goals

**Goals:**

- A commit that stages only files the size gate measures runs at least the size gate locally.
- A test that fails when a tracked file the size gate measures is skipped, failing on today's declaration.
- The same shape as troupe-run/infrastructure#548 and troupe's #733: the paths move into a scope no test is tagged
  with, rather than the size gate excluding them.

**Non-Goals:**

- Narrowing any other commit. Every path outside `[skip]` and `planning` still runs the full check.
- Changing CI, which ignores the declaration and always runs the full check.
- Changing the guard or the size gate; both are delivered.

## Decisions

### D1. One scope, `planning`, for every measured path the declaration skipped

`openspec/**`, `docs/superpowers/**` and `CLAUDE.md` move from `[skip]` to `[scopes.planning]`. They're the files
CLAUDE.md already calls "planning files", and a commit of them needs the same gates, so one scope, not three.
Infrastructure and troupe name theirs `openspec` because `openspec/**` is all they move; here the scope holds more than
OpenSpec, so `openspec` would mislead.

Alternative: have the size gate exclude these paths, as the issue allows. Rejected: the main specs and `CLAUDE.md`
are read whole by every review, which is what the size limit protects, and `docs/superpowers/plans/` already has a
`[size.allow]` ceiling, which would stop being enforced.

Alternative: drop `[skip]` for them with no scope, so they run the full check. Rejected: the full check takes minutes
(builds, Chromium, end-to-end tests) for a commit that changes no site code, and every proposal commit is one.

### D2. `.claude/**` stays skipped

The size gate measures nothing tracked there (Context). The ported test checks tracked files, so it passes with
`.claude/**` skipped, and fails if a measured text file is ever tracked there; that file then moves to `planning`.

### D3. `check.py --scope planning` runs the complexity and size gates

infrastructure's `openspec` scope runs every gate and the tests tagged `openspec`, which are none. website's gates
that measure the work are complexity and size; both need only git, and take seconds. Everything else in the check
(eslint, Prettier, astro check, tsc, the unit and end-to-end tests, the builds, the link checks) reads only gate
sources, and `test_no_gate_source_names_a_skipped_file` already fails if a gate source names one of these paths, so
running them for a planning commit would prove nothing. The check's own tests (`scripts/tests/`) don't read these
paths either. Complexity runs too, though it measures only JavaScript and TypeScript, so a planning commit always
passes it: it's the other gate that measures the work, it costs a second, and leaving it out would make the scope's
meaning "size only", which would need changing the day a gate that measures Markdown is added.

`check.py` holds what each scope runs in one mapping, `SCOPES = {"planning": ("complexity", "size")}`, selecting from
the full gate list by label, so the commands stay defined once. A test fails when its keys differ from the scopes
`scripts/check-paths.toml` declares, so a scope can't be declared without `check.py` knowing it, or the reverse.

### D4. An unknown scope is a usage error before any gate runs

`--scope` takes argparse `choices`, so `--scope docs` exits 2 naming `docs` and the valid choices, before anything
runs (rule: malformed input is an error, not a fall-through to the full check). `--scope` with `--delivery` is refused
like `--base` with `--delivery`: a delivery runs its own fixed checks. `--scope` with `--base` is allowed; the gates
take the base as in a full run.

### D5. The ported test, and the old ones

`test_no_file_the_size_gate_measures_is_skipped` is ported from infrastructure's `scripts/tests/test_guard_check_paths.py`
into `scripts/tests/test_check.py`'s `CheckPaths` class, using the delivered `guard.check_paths`/`check_scope` and
`quality_gates.read_config`/`excluded`/`delivered_paths`, and listing text files with `git grep -I`. It runs first,
on today's declaration, and its failure is recorded in tasks.md. The existing tests change with the declaration:
"skips openspec and declares no scopes" becomes "skips `.claude/**` and declares the `planning` scope"; "the guard
skips an OpenSpec-only commit" becomes "runs the planning scope for it"; the gate-source test checks the `planning`
paths as well as the skipped ones.

## Risks / Trade-offs

- [A new tracked text file under `.claude/` would be measured but skipped] → the ported test fails on it, naming the
  file and `.claude/**`.
- [A gate started reading a planning path] → `test_no_gate_source_names_a_skipped_file` (extended to `planning`) fails;
  and CI always runs the full check.
- [Planning commits now take a few seconds] → accepted; that's the point.
