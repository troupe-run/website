"""The openspec strict gate validates with exactly guard.yml's pin, or refuses naming the pin and
the fix (spec: openspec-gate; check-pinned-openspec design D1-D6). Stand-in `which` and `run` keep
every test in its process; the real OpenSpec is exercised by hand (tasks 2.2).

Standard library only, like the rest of scripts/tests/: a port of troupe-run/troupe's pytest tests
(scripts/tests/unit/test_openspec_pinned.py there), with its Hypothesis property as a loop over
versions.
"""

import io
import json
import random
import subprocess
import sys
import tempfile
import unittest
from collections.abc import Sequence
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / "scripts"))
import guard  # noqa: E402
import openspec_pinned  # noqa: E402

PIN = "2.0.0"
LOCAL = "/bin/openspec"
NPX = "/bin/npx"
NPX_COMMAND = (NPX, "--yes", "--prefer-offline", f"@fission-ai/openspec@{PIN}")


def guard_yml(root: Path, *pin_lines: str) -> None:
    workflows = root / ".github" / "workflows"
    workflows.mkdir(parents=True, exist_ok=True)
    body = "\n".join(["name: guard", "jobs:", "  guard:", "    env:", *pin_lines, ""])
    (workflows / "guard.yml").write_text(body, encoding="utf-8")


def report(*items: tuple[str, str, bool, list[dict[str, str]]]) -> str:
    entries = [
        {"id": name, "type": kind, "valid": valid, "issues": issues}
        for kind, name, valid, issues in items
    ]
    return json.dumps({"items": entries})


VALID = report(("spec", "runs", True, []), ("change", "a-change", True, []))
TOO_LONG = report(
    ("spec", "runs", True, []),
    (
        "change",
        "a-change",
        False,
        [
            {
                "level": "ERROR",
                "path": "runs/spec.md",
                "message": "Requirement text is too long (max 500 characters)",
            }
        ],
    ),
)


class Stand:
    """Stand-in executables: what's on PATH, and what each command prints."""

    def __init__(self, on_path: dict[str, str], answers: dict[tuple[str, ...], object]) -> None:
        self.on_path = on_path
        self.answers = answers
        self.calls: list[tuple[tuple[str, ...], float]] = []

    def which(self, name: str) -> str | None:
        return self.on_path.get(name)

    def run(
        self, command: Sequence[str], cwd: Path, timeout: float
    ) -> subprocess.CompletedProcess[str]:
        key = tuple(command)
        self.calls.append((key, timeout))
        answer = self.answers[key]
        if isinstance(answer, BaseException):
            raise answer
        assert isinstance(answer, tuple)
        status, stdout, stderr = answer
        return subprocess.CompletedProcess(list(command), status, stdout, stderr)

    def validated(self) -> bool:
        return any(key[-5:] == openspec_pinned.VALIDATE for key, _ in self.calls)


class Base(unittest.TestCase):
    def setUp(self) -> None:
        self.tmp = Path(self.enterContext(tempfile.TemporaryDirectory()))
        self.root = self.tmp / "root"
        self.root.mkdir()
        guard_yml(self.root, f"      OPENSPEC_VERSION: {PIN}")
        (self.root / "openspec").mkdir()

    def gate(
        self, stand: Stand, env: dict[str, str] | None = None, root: Path | None = None
    ) -> tuple[int, str]:
        out = io.StringIO()
        code = openspec_pinned.main(root or self.root, env or {}, stand.which, stand.run, out)
        return code, out.getvalue()

    def strict(self, stand: Stand) -> tuple[list[str], guard.Decision]:
        """The notes and decision the delivered guard.openspec_strict gives for the gate's inputs,
        through a fresh copy of the same stand-ins. A test expects these rather than copying the
        guard's wording, so a rewording in troupe-run/infrastructure doesn't fail it (#260)."""
        fresh = Stand(stand.on_path, stand.answers)
        notes: list[str] = []
        decision = guard.openspec_strict(
            self.root,
            guard.OpenSpecScope(everything=True),
            run=openspec_pinned.pinned_runner(PIN, fresh.which, fresh.run),
            notes=notes,
        )
        return notes, decision

    def assert_printed(self, out: str, notes: list[str], decision: guard.Decision) -> None:
        """The gate printed what the guard said: every note, and the refusal when it refuses."""
        self.assertTrue(notes)
        for note in notes:
            self.assertIn(note, out)
        if decision.refused:
            self.assertIn(decision.text(), out)


class ReadingThePin(Base):
    """Design D3."""

    def test_the_pin_is_read_from_guard_yml_plain_quoted_or_commented(self) -> None:
        for line in (
            "      OPENSPEC_VERSION: 2.0.0",
            '      OPENSPEC_VERSION: "2.0.0"',
            "      OPENSPEC_VERSION: '2.0.0'",
            "      OPENSPEC_VERSION: 2.0.0 # moved by pull request",
        ):
            with self.subTest(line=line):
                guard_yml(self.tmp, line)
                self.assertEqual(openspec_pinned.read_pin(self.tmp), "2.0.0")

    def test_the_pin_file_is_the_guards_own_constant(self) -> None:
        self.assertEqual(guard.OPENSPEC_PIN, ".github/workflows/guard.yml")

    def test_a_missing_guard_yml_is_refused_naming_the_file_and_its_source(self) -> None:
        with self.assertRaises(openspec_pinned.PinError) as refused:
            openspec_pinned.read_pin(self.tmp)
        self.assertIn(".github/workflows/guard.yml doesn't exist", str(refused.exception))
        self.assertIn("troupe-run/infrastructure", str(refused.exception))

    def test_a_malformed_pin_is_refused_naming_what_was_found(self) -> None:
        for lines, said in (
            ((), "sets it 0 times (none)"),
            (
                ("      OPENSPEC_VERSION: 2.0.0", "      OPENSPEC_VERSION: 2.1.0"),
                "sets it 2 times ('2.0.0', '2.1.0')",
            ),
            (("      OPENSPEC_VERSION: ^2.0.0",), "'^2.0.0', which isn't an exact version"),
            (("      OPENSPEC_VERSION: latest",), "'latest', which isn't an exact version"),
            (("      OPENSPEC_VERSION:",), "'', which isn't an exact version"),
            (("      OPENSPEC_VERSION: 2.0",), "'2.0', which isn't an exact version"),
        ):
            with self.subTest(lines=lines):
                guard_yml(self.tmp, *lines)
                with self.assertRaises(openspec_pinned.PinError) as refused:
                    openspec_pinned.read_pin(self.tmp)
                self.assertIn(".github/workflows/guard.yml", str(refused.exception))
                self.assertIn(said, str(refused.exception))
                self.assertIn("troupe-run/infrastructure", str(refused.exception))

    def test_any_exact_version_is_read_back_as_written(self) -> None:
        # troupe's Hypothesis property, as a seeded loop: the standard library only here.
        rng = random.Random(216)
        versions = ["0.0.0", "999.999.999"] + [
            ".".join(str(rng.randrange(1000)) for _ in range(3)) for _ in range(200)
        ]
        for version in versions:
            with self.subTest(version=version):
                guard_yml(self.tmp, f"      OPENSPEC_VERSION: {version}")
                self.assertEqual(openspec_pinned.read_pin(self.tmp), version)

    def test_a_malformed_pin_fails_the_gate_without_running_anything(self) -> None:
        guard_yml(self.root, "      OPENSPEC_VERSION: ^2.0.0")
        stand = Stand({"npx": NPX}, {})
        code, out = self.gate(stand)
        self.assertEqual(code, 1)
        self.assertTrue(out.startswith("openspec strict: "))
        self.assertIn("'^2.0.0'", out)
        self.assertEqual(stand.calls, [])


class FindingThePinnedVersion(Base):
    """Design D4, D5."""

    def test_an_openspec_on_path_at_the_pin_runs_the_validation(self) -> None:
        stand = Stand(
            {"openspec": LOCAL, "npx": NPX},
            {
                (LOCAL, "--version"): (0, f"{PIN}\n", ""),
                (LOCAL, *openspec_pinned.VALIDATE): (0, VALID, ""),
            },
        )
        code, out = self.gate(stand)
        self.assertEqual(code, 0)
        notes, decision = self.strict(stand)
        self.assertFalse(decision.refused)
        self.assert_printed(out, notes, decision)
        self.assertTrue(all(key[0] == LOCAL for key, _ in stand.calls))
        self.assertEqual(
            {limit for _, limit in stand.calls}, {guard.OPENSPEC_TIMEOUT_SECONDS}
        )

    def test_an_openspec_on_path_at_another_version_gives_way_to_npx_at_the_pin(self) -> None:
        stand = Stand(
            {"openspec": LOCAL, "npx": NPX},
            {
                (LOCAL, "--version"): (0, "2.4.0\n", ""),
                (*NPX_COMMAND, "--version"): (0, f"{PIN}\n", ""),
                (*NPX_COMMAND, *openspec_pinned.VALIDATE): (0, VALID, ""),
            },
        )
        code, _ = self.gate(stand)
        self.assertEqual(code, 0)
        validate = [key for key, _ in stand.calls if key[-5:] == openspec_pinned.VALIDATE]
        self.assertEqual(validate, [(*NPX_COMMAND, *openspec_pinned.VALIDATE)])
        npx_limits = {limit for key, limit in stand.calls if key[0] == NPX}
        self.assertEqual(npx_limits, {openspec_pinned.NPX_TIMEOUT_SECONDS})

    def test_a_requirement_a_later_version_accepts_fails_at_the_pin_naming_it(self) -> None:
        stand = Stand(
            {"openspec": LOCAL, "npx": NPX},
            {
                (LOCAL, "--version"): (0, "2.3.0\n", ""),
                (*NPX_COMMAND, "--version"): (0, f"{PIN}\n", ""),
                (*NPX_COMMAND, *openspec_pinned.VALIDATE): (1, TOO_LONG, ""),
            },
        )
        code, out = self.gate(stand)
        self.assertEqual(code, 1)
        notes, decision = self.strict(stand)
        self.assertEqual(decision.rule, guard.OPENSPEC_RULE)
        self.assertTrue(decision.refused)
        self.assert_printed(out, notes, decision)
        # The failing item and OpenSpec's own message, both this test's values, reach the output.
        self.assertIn("a-change", out)
        self.assertIn("Requirement text is too long (max 500 characters)", out)

    def test_no_npx_and_no_openspec_at_the_pin_is_refused_naming_both_fixes(self) -> None:
        stand = Stand({"openspec": LOCAL}, {(LOCAL, "--version"): (0, "2.4.0\n", "")})
        code, out = self.gate(stand)
        self.assertEqual(code, 1)
        self.assertIn(
            "OpenSpec 2.0.0, the version .github/workflows/guard.yml pins, isn't on PATH", out
        )
        self.assertIn("(the OpenSpec on PATH reports 2.4.0), and npx isn't either", out)
        self.assertIn("Install Node", out)
        self.assertIn("npm install --global @fission-ai/openspec@2.0.0", out)
        self.assertFalse(stand.validated())

    def test_nothing_on_path_is_refused_the_same_way(self) -> None:
        code, out = self.gate(Stand({}, {}))
        self.assertEqual(code, 1)
        self.assertIn("isn't on PATH, and npx isn't either", out)

    def test_npx_offline_without_the_pin_cached_is_refused_with_its_error_and_the_fix(
        self,
    ) -> None:
        npm_error = "npm error code ENOTCACHED\n" + "x" * 600 + "\nno cached response is available."
        stand = Stand({"npx": NPX}, {(*NPX_COMMAND, "--version"): (1, "", npm_error)})
        code, out = self.gate(stand)
        self.assertEqual(code, 1)
        self.assertIn("npx couldn't run OpenSpec 2.0.0", out)
        self.assertIn("it exited 1", out)
        self.assertIn("no cached response is available.", out)
        self.assertNotIn("ENOTCACHED", out)  # only the error's last 500 characters
        self.assertIn("run the check once online so npm caches the pin", out)
        self.assertIn("npm install --global @fission-ai/openspec@2.0.0", out)
        self.assertFalse(stand.validated())

    def test_npx_that_reports_another_version_is_refused_naming_both(self) -> None:
        stand = Stand({"npx": NPX}, {(*NPX_COMMAND, "--version"): (0, "2.4.0\n", "")})
        code, out = self.gate(stand)
        self.assertEqual(code, 1)
        self.assertIn("asked for OpenSpec 2.0.0", out)
        self.assertIn("what ran reports 2.4.0", out)
        self.assertFalse(stand.validated())

    def test_a_broken_openspec_on_path_gives_way_to_npx(self) -> None:
        stand = Stand(
            {"openspec": LOCAL, "npx": NPX},
            {
                (LOCAL, "--version"): (1, "", "boom"),
                (*NPX_COMMAND, "--version"): (0, f"{PIN}\n", ""),
                (*NPX_COMMAND, *openspec_pinned.VALIDATE): (0, VALID, ""),
            },
        )
        self.assertEqual(self.gate(stand)[0], 0)

    def test_a_validation_that_runs_too_long_fails_naming_the_limit(self) -> None:
        stand = Stand(
            {"npx": NPX},
            {
                (*NPX_COMMAND, "--version"): (0, f"{PIN}\n", ""),
                (*NPX_COMMAND, *openspec_pinned.VALIDATE): subprocess.TimeoutExpired("npx", 180.0),
            },
        )
        code, out = self.gate(stand)
        self.assertEqual(code, 1)
        self.assertIn("ran for more than 180 seconds", out)

    def test_a_version_check_that_runs_too_long_fails_without_validating(self) -> None:
        stand = Stand(
            {"openspec": LOCAL},
            {(LOCAL, "--version"): subprocess.TimeoutExpired("openspec", 60.0)},
        )
        code, out = self.gate(stand)
        self.assertEqual(code, 1)
        self.assertIn(f"ran for more than {guard.OPENSPEC_TIMEOUT_SECONDS:g} seconds", out)
        self.assertFalse(stand.validated())

    def test_an_unreadable_report_fails_rather_than_passes(self) -> None:
        stand = Stand(
            {"openspec": LOCAL},
            {
                (LOCAL, "--version"): (0, f"{PIN}\n", ""),
                (LOCAL, *openspec_pinned.VALIDATE): (0, "not json", "oops"),
            },
        )
        code, out = self.gate(stand)
        self.assertEqual(code, 1)
        _, decision = self.strict(stand)
        self.assertEqual(decision.rule, guard.OPENSPEC_RULE)
        self.assertTrue(decision.refused)
        self.assertIn(decision.text(), out)
        self.assertIn("oops", out)  # OpenSpec's error output, this test's value

    def test_openspec_runs_with_telemetry_off_and_no_token(self) -> None:
        env = openspec_pinned.quiet_env({"PATH": "/bin", "GITHUB_TOKEN": "secret"})
        self.assertEqual(env, {"PATH": "/bin", "OPENSPEC_TELEMETRY": "0", "DO_NOT_TRACK": "1"})


class OnCI(Base):
    """Design D6."""

    def test_on_github_actions_the_gate_says_the_guard_job_validates_and_runs_nothing(
        self,
    ) -> None:
        stand = Stand({}, {})
        code, out = self.gate(stand, {"GITHUB_ACTIONS": "true"}, root=self.tmp)
        self.assertEqual(code, 0)
        self.assertEqual(out.strip(), openspec_pinned.CI_NOTE)
        self.assertIn("the guard job validates OpenSpec at the same pin", out)
        self.assertEqual(stand.calls, [])


if __name__ == "__main__":
    unittest.main()
