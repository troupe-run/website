"""Tests for scripts/check.py (spec: quality-check; design D10).

Standard library only. check.py, whose one dependency is lizard, runs them as its first gate:
uv run --no-project python -m unittest discover -s scripts/tests
"""

import contextlib
import io
import os
import re
import stat
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path
from unittest import mock

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / "scripts"))
import check  # noqa: E402

LABELS = [
    "check.py tests",
    "complexity",
    "size",
    "openspec strict",
    "npm ci",
    "eslint",
    "prettier",
    "playwright chromium",
    "astro check",
    "tsc",
    "unit tests",
    "build",
    "fixture build",
    "rebuild test",
    "assets verify",
    "link check",
    "fixture link check",
    "e2e tests",
]


def fake_tools(directory: Path, names: tuple[str, ...] = ("npm", "npx")) -> str:
    """Executables named like Node's tools, so gates() can resolve them without running them."""
    for name in names:
        tool = directory / name
        tool.write_text("#!/bin/sh\nexit 0\n")
        tool.chmod(tool.stat().st_mode | stat.S_IXUSR)
    return str(directory)


def python(code: str) -> list[str]:
    return [sys.executable, "-c", code]


class Gates(unittest.TestCase):
    def setUp(self) -> None:
        self.bin = Path(self.enterContext(tempfile.TemporaryDirectory()))

    def gates(self, env: dict[str, str]) -> list[tuple[str, list[str]]]:
        return check.gates(env={"PATH": fake_tools(self.bin), **env})

    def test_the_gates_are_ci_s_steps_in_ci_s_order_after_the_check_s_own_tests(self) -> None:
        steps = self.gates({})
        self.assertEqual([label for label, _ in steps], LABELS)
        npm, npx = str(self.bin / "npm"), str(self.bin / "npx")
        commands = dict(steps)
        self.assertEqual(
            commands["check.py tests"],
            [sys.executable, "-m", "unittest", "discover", "-s", "scripts/tests"],
        )
        self.assertEqual(commands["npm ci"], [npm, "ci"])
        self.assertEqual(commands["playwright chromium"], [npx, "playwright", "install", "chromium"])
        self.assertEqual(commands["astro check"], [npm, "run", "check"])
        # The lint gates (spec: quality-check; lint-gates design D1): npm scripts, which run only
        # what npm ci installed.
        self.assertEqual(commands["eslint"], [npm, "run", "lint"])
        self.assertEqual(commands["prettier"], [npm, "run", "format:check"])
        self.assertEqual(commands["tsc"], [npm, "run", "typecheck"])
        self.assertEqual(commands["unit tests"], [npm, "run", "test:unit"])
        self.assertEqual(commands["build"], [npm, "run", "build"])
        self.assertEqual(commands["assets verify"], [npm, "run", "assets:verify"])
        self.assertEqual(commands["fixture build"], [npm, "run", "build:fixture"])
        self.assertEqual(commands["rebuild test"], [npm, "run", "test:rebuild"])
        self.assertEqual(commands["link check"], [npm, "run", "linkcheck"])
        self.assertEqual(commands["fixture link check"], [npm, "run", "linkcheck", "--", "dist-fixture"])
        self.assertEqual(commands["e2e tests"], [npm, "run", "test:e2e"])

    def test_chromium_s_os_packages_are_installed_only_when_ci_is_set(self) -> None:
        self.assertNotIn("--with-deps", dict(self.gates({}))["playwright chromium"])
        self.assertNotIn("--with-deps", dict(self.gates({"CI": ""}))["playwright chromium"])
        self.assertIn("--with-deps", dict(self.gates({"CI": "true"}))["playwright chromium"])

    def test_a_missing_tool_exits_naming_it_and_how_to_install_node(self) -> None:
        for missing in ("npm", "npx"):
            present = tuple(name for name in ("npm", "npx") if name != missing)
            with self.subTest(missing=missing), tempfile.TemporaryDirectory() as empty:
                with self.assertRaises(SystemExit) as raised:
                    check.gates(env={"PATH": fake_tools(Path(empty), present)})
                message = str(raised.exception.code)
                self.assertTrue(message.startswith(f"check: {missing} isn't on the PATH."), message)
                self.assertIn((ROOT / ".nvmrc").read_text().strip(), message)
                self.assertIn("https://nodejs.org", message)


class RunGates(unittest.TestCase):
    def run_gates(self, steps: list[tuple[str, list[str]]]) -> tuple[int, list[str]]:
        out = io.StringIO()
        with contextlib.redirect_stdout(out):
            code = check.run_gates(steps, ROOT)
        return code, out.getvalue().splitlines()

    def test_every_gate_runs_in_order_and_is_reported_passed_with_its_time(self) -> None:
        code, lines = self.run_gates([("first", python("pass")), ("second", python("pass"))])
        self.assertEqual(code, 0)
        self.assertEqual(lines[0], "==> first")
        self.assertRegex(lines[1], r"^    first passed in \d+\.\ds$")
        self.assertEqual(lines[2], "==> second")
        self.assertRegex(lines[3], r"^    second passed in \d+\.\ds$")
        self.assertEqual(lines[-1], "check: all gates passed")

    def test_a_failing_gate_stops_the_run_and_its_exit_code_is_the_check_s(self) -> None:
        with tempfile.TemporaryDirectory() as scratch:
            marker = Path(scratch) / "later-ran"
            code, lines = self.run_gates(
                [
                    ("first", python("pass")),
                    ("unit tests", python("raise SystemExit(3)")),
                    ("later", python(f"open({str(marker)!r}, 'w').close()")),
                ]
            )
            self.assertFalse(marker.exists(), "a gate after the failure ran")
        self.assertEqual(code, 3)
        self.assertRegex(lines[-1], r"^check: unit tests failed \(exit 3\) after \d+\.\ds$")


class QualityGates(unittest.TestCase):
    """Complexity on every run; the audit in CI's test job only; no coverage (spec: quality-check;
    quality-gates design D4; owner, 2026-11-18)."""

    def setUp(self) -> None:
        self.bin = Path(self.enterContext(tempfile.TemporaryDirectory()))

    def gates(self, env: dict[str, str], base: str | None = None) -> list[tuple[str, list[str]]]:
        return check.gates(env={"PATH": fake_tools(self.bin), **env}, base=base)

    def test_complexity_runs_before_npm_ci_and_takes_the_base(self) -> None:
        commands = dict(self.gates({}, base="abc123"))
        self.assertEqual(
            commands["complexity"],
            [sys.executable, check.QUALITY_GATES, "complexity", "--base", "abc123"],
        )

    def test_size_runs_after_complexity_and_takes_the_base(self) -> None:
        steps = self.gates({}, base="abc123")
        labels = [label for label, _ in steps]
        self.assertEqual(labels[labels.index("complexity") + 1], "size")
        self.assertEqual(
            dict(steps)["size"],
            [sys.executable, check.QUALITY_GATES, "size", "--base", "abc123"],
        )

    def test_a_local_check_never_audits(self) -> None:
        self.assertNotIn("audit", [label for label, _ in self.gates({})])

    def test_the_leg_audits_after_the_unit_tests_and_measures_no_coverage(self) -> None:
        env = {check.LEG: "true", "GITHUB_ACTIONS": "true"}
        steps = self.gates(env, base="abc123")
        labels = [label for label, _ in steps]
        self.assertEqual(labels[labels.index("unit tests") + 1 : labels.index("build")], ["audit"])
        self.assertNotIn("coverage", labels)
        commands = dict(steps)
        self.assertEqual(commands["audit"][-3:], ["audit", "--base", "abc123"])
        self.assertFalse(any("coverage" in arg for arg in commands["unit tests"]))

    def test_the_leg_variable_outside_github_actions_stops_the_check(self) -> None:
        with self.assertRaises(SystemExit) as raised:
            self.gates({check.LEG: "true"})
        self.assertIn("isn't GitHub Actions", str(raised.exception.code))
        self.assertIn(f"unset {check.LEG}", str(raised.exception.code))

    def test_a_malformed_leg_value_stops_the_check(self) -> None:
        with self.assertRaises(SystemExit) as raised:
            self.gates({check.LEG: "yes", "GITHUB_ACTIONS": "true"})
        self.assertIn("QUALITY_GATES_LEG='yes' isn't valid", str(raised.exception.code))


class Arguments(unittest.TestCase):
    def test_an_unknown_scope_or_a_positional_argument_is_a_usage_error_before_any_gate_runs(
        self,
    ) -> None:
        for argv in (["--scope", "docs"], ["--scope", "planning", "--scope", "docs"], ["docs"]):
            with (
                self.subTest(argv=argv),
                mock.patch.object(check, "run_gates") as run_gates,
                mock.patch.object(check, "gates") as gates,
                contextlib.redirect_stderr(io.StringIO()) as err,
                self.assertRaises(SystemExit) as raised,
            ):
                check.main(argv)
            self.assertEqual(raised.exception.code, 2)
            self.assertIn("usage:", err.getvalue())
            run_gates.assert_not_called()
            gates.assert_not_called()

    def test_an_unknown_scope_s_error_names_it_and_the_known_scopes(self) -> None:
        with (
            contextlib.redirect_stderr(io.StringIO()) as err,
            self.assertRaises(SystemExit),
        ):
            check.main(["--scope", "docs"])
        # Python 3.14's argparse lists the choices bare and 3.15's quotes them, so neither form is
        # matched exactly.
        self.assertRegex(err.getvalue(), r"invalid choice: '?docs'? \(choose from '?planning'?\)")

    def test_the_planning_scope_runs_complexity_and_size_with_the_base_then_openspec_and_nothing_else(
        self,
    ) -> None:
        with tempfile.TemporaryDirectory() as bin_dir:
            env = {"PATH": fake_tools(Path(bin_dir))}
            full = check.gates
            with (
                mock.patch.object(check, "gates", side_effect=lambda base: full(env, base)),
                mock.patch.object(check, "run_gates", return_value=0) as run_gates,
                mock.patch.object(check, "activate_git_hooks", return_value=None),
            ):
                self.assertEqual(check.main(["--scope", "planning", "--base", "abc123"]), 0)
        steps = run_gates.call_args.args[0]
        self.assertEqual([label for label, _ in steps], ["complexity", "size", "openspec strict"])
        for _, command in steps[:2]:
            self.assertEqual(command[-2:], ["--base", "abc123"])
        # The OpenSpec gate judges every spec and active change, not the work since a base
        # (check-pinned-openspec design D2).
        self.assertEqual(steps[2][1], [sys.executable, check.OPENSPEC_PINNED])

    def test_the_openspec_gate_runs_the_pinned_validation_script_of_this_checkout(self) -> None:
        with tempfile.TemporaryDirectory() as bin_dir:
            steps = dict(check.gates(env={"PATH": fake_tools(Path(bin_dir))}, base="abc123"))
        self.assertEqual(
            steps["openspec strict"],
            [sys.executable, str(ROOT / "scripts" / "openspec_pinned.py")],
        )
        self.assertTrue((ROOT / "scripts" / "openspec_pinned.py").is_file())

    def test_a_scope_given_twice_runs_its_gates_once(self) -> None:
        steps = [(label, python("pass")) for label in LABELS]
        self.assertEqual(
            [label for label, _ in check.scoped(steps, ["planning", "planning"])],
            ["complexity", "size", "openspec strict"],
        )

    def test_every_gate_a_scope_names_is_a_gate_of_the_full_check(self) -> None:
        for scope, labels in check.SCOPES.items():
            with self.subTest(scope=scope):
                self.assertTrue(labels)
                self.assertLessEqual(set(labels), set(LABELS))

    def test_base_reaches_the_gates(self) -> None:
        with (
            mock.patch.object(check, "run_gates", return_value=0) as run_gates,
            mock.patch.object(check, "gates", return_value=[]) as gates,
            mock.patch.object(check, "activate_git_hooks", return_value=None),
        ):
            self.assertEqual(check.main(["--base", "abc123"]), 0)
        gates.assert_called_once_with(base="abc123")
        run_gates.assert_called_once()


class Delivery(unittest.TestCase):
    """The checks infrastructure runs with a delivery written over main (spec: quality-check;
    delivery-entry design D1)."""

    WHOLE_SUITE = [sys.executable, "-m", "unittest", "discover", "-s", "scripts/tests"]

    def test_a_delivery_runs_every_script_test_by_discovery_and_nothing_else(self) -> None:
        self.assertEqual(check.delivery_gates(), [("check.py tests", self.WHOLE_SUITE)])

    def test_its_gate_is_the_normal_check_s_first_gate(self) -> None:
        with tempfile.TemporaryDirectory() as bin_dir:
            first = check.gates(env={"PATH": fake_tools(Path(bin_dir))})[0]
        self.assertEqual(check.delivery_gates(), [first])

    def test_discovery_finds_every_test_file_here(self) -> None:
        # What `discover -s scripts/tests` loads is every test_*.py in the directory: no list.
        found = {
            test.id().split(".")[0]
            for suite in unittest.defaultTestLoader.discover(str(ROOT / "scripts" / "tests"))
            for case in suite
            for test in case
        }
        on_disk = {path.stem for path in (ROOT / "scripts" / "tests").glob("test_*.py")}
        self.assertEqual(found, on_disk)

    def test_it_needs_no_node_reads_no_environment_and_leaves_the_hooks_alone(self) -> None:
        with (
            mock.patch.dict(os.environ, {"PATH": "", "QUALITY_GATES_LEG": "nonsense"}),
            mock.patch.object(check, "run_gates", return_value=0) as run_gates,
            mock.patch.object(check, "activate_git_hooks") as hooks,
        ):
            self.assertEqual(check.main(["--delivery"], root=ROOT), 0)
        run_gates.assert_called_once_with([("check.py tests", self.WHOLE_SUITE)], ROOT)
        hooks.assert_not_called()

    def test_its_failure_is_the_check_s_failure_line_and_exit_code(self) -> None:
        out = io.StringIO()
        failing = [("check.py tests", python("raise SystemExit(1)"))]
        with (
            mock.patch.object(check, "delivery_gates", return_value=failing),
            contextlib.redirect_stdout(out),
        ):
            code = check.main(["--delivery"], root=ROOT)
        self.assertEqual(code, 1)
        self.assertRegex(out.getvalue().splitlines()[-1], r"^check: check\.py tests failed \(exit 1\)")

    def test_a_delivery_with_a_scope_is_refused_naming_both_before_any_gate(self) -> None:
        with (
            mock.patch.object(check, "run_gates") as run_gates,
            self.assertRaises(SystemExit) as raised,
        ):
            check.main(["--delivery", "--scope", "planning"])
        message = str(raised.exception.code)
        self.assertIn("--delivery", message)
        self.assertIn("--scope", message)
        run_gates.assert_not_called()

    def test_a_delivery_with_a_base_is_refused_naming_both_before_any_gate(self) -> None:
        with (
            mock.patch.object(check, "run_gates") as run_gates,
            self.assertRaises(SystemExit) as raised,
        ):
            check.main(["--delivery", "--base", "abc123"])
        message = str(raised.exception.code)
        self.assertIn("--delivery", message)
        self.assertIn("--base", message)
        run_gates.assert_not_called()


# The real guard defines dataclasses at import, which needs the module in sys.modules while it
# loads; the stand-in does too, so a loader that skips that fails here and not on delivery day.
STAND_IN_GUARD = """\
from __future__ import annotations

from dataclasses import dataclass
from pathlib import Path

@dataclass(frozen=True)
class Decision:
    rule: str

def activate_hooks(root):
    (Path(root) / "activated").write_text(str(root))
    return "Activated the repository's git hooks (stand-in)."
"""


class Hooks(unittest.TestCase):
    def setUp(self) -> None:
        self.root = Path(self.enterContext(tempfile.TemporaryDirectory()))
        (self.root / "scripts").mkdir()

    def with_guard(self) -> None:
        (self.root / "scripts" / "guard.py").write_text(STAND_IN_GUARD)

    def test_a_git_checkout_with_the_guard_has_its_hooks_turned_on_through_the_guard(self) -> None:
        self.with_guard()
        subprocess.run(["git", "init", "-q", str(self.root)], check=True)
        notice = check.activate_git_hooks(self.root)
        self.assertEqual(notice, "Activated the repository's git hooks (stand-in).")
        self.assertEqual((self.root / "activated").read_text(), str(self.root))

    def test_a_worktree_s_git_file_counts_as_a_git_checkout(self) -> None:
        self.with_guard()
        (self.root / ".git").write_text("gitdir: /somewhere/else\n")
        self.assertIsNotNone(check.activate_git_hooks(self.root))
        self.assertTrue((self.root / "activated").exists())

    def test_a_tree_that_isn_t_a_git_checkout_is_left_alone(self) -> None:
        self.with_guard()
        self.assertIsNone(check.activate_git_hooks(self.root))
        self.assertFalse((self.root / "activated").exists())

    def test_without_the_guard_nothing_is_attempted_and_git_config_is_unchanged(self) -> None:
        subprocess.run(["git", "init", "-q", str(self.root)], check=True)
        self.assertIsNone(check.activate_git_hooks(self.root))
        hooks_path = subprocess.run(
            ["git", "-C", str(self.root), "config", "--get", "core.hooksPath"],
            capture_output=True,
            text=True,
            check=False,
        )
        self.assertEqual(hooks_path.stdout, "")

    def test_the_guard_s_notice_is_printed_with_a_check_prefix_and_the_gates_still_run(self) -> None:
        self.with_guard()
        (self.root / ".git").mkdir()
        out = io.StringIO()
        with (
            mock.patch.object(check, "gates", return_value=[]) as gates,
            mock.patch.object(check, "run_gates", return_value=0) as run_gates,
            contextlib.redirect_stdout(out),
        ):
            self.assertEqual(check.main([], root=self.root), 0)
        self.assertIn("check: Activated the repository's git hooks (stand-in).", out.getvalue())
        gates.assert_called_once()
        run_gates.assert_called_once_with([], self.root)


CHECK_PATHS = ROOT / "scripts" / "check-paths.toml"

GATE_PATHS = [
    "src",
    "tests",
    "scripts/*.mjs",
    "astro.config.mjs",
    "playwright.config.ts",
    "vitest.config.ts",
    "package.json",
]
"""What the gates read, besides the packages: the site, its tests, its scripts and its config."""


def gate_sources(root: Path) -> list[Path]:
    """The files under GATE_PATHS that git would commit: tracked, or new and not ignored (design D1).

    Raises when git can't list them, rather than reading every file or none (design D2).
    """
    try:
        listed = subprocess.run(
            ["git", "-C", str(root), "ls-files", "-z", "--cached", "--others", "--exclude-standard",
             "--", *GATE_PATHS],
            capture_output=True,
            text=True,
            check=False,
        )
    except FileNotFoundError:
        raise RuntimeError(f"git couldn't list the gate sources in {root}: git isn't on PATH") from None
    if listed.returncode != 0:
        raise RuntimeError(f"git couldn't list the gate sources in {root}: {listed.stderr.strip()}")
    return [root / path for path in sorted(set(listed.stdout.split("\0"))) if path]


def naming(root: Path, needles: set[str]) -> list[str]:
    """Each gate source under root that names a needle, outside URLs."""
    return [
        f"{source.relative_to(root)} names {needle}"
        for source in gate_sources(root)
        if source.is_file()
        for text in [re.sub(r"https?://\S+", "", source.read_text(errors="ignore"))]
        for needle in sorted(needles)
        if needle in text
    ]


def declaration() -> dict:
    import tomllib

    return tomllib.loads(CHECK_PATHS.read_text())


def skipped_files(entry: str) -> list[str]:
    """The files a skip entry covers today, as repository-relative paths."""
    if entry.endswith("/**"):
        base = ROOT / entry[:-3]
        return sorted(p.relative_to(ROOT).as_posix() for p in base.rglob("*") if p.is_file())
    return [entry]


class CheckPaths(unittest.TestCase):
    def test_the_declaration_is_version_1_skips_claude_and_scopes_the_planning_files(self) -> None:
        data = declaration()
        self.assertEqual(data["version"], 1)
        self.assertEqual(data["skip"]["paths"], [".claude/**"])
        self.assertEqual(
            data["scopes"],
            {"planning": {"paths": ["openspec/**", "docs/superpowers/**", "CLAUDE.md"]}},
        )

    def test_the_check_knows_exactly_the_scopes_the_declaration_declares(self) -> None:
        # The guard passes `--scope <name>` for each declared scope a commit's paths are in, so a
        # scope check.py doesn't know would fail every such commit, and one it knows but the
        # declaration doesn't is never run (planning-scope design D3).
        self.assertEqual(sorted(check.SCOPES), sorted(declaration().get("scopes", {})))

    def test_no_gate_source_names_a_skipped_or_planning_file(self) -> None:
        # The guard skips the check for a commit that stages only skipped paths, and runs only the
        # complexity, size and OpenSpec gates for one of planning paths, so any other gate that read
        # one could break unchecked until CI (design D5; planning-scope design D3;
        # check-pinned-openspec design D7). Directory entries are also matched by their
        # prefix (`openspec/`); docs/ only by its files, since the site's routes say /docs/. URLs
        # are left out: a link to another repository's CONTRIBUTING.md isn't this one's file. Only
        # what git would commit is a source: the docs a build fetches from troupe are ignored, and
        # troupe holds them to their own rules.
        data = declaration()
        needles = set()
        unread = data["skip"]["paths"] + [
            entry for scope in data.get("scopes", {}).values() for entry in scope["paths"]
        ]
        for entry in unread:
            needles.update(skipped_files(entry))
            if entry.endswith("/**") and entry != "docs/**":
                needles.add(entry[:-2])
        self.assertEqual(naming(ROOT, needles), [])

    @unittest.skipUnless(
        (ROOT / "scripts" / "guard.py").exists(), "the guard isn't delivered yet"
    )
    def test_no_file_the_size_gate_measures_is_skipped(self) -> None:
        # Ported from troupe-run/infrastructure's scripts/tests/test_guard_check_paths.py (#548). A
        # skipped path runs no gate before a commit, so a file the size gate measures must be in a
        # scope or in no group (planning-scope design D5; #214). Text files only, as git sees them
        # (`git grep -I`), since the size gate doesn't measure binary ones.
        import guard
        import quality_gates

        skip = guard.check_paths(CHECK_PATHS.read_text(encoding="utf-8")).skip
        size = quality_gates.read_config(ROOT).size
        assert size is not None
        listed = subprocess.run(
            ["git", "grep", "-I", "--name-only", "-z", "-e", ""],
            cwd=ROOT, capture_output=True, check=True, env=guard._git_env(),
        ).stdout.decode()  # fmt: skip
        delivered = quality_gates.delivered_paths(ROOT)
        measured = [
            path
            for path in listed.split("\0")
            if path and path not in delivered and not quality_gates.excluded(path, size.exclude)
        ]
        self.assertTrue(measured, "the size gate measures some tracked file")
        skipped = [
            f"{path} (skipped by `{entry}`)"
            for path in measured
            for entry in skip
            if guard.check_scope([path], guard.CheckPaths(skip=(entry,), scopes=())).label == "none"
        ]
        self.assertFalse(
            skipped,
            "the size gate measures these, but the commit check skips them:\n" + "\n".join(skipped),
        )

    @unittest.skipUnless(
        (ROOT / "scripts" / "guard.py").exists(), "the guard isn't delivered yet"
    )
    def test_the_guard_scopes_a_planning_commit_skips_a_claude_one_and_fully_checks_src(
        self,
    ) -> None:
        import guard

        parsed = guard.check_paths(CHECK_PATHS.read_text())
        for paths in (
            ["openspec/changes/x/tasks.md"],
            ["openspec/specs/quality-check/spec.md", "docs/superpowers/plans/p.md", "CLAUDE.md"],
            ["CLAUDE.md", ".claude/skills/x/SKILL.md"],
        ):
            with self.subTest(paths=paths):
                scope = guard.check_scope(paths, parsed)
                self.assertFalse(scope.full)
                self.assertEqual(scope.args, ("--scope", "planning"))
        only_claude = guard.check_scope([".claude/skills/x/SKILL.md"], parsed)
        self.assertFalse(only_claude.full)
        self.assertEqual(only_claude.names, ())
        mixed = guard.check_scope(["openspec/changes/x/tasks.md", "src/pages/index.astro"], parsed)
        self.assertTrue(mixed.full)


class GateSources(unittest.TestCase):
    """Which files count as a gate's sources, in a throwaway repository (spec: quality-check)."""

    def setUp(self) -> None:
        self.root = Path(self.enterContext(tempfile.TemporaryDirectory()))
        subprocess.run(["git", "init", "-q", str(self.root)], check=True)
        (self.root / ".gitignore").write_text("src/content/docs/docs/\n")
        (self.root / "src" / "content" / "docs" / "docs").mkdir(parents=True)

    def write(self, path: str) -> None:
        (self.root / path).write_text("A run doesn't load the theatre's CLAUDE.md.\n")

    def test_a_tracked_file_under_src_naming_claude_md_is_reported(self) -> None:
        self.write("src/tracked.md")
        subprocess.run(["git", "-C", str(self.root), "add", "src/tracked.md"], check=True)
        self.assertEqual(naming(self.root, {"CLAUDE.md"}), ["src/tracked.md names CLAUDE.md"])

    def test_a_new_untracked_file_under_src_naming_claude_md_is_reported(self) -> None:
        self.write("src/new.md")
        self.assertEqual(naming(self.root, {"CLAUDE.md"}), ["src/new.md names CLAUDE.md"])

    def test_a_fetched_docs_page_git_ignores_naming_claude_md_isn_t_reported(self) -> None:
        self.write("src/content/docs/docs/first-performance.md")
        self.assertEqual(naming(self.root, {"CLAUDE.md"}), [])


class GateSourcesWithoutGit(unittest.TestCase):
    def setUp(self) -> None:
        self.root = Path(self.enterContext(tempfile.TemporaryDirectory()))
        (self.root / "src").mkdir()
        (self.root / "src" / "page.md").write_text("CLAUDE.md\n")

    def test_a_tree_that_isn_t_a_git_checkout_fails_saying_git_couldn_t_list_the_sources(self) -> None:
        # git's own reason follows; it's worded in git's language, so only the directory is matched.
        with self.assertRaisesRegex(
            RuntimeError, f"git couldn't list the gate sources in {re.escape(str(self.root))}: ."
        ):
            gate_sources(self.root)

    def test_without_git_on_path_it_fails_saying_git_couldn_t_list_the_sources(self) -> None:
        with mock.patch.dict(os.environ, {"PATH": str(self.root / "src")}):
            with self.assertRaisesRegex(RuntimeError, "git couldn't list the gate sources in .*git isn't on PATH"):
                gate_sources(self.root)


if __name__ == "__main__":
    unittest.main()
