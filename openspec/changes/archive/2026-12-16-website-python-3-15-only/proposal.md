# Proposal

## Why

Python 3.15 is now the one supported Python across troupe-run (owner decision, 2026-12-16;
[troupe-run/infrastructure#589](https://github.com/troupe-run/infrastructure/issues/589), the rule in
[tool-versions.md, "Supported Python"](https://github.com/troupe-run/infrastructure/blob/main/docs/tool-versions.md#supported-python)).
website's own files still pin 3.14 or say "3.14 or later". Issue
[#234](https://github.com/troupe-run/website/issues/234) moves them.

## What Changes

- `.github/workflows/ci.yml` and `.github/workflows/dependency-report.yml` run their scripts with `--python 3.15`.
- `scripts/queue_passed.py`'s usage line says `--python 3.15`.
- `scripts/check.py` requires Python `>=3.15` in its inline metadata, and its docstring says 3.15 or later.
- The tests that expect those commands (`scripts/tests/test_workflows.py`'s `PINNED`,
  `tests/unit/ci-workflow.test.ts`, `tests/unit/dependency-report.test.ts`) expect 3.15.
- `scripts/tests/test_check.py`'s unknown-scope test stops allowing 3.14's argparse wording: with 3.15 the only
  supported Python, it matches 3.15's quoted form exactly, and its comment about the two forms goes.
- `README.md` says Python 3.15 or later.
- The quality-check spec names 3.15 and links the rule.

Delivered files (`.github/guard-delivery.json`: `.githooks/*`, `.claude/settings.json`, `guard.yml`,
`claude-review.yml`, `rerun-capacity.yml`, `scripts/guard.py`, `scripts/runner_capacity.py` and the rest) aren't
touched. They move to 3.15 when infrastructure#589's apply delivers them, and this change can land before or after
that: website's own workflow test already leaves delivered workflows out.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `quality-check`: "The check needs uv, Node, npm and git, and one Python package of its own" and "website's own
  workflows run scripts on the supported Python" name 3.15 instead of 3.14, citing the supported-Python rule.

## Impact

Two workflows, three scripts' text, three test files, the README and one main spec. No site output changes. Nothing
outside this list says 3.14 except delivered files and archived changes, which are history.
