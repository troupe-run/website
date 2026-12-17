"""Answer, for a ready pull request's CI, whether `test` runs the planning scope or every gate.

Usage (in .github/workflows/ci.yml's `changes` job, on a pull request that's ready for review):
    uv run --no-config --no-project --python 3.15 scripts/ci_scope.py --repository "$GITHUB_REPOSITORY" \\
        --workflow ci.yml --job test --action "$ACTION" --base "$BASE" --head "$HEAD" --before "$BEFORE" \\
        >> "$GITHUB_OUTPUT"

Prints the `changes` job's `check-args=` answer, which `test` passes to scripts/check.py (spec:
quality-check, "An OpenSpec-only push runs the planning scope"; ci-openspec-push-scope design):
- `check-args=--scope planning` when the delivered scripts/ci_paths.py says only openspec/ changed
  since the previous head, CI's `test` job ran and passed on it, and the merge base hasn't moved
  (its `since_before` answer, D1);
- `check-args=` otherwise, so every gate runs, as it does for every other event (D2).

It exits 0 whenever it starts (D3): a failed `changes` turns CI's run red, and ci_paths.py would
then never count that head as passed. So any failure to decide answers every gate, with a warning
saying why. If it can't start at all (ci_paths.py fails to import, or a usage error), it prints
nothing to $GITHUB_OUTPUT, and the workflow step's fallback warns and runs every gate.

Standard library, git and gh only, through ci_paths.py. It's website's own; ci_paths.py is
delivered from troupe-run/infrastructure.
"""

import argparse
import sys
from pathlib import Path

import ci_paths

PLANNING = ("--scope", "planning")
"""The scope an OpenSpec-only push runs. scripts/tests/test_ci_scope.py fails if
scripts/check-paths.toml stops putting openspec/ in it."""


def check_args(gh_: ci_paths.Gh, root: Path, args: argparse.Namespace) -> tuple[str, str]:
    """The `check-args` value, and the annotation saying why, for $GITHUB_OUTPUT and stderr."""
    try:
        answer = ci_paths.decide(
            gh_,
            root=root,
            repository=args.repository,
            workflow=args.workflow,
            job=args.job,
            action=args.action,
            base=args.base,
            head=args.head,
            before=args.before,
        )
    except Exception as error:  # noqa: BLE001 (any failure answers every gate, design D3)
        return "", f"::warning::ci_scope.py runs every gate: ci_paths couldn't decide: {error}"
    outside = [path for path in answer.paths if not path.startswith(ci_paths.OPENSPEC)]
    if answer.since_before and outside:
        return "", (
            f"::warning::ci_scope.py runs every gate: ci_paths answered since the previous head, "
            f"but {outside[0]} is outside openspec/"
        )
    level = "warning" if answer.warning else "notice"
    if answer.since_before:
        return " ".join(PLANNING), f"::{level}::ci_scope.py runs the planning scope: {answer.why}."
    return "", f"::{level}::ci_scope.py runs every gate: {answer.why}."


def main(
    argv: list[str], *, gh_: ci_paths.Gh = ci_paths.gh, root: Path | None = None
) -> int:
    parser = argparse.ArgumentParser(description=(__doc__ or "").splitlines()[0])
    parser.add_argument("--repository", required=True, help="owner/name")
    parser.add_argument("--workflow", required=True, help="CI's workflow file, such as ci.yml")
    parser.add_argument("--job", required=True, help="the job that runs the check, by name")
    parser.add_argument("--action", required=True, help="github.event.action")
    parser.add_argument("--base", required=True, help="the pull request's base SHA")
    parser.add_argument("--head", required=True, help="the pull request's head SHA")
    parser.add_argument("--before", default="", help="github.event.before, on a synchronize")
    args = parser.parse_args(argv)
    value, why = check_args(gh_, Path.cwd() if root is None else root, args)
    print(f"check-args={value}")
    print(why, file=sys.stderr)
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
