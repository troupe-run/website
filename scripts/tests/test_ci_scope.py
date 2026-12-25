"""Tests for scripts/ci_scope.py (spec: quality-check, "An OpenSpec-only push runs the planning
scope"; ci-openspec-push-scope design D1-D3).

A ready pull request's push runs `--scope planning` only when the delivered ci_paths.py says only
openspec/ changed since a previous head CI passed; everything else, and any failure, runs every
gate without failing the job. The end-to-end cases run the real ci_paths.decide() on a temporary
git repository with a fake `gh`, so a delivered change to it fails here. Standard library only.
"""

import contextlib
import io
import os
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path
from typing import Any
from unittest import mock

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / "scripts"))
import ci_paths  # noqa: E402
import ci_scope  # noqa: E402
import guard  # noqa: E402

REPOSITORY = "troupe-run/website"


def git(root: Path, *args: str) -> str:
    return subprocess.run(
        ["git", *args], cwd=root, capture_output=True, text=True, check=True
    ).stdout.strip()


def commit(root: Path, files: dict[str, str], message: str) -> str:
    for name, text in files.items():
        path = root / name
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_text(text, encoding="utf-8")
    git(root, "add", "-A")
    git(root, "commit", "-q", "-m", message)
    return git(root, "rev-parse", "HEAD")


class FakeGh:
    """CI's runs: `test_job` is the conclusion of the `test` job in a passed run on the previous
    head, or None for no passed run at all. Each call's arguments are kept."""

    def __init__(self, test_job: str | None) -> None:
        self.test_job = test_job
        self.calls: list[list[str]] = []

    def __call__(self, args: list[str]) -> Any:  # noqa: ANN401 (JSON)
        self.calls.append(args)
        if "/jobs" in args[1]:
            return {"jobs": [{"name": "test", "conclusion": self.test_job}]}
        return {"workflow_runs": [] if self.test_job is None else [{"id": 7}]}


class Repository:
    """main, then a pull request's code head, then a push on top of it."""

    def __init__(self, root: Path) -> None:
        self.root = root
        git(root, "init", "-q", "-b", "main")
        # A repository a test makes and deletes turns maintenance off (CLAUDE.md, #208).
        git(root, "config", "maintenance.auto", "false")
        git(root, "config", "user.email", "test@example.invalid")
        git(root, "config", "user.name", "test")
        git(root, "config", "commit.gpgsign", "false")
        self.base = commit(root, {"src/page.astro": "main\n"}, "main")
        self.before = commit(root, {"src/page.astro": "code\n"}, "code")

    def push(self, files: dict[str, str]) -> str:
        return commit(self.root, files, "push")


def answer(
    repository: Repository, head: str, gh: FakeGh, action: str = "synchronize"
) -> tuple[str, str]:
    """ci_scope's stdout and stderr for a push from repository.before to head."""
    out, err = io.StringIO(), io.StringIO()
    with contextlib.redirect_stdout(out), contextlib.redirect_stderr(err):
        code = ci_scope.main(
            [
                "--repository", REPOSITORY,
                "--workflow", "ci.yml",
                "--job", "test",
                "--action", action,
                "--base", repository.base,
                "--head", head,
                "--before", repository.before,
            ],
            gh_=gh,
            root=repository.root,
        )  # fmt: skip
    if code != 0:
        raise AssertionError(f"ci_scope exited {code}")
    return out.getvalue(), err.getvalue()


def decided(
    repository: Repository, head: str, test_job: str | None, action: str = "synchronize"
) -> ci_paths.Answer:
    """What the delivered ci_paths.decide() answers for the same push, with a fresh fake `gh`.
    A test expects its `why` rather than copying ci_paths' wording, so a rewording in
    troupe-run/infrastructure doesn't fail it (#260)."""
    return ci_paths.decide(
        FakeGh(test_job),
        root=repository.root,
        repository=REPOSITORY,
        workflow="ci.yml",
        job="test",
        action=action,
        base=repository.base,
        head=head,
        before=repository.before,
    )


class EndToEndTest(unittest.TestCase):
    """The real ci_paths.decide() against a real repository."""

    def setUp(self) -> None:
        # The guard's commit hook runs this with git's GIT_DIR, GIT_INDEX_FILE and the rest set for
        # the commit being made: without this, git here would act on that repository instead.
        hooked = {name: "" for name in os.environ if name.startswith("GIT_")}
        patch = mock.patch.dict(os.environ, hooked)
        patch.start()
        self.addCleanup(patch.stop)
        for name in hooked:
            del os.environ[name]
        folder = tempfile.TemporaryDirectory()
        self.addCleanup(folder.cleanup)
        self.repository = Repository(Path(folder.name))

    def test_an_openspec_only_push_after_a_passing_head_runs_planning(self) -> None:
        head = self.repository.push({"openspec/specs/x/spec.md": "archived\n"})
        out, err = answer(self.repository, head, FakeGh("success"))
        decision = decided(self.repository, head, "success")
        self.assertTrue(decision.since_before)
        self.assertEqual(out, "check-args=--scope planning\n")
        self.assertIn("::notice::ci_scope.py runs the planning scope: ", err)
        self.assertIn(decision.why, err)

    def test_a_push_outside_openspec_runs_everything(self) -> None:
        head = self.repository.push({"openspec/x.md": "a\n", "src/page.astro": "more\n"})
        out, _ = answer(self.repository, head, FakeGh("success"))
        self.assertEqual(out, "check-args=\n")

    def test_a_claude_only_push_runs_everything(self) -> None:
        head = self.repository.push({".claude/notes.md": "a\n"})
        out, _ = answer(self.repository, head, FakeGh("success"))
        self.assertEqual(out, "check-args=\n")

    def test_marking_ready_runs_everything(self) -> None:
        head = self.repository.push({"openspec/x.md": "a\n"})
        out, _ = answer(self.repository, head, FakeGh("success"), action="ready_for_review")
        self.assertEqual(out, "check-args=\n")

    def test_a_previous_head_whose_test_was_skipped_runs_everything(self) -> None:
        head = self.repository.push({"openspec/x.md": "a\n"})
        out, _ = answer(self.repository, head, FakeGh("skipped"))
        self.assertEqual(out, "check-args=\n")

    def test_a_previous_head_ci_never_passed_runs_everything(self) -> None:
        head = self.repository.push({"openspec/x.md": "a\n"})
        out, _ = answer(self.repository, head, FakeGh(None))
        self.assertEqual(out, "check-args=\n")

    def test_a_rebased_openspec_only_push_runs_everything(self) -> None:
        root = self.repository.root
        git(root, "checkout", "-q", self.repository.base)
        # main moves only under openspec/, so the diff since the previous head stays OpenSpec-only
        # and only the moved merge base can say it rebased.
        commit(root, {"openspec/specs/main.md": "main moved\n"}, "main moves")
        new_base = git(root, "rev-parse", "HEAD")
        git(root, "cherry-pick", self.repository.before)
        head = self.repository.push({"openspec/x.md": "a\n"})
        self.repository.base = new_base
        out, err = answer(self.repository, head, FakeGh("success"))
        decision = decided(self.repository, head, "success")
        # Only openspec/ changed since the previous head, and CI passed it: the moved merge base
        # alone makes ci_paths answer the whole diff.
        self.assertFalse(decision.since_before)
        self.assertEqual(out, "check-args=\n")
        self.assertIn("ci_scope.py runs every gate: ", err)
        self.assertIn(decision.why, err)


class FailureTest(unittest.TestCase):
    """Whatever goes wrong answers every gate, with a warning, and exits 0 (design D3)."""

    def scope(self, error: Exception) -> tuple[str, str, int]:
        out, err = io.StringIO(), io.StringIO()
        with (
            mock.patch.object(ci_paths, "decide", side_effect=error),
            contextlib.redirect_stdout(out),
            contextlib.redirect_stderr(err),
        ):
            code = ci_scope.main(
                ["--repository", REPOSITORY, "--workflow", "ci.yml", "--job", "test",
                 "--action", "synchronize", "--base", "a", "--head", "b", "--before", "c"],
                gh_=FakeGh("success"),
                root=ROOT,
            )  # fmt: skip
        return out.getvalue(), err.getvalue(), code

    def test_a_read_error_runs_everything_with_a_warning(self) -> None:
        out, err, code = self.scope(ci_paths.ReadError("no diff"))
        self.assertEqual((out, code), ("check-args=\n", 0))
        self.assertIn("::warning::", err)
        self.assertIn("no diff", err)

    def test_an_unexpected_error_runs_everything_with_a_warning(self) -> None:
        out, err, code = self.scope(TypeError("decide() got an unexpected keyword"))
        self.assertEqual((out, code), ("check-args=\n", 0))
        self.assertIn("::warning::", err)
        self.assertIn("unexpected keyword", err)

    def test_an_answer_with_paths_outside_openspec_runs_everything(self) -> None:
        # Belt and braces: even if ci_paths says since_before, a path outside openspec/ runs
        # every gate.
        odd = ci_paths.Answer(["src/page.astro"], True, "odd")
        out, err = io.StringIO(), io.StringIO()
        with (
            mock.patch.object(ci_paths, "decide", return_value=odd),
            contextlib.redirect_stdout(out),
            contextlib.redirect_stderr(err),
        ):
            ci_scope.main(
                ["--repository", REPOSITORY, "--workflow", "ci.yml", "--job", "test",
                 "--action", "synchronize", "--base", "a", "--head", "b", "--before", "c"],
                gh_=FakeGh("success"),
                root=ROOT,
            )  # fmt: skip
        self.assertEqual(out.getvalue(), "check-args=\n")
        self.assertIn("::warning::", err.getvalue())


class DeclarationTest(unittest.TestCase):
    def test_openspec_is_exactly_the_planning_scope(self) -> None:
        # ci_scope answers `--scope planning` by name; the declaration must agree (spec: "OpenSpec
        # leaves the planning scope").
        text = (ROOT / "scripts" / "check-paths.toml").read_text(encoding="utf-8")
        scope = guard.check_scope(["openspec/specs/x/spec.md"], guard.check_paths(text))
        self.assertEqual(scope.args, ci_scope.PLANNING)


if __name__ == "__main__":
    unittest.main()
