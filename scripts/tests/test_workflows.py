"""website's own workflows run its scripts on the supported Python (spec: quality-check, "website's own
workflows run scripts on the supported Python"; delivery-entry design D5).

Workflows troupe-run/infrastructure delivers are pinned at their source, so the ones
.github/guard-delivery.json lists, read when the test runs, are left out. The YAML is read line by line:
standard library only, like the other script tests.
"""

import json
import re
import tempfile
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
MANIFEST = ".github/guard-delivery.json"
PINNED = "uv run --no-config --no-project --python 3.15"

BARE_PYTHON = re.compile(r"(?<![\w./-])python3?(?![\w.-])")
SCRIPT = re.compile(r"\bscripts/([\w-]+)\.py\b")
JOB = re.compile(r"^  ([\w-]+):\s*$")
SETUP_UV = "astral-sh/setup-uv@"


def own_workflows(root: Path) -> list[Path]:
    """website's workflows: every one under .github/workflows/ the delivery manifest doesn't list."""
    manifest = root / MANIFEST
    delivered = set(json.loads(manifest.read_text())["files"]) if manifest.exists() else set()
    workflows = sorted((root / ".github" / "workflows").glob("*.y*ml"))
    return [path for path in workflows if path.relative_to(root).as_posix() not in delivered]


def line_problems(name: str, number: int, line: str) -> list[str]:
    """What's wrong with one uncommented line: python run without uv, or a script not pinned."""
    where = f"{name}:{number}"
    if BARE_PYTHON.search(line) and "uv run" not in line:
        return [f"{where}: runs the runner's Python; run it through `{PINNED}`: {line.strip()}"]
    script = SCRIPT.search(line)
    # check.py takes its Python from its own inline metadata (delivery-entry design D3).
    if "uv run" in line and script and script.group(1) != "check" and PINNED not in line:
        return [f"{where}: runs a script without `{PINNED}`: {line.strip()}"]
    return []


def problems(name: str, text: str) -> list[str]:
    """Each line of one workflow that runs a script off the pinned Python, and each job that runs uv
    without setting it up, as `<file>:<line>: <what>`."""
    found: list[str] = []
    in_jobs = False
    job: str | None = None
    jobs: dict[str, tuple[bool, int | None]] = {}  # job -> (sets up uv, first `uv run` line)
    for number, line in enumerate(text.splitlines(), start=1):
        if not line.strip() or line.lstrip().startswith("#"):
            continue
        if not line.startswith(" "):
            in_jobs, job = line.rstrip() == "jobs:", None
            continue
        if in_jobs and (key := JOB.match(line)):
            job = key.group(1)
            jobs[job] = (False, None)
            continue
        found += line_problems(name, number, line)
        if job is not None:
            sets_up, first_uv = jobs[job]
            jobs[job] = (
                sets_up or SETUP_UV in line,
                first_uv if first_uv is not None or "uv run" not in line else number,
            )
    for job_name, (sets_up, first_uv) in jobs.items():
        if first_uv is not None and not sets_up:
            found.append(f"{name}:{first_uv}: job {job_name} runs uv but doesn't set it up ({SETUP_UV}...)")
    return found


class OwnWorkflows(unittest.TestCase):
    def test_website_s_own_workflows_run_scripts_on_the_pinned_python(self) -> None:
        workflows = own_workflows(ROOT)
        self.assertIn(ROOT / ".github" / "workflows" / "ci.yml", workflows)
        found = [problem for path in workflows for problem in problems(path.name, path.read_text())]
        self.assertEqual(found, [])

    def test_the_workflows_the_manifest_lists_are_left_out(self) -> None:
        delivered = set(json.loads((ROOT / MANIFEST).read_text())["files"])
        names = {path.relative_to(ROOT).as_posix() for path in own_workflows(ROOT)}
        self.assertTrue(any(path.startswith(".github/workflows/") for path in delivered))
        self.assertEqual(names & delivered, set())

    def test_a_newly_delivered_workflow_is_left_out_with_no_edit_here(self) -> None:
        with tempfile.TemporaryDirectory() as scratch:
            root = Path(scratch)
            (root / ".github" / "workflows").mkdir(parents=True)
            for name in ("ours.yml", "fresh.yml"):
                (root / ".github" / "workflows" / name).write_text("jobs:\n")
            (root / MANIFEST).write_text(json.dumps({"files": [".github/workflows/fresh.yml"]}))
            self.assertEqual([path.name for path in own_workflows(root)], ["ours.yml"])


def workflow(*steps: str, setup_uv: bool = True) -> str:
    uv = ["      - uses: astral-sh/setup-uv@68559e99cc807c1eb7e9238fd43a15bba460eec2 # v10.3.3"] if setup_uv else []
    return "\n".join(["on: push", "jobs:", "  one:", "    steps:", *uv, *steps, ""])


class Problems(unittest.TestCase):
    def test_a_bare_python3_call_is_named_with_its_file_and_line(self) -> None:
        text = workflow("      - run: python3 scripts/queue_passed.py --sha x")
        self.assertEqual(len(found := problems("ci.yml", text)), 1)
        self.assertTrue(found[0].startswith("ci.yml:6: runs the runner's Python"), found)

    def test_a_python_shell_is_named(self) -> None:
        text = workflow("      - shell: python", "        run: print(1)")
        self.assertTrue(problems("x.yml", text)[0].startswith("x.yml:6:"))

    def test_a_pinned_call_passes(self) -> None:
        text = workflow(f"      - run: {PINNED} scripts/quality_gates.py report")
        self.assertEqual(problems("x.yml", text), [])

    def test_check_py_takes_its_python_from_the_script(self) -> None:
        self.assertEqual(problems("x.yml", workflow("      - run: uv run scripts/check.py --base x")), [])

    def test_another_script_through_uv_without_the_pin_is_named(self) -> None:
        found = problems("x.yml", workflow("      - run: uv run scripts/queue_passed.py"))
        self.assertTrue(found[0].startswith("x.yml:6: runs a script without"), found)

    def test_a_script_pinned_to_the_old_python_is_named(self) -> None:
        old = "uv run --no-config --no-project --python 3.14"
        found = problems("dependency-report.yml", workflow(f"      - run: {old} scripts/quality_gates.py report"))
        self.assertEqual(len(found), 1, found)
        self.assertTrue(found[0].startswith("dependency-report.yml:6: runs a script without"), found)

    def test_a_comment_is_ignored(self) -> None:
        self.assertEqual(problems("x.yml", workflow("      # python3 scripts/queue_passed.py")), [])

    def test_a_job_that_runs_uv_without_setting_it_up_is_named(self) -> None:
        text = workflow(f"      - run: {PINNED} scripts/queue_passed.py", setup_uv=False)
        self.assertEqual(problems("x.yml", text), [f"x.yml:5: job one runs uv but doesn't set it up ({SETUP_UV}...)"])

    def test_one_job_s_setup_doesn_t_count_for_another(self) -> None:
        text = workflow("      - run: echo") + "\n".join(
            ["  two:", "    steps:", f"      - run: {PINNED} scripts/queue_passed.py", ""]
        )
        self.assertEqual(len(found := problems("x.yml", text)), 1)
        self.assertIn("job two", found[0])


if __name__ == "__main__":
    unittest.main()
