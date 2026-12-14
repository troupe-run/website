# Design

## Context

The guard's `openspec-strict` rule lives in the delivered `scripts/guard.py`. On GitHub, `guard.yml` installs
`@fission-ai/openspec@${OPENSPEC_VERSION}` globally and the guard runs
`openspec validate --all --strict --json --no-interactive`, reads the JSON report (`read_openspec_report`), judges the
items in scope and refuses with one message naming every failing requirement (`openspec_refusal`).
`openspec_strict(root, scope, run, notes)` takes the function that runs OpenSpec as a parameter. Website's delivered
`guard.py` holds the same functions, constants (`OPENSPEC_PIN`, `OPENSPEC_TIMEOUT_SECONDS`) and signatures troupe's
does.

Locally, nothing runs it. `scripts/check.py` is website's own (not delivered). The guard's pre-commit hook runs it in
full, or as `--scope planning` for a commit of `openspec/**`, `docs/superpowers/**` and `CLAUDE.md` alone, which runs
only the complexity and size gates. CI's `test` job runs it in full. Its tests are standard-library `unittest`, under
`scripts/tests/`, and `--delivery` runs every one of them.

troupe-run/troupe#770 closed the same gap in troupe with `scripts/openspec_pinned.py`; this design ports it, and keeps
its decisions so the two repositories behave the same. Measured on the owner's Mac (2026-12-14, OpenSpec 2.4.0 on
PATH, website's 12 specs):

| What | Time / result |
|---|---|
| `npx --yes --prefer-offline @fission-ai/openspec@2.0.0 --version`, cached | 0.5–0.6 s |
| the same, `validate --all --strict --json --no-interactive`, cached | 0.7 s |
| cached, with npm forced offline (`npm_config_offline=true`) | works, prints 2.0.0 |
| not cached (2.1.0), offline | exits non-zero, `ENOTCACHED` |
| a version npm doesn't have (1.9.9) | exits non-zero, `notarget` |
| npm's npx cache entry for OpenSpec 2.0.0 | 17 MB |

troupe measured a first fetch after a pin move at 1.5 s.

## Goals / Non-Goals

**Goals:**

- A change CI's guard would refuse for OpenSpec's strict validation is refused by the local check first, with the
  same message, including at a commit of OpenSpec files alone.
- One pin: the version is read from `guard.yml` on every run.
- Never validate with a version other than the pin, and never skip quietly.
- Keep a commit's check fast, and working offline once the pin is cached.

**Non-Goals:**

- Changing `guard.yml` or `guard.py`: delivered, and nothing here needs them changed.
- The guard's other GitHub-only rules.
- Sharing one copy of `openspec_pinned.py` between troupe and website through delivery. It's each repository's own,
  like `check.py`; moving it into infrastructure's delivery would be a separate infrastructure change.

## Decisions

### D1. A website script, reusing the guard's reading and refusal

A new `scripts/openspec_pinned.py` reads the pin, gets a runner for exactly that version, and calls
`guard.openspec_strict(root, guard.OpenSpecScope(everything=True), run, notes)` with it. The JSON reading, the
cross-check of exit status against the report and the refusal text are the guard's own, and a change to them arrives
by delivery. It's troupe's script with only what differs here changed: the docstring's references, and nothing else in
behaviour. It needs only the standard library and `guard.py`, so it runs under the check's own Python (uv's, with
lizard), as `[sys.executable, "scripts/openspec_pinned.py"]`.

Alternative: call the guard's `ci` entry point locally. Rejected, as in troupe: it needs a git range and a token, and
judges commit messages; it's GitHub's entry point, not a check.

### D2. Everything in scope

The gate validates every main spec and active change (`everything=True`). OpenSpec validates everything either way and
the guard filters afterwards, so a narrower scope saves nothing, and `main` passed in full, so a failure is something
on this branch.

### D3. Reading the pin

`guard.yml` is read as text (no YAML parser is a dependency, and delivery fixes the line's shape): every line matching
`^\s*OPENSPEC_VERSION:` is a pin. Exactly one must exist, and its value, with a trailing comment and surrounding quotes
removed, must be `<major>.<minor>.<patch>`. Anything else (no file, unreadable, none, two, `^2.0.0`, `latest`, empty)
fails the gate naming the file, what was found, and that it's delivered from troupe-run/infrastructure, so it's fixed
there. The path is the guard's own constant, `guard.OPENSPEC_PIN`.

### D4. Finding the pinned version: PATH first, then npx, offline first

1. If `openspec` is on PATH and `openspec --version` prints exactly the pin, it runs the validation (no network).
2. Otherwise, if `npx` is on PATH, the validation runs as
   `npx --yes --prefer-offline @fission-ai/openspec@<pin> validate --all --strict --json --no-interactive`, after the
   same command's `--version` has printed exactly the pin. `--prefer-offline` uses npm's cache without asking the
   registry when the version is cached; an exact version never changes, so the cache can't be stale.
3. Otherwise, or if npx fails, or the version printed isn't the pin, the gate fails naming the pin and the fixes:
   install Node (which brings npx), or `npm install --global @fission-ai/openspec@<pin>`; offline, run the check once
   online. When npx ran and failed, the last 500 characters of its error output are included, as the guard does.

The version is checked before any report is read, so a later OpenSpec on PATH is never judged as the pin. Every call
runs with `OPENSPEC_TELEMETRY=0` and `DO_NOT_TRACK=1` and without `GITHUB_TOKEN`, as the guard's do.

### D5. Limits

npx may download the package on its first run, so its calls get `NPX_TIMEOUT_SECONDS = 180.0`; a PATH run gets the
guard's `OPENSPEC_TIMEOUT_SECONDS` (60 s). A timeout fails the gate naming the command and the limit.

### D6. CI doesn't run it

With `GITHUB_ACTIONS=true` the gate prints `openspec strict: not run on CI; the guard job validates OpenSpec at the
same pin.` and passes. The guard job is a required check that runs the identical validation at the identical version,
so CI's `test` job would only repeat it, and fetch the package to do so. The line is printed, so the skip isn't quiet.

### D7. Where it runs: the full check and the planning scope

The gate sits after `size` and before `npm ci`: it needs only Node's npx (which `gates()` already requires) and none of
the packages, so it fails a run early and cheaply. `SCOPES["planning"]` becomes `("complexity", "size", "openspec
strict")`: an OpenSpec-only commit is where this gate matters most, and today that commit runs neither the guard's
rule nor this one. `--delivery` doesn't run it: a delivery written over `main` judges no OpenSpec, and needs no Node.

The planning-scope test that no gate source names a planning path stays as it is. Its reason is that the planning
scope runs only some gates, so a gate that read `openspec/` without running in that scope could break unchecked; this
gate reads `openspec/` and runs in the scope. Its source, `scripts/*.py`, isn't among the test's gate paths either.

### D8. What it costs the local check

- **Which runs:** every local `scripts/check.py` run, full or `--scope planning`, so every commit check the guard runs
  except one of `.claude/**` alone, which runs no check. Not `--delivery`, not CI (D6).
- **Time:** about 1–1.5 s per run on a warm cache (two npx calls: `--version`, then `validate`, about 0.6 s each),
  less with the pin on PATH; the planning scope's complexity and size gates take about a second, so a planning commit's
  check roughly doubles, from about 1 s to about 2–2.5 s. A first run after the pin moves fetches once (troupe: 1.5 s).
- **npx cache:** npm's own (`~/.npm/_npx` and `_cacache`), shared by every worktree and repository on the machine,
  troupe's included: about 17 MB per OpenSpec version. The gate writes nothing in the repository. npm never evicts it;
  `npm cache clean --force` clears it, after which the next run fetches again.
- **Offline:** works once the pin is cached (measured with `npm_config_offline=true`). With the pin not cached, it
  fails with `ENOTCACHED` quoted and the fix: run once online, or install the pin globally. It never passes or skips
  offline.
- **Node:** a commit of OpenSpec files alone now needs Node (npx) or the pin on PATH, where it needed only uv and git.
  The full check already needs Node.

### D9. Specs

The gate's requirements are a new spec, `openspec-gate`, the same capability as troupe's, rather than more of
`quality-check` (28.7 KB, which would pass the size gate's 32 KiB warning). `quality-check` changes only where it
lists gates: the full check's order and the `planning` scope's gates.

## Risks / Trade-offs

- **A contributor without Node can't commit OpenSpec files until they install it or the pin.** Accepted: the guard
  already needs it on GitHub, and the full check already needs Node. The refusal says exactly what to install.
- **npm's cache is cleared or corrupt.** npx fetches again online; offline it refuses with the fix.
- **OpenSpec's JSON report changes shape at a pin move.** The guard's reader refuses an unreadable report, so the gate
  fails rather than passes; infrastructure runs a pin move's delivery over every governed repository first.
- **A delivery changes the guard functions this uses.** `--delivery` runs this gate's tests, which import them, so
  infrastructure's delivery check fails before it lands here.
- **The two copies (troupe's and website's) drift.** Accepted for now (Non-Goals); each has its own tests against the
  same spec.
