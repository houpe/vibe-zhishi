#!/usr/bin/env python3
"""Static checks for this skill package; no rendering, no network.

    python3 scripts/validate.py

Checks the SKILL.md front matter, that every bundled file SKILL.md names exists, Python and shell syntax,
the starter's JS syntax (when node is on PATH), and that no personal home path slipped into the package."""
import re
import shutil
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
REQUIRED = ["SKILL.md", "README.md", "LICENSE", "agents/openai.yaml", "assets/starter/index.html",
            "assets/starter/assets/fonts/OFL.txt"]
TEXT = {".md", ".py", ".sh", ".js", ".html", ".yaml", ".yml", ".json", ".txt"}
HOME_PATH = re.compile("/" + r"(?:Users|home)/[A-Za-z0-9._-]+")


def main():
    errors = []
    for rel in REQUIRED:
        if not (ROOT / rel).is_file():
            errors.append(f"missing {rel}")

    skill = (ROOT / "SKILL.md").read_text(encoding="utf-8")
    front = re.match(r"---\n(.*?)\n---\n", skill, re.S)
    if not front:
        errors.append("SKILL.md has no front matter")
    else:
        if not re.search(r"^name: vibe-zhishi$", front.group(1), re.M):
            errors.append("SKILL.md front matter: name must be vibe-zhishi")
        if not re.search(r"^description:", front.group(1), re.M):
            errors.append("SKILL.md front matter: no description")

    for rel in sorted(set(re.findall(r"`((?:references|scripts)/[\w.-]+\.\w+|assets/starter/)`", skill))):
        if not (ROOT / rel).exists():
            errors.append(f"SKILL.md names {rel}, which does not exist")

    for p in sorted((ROOT / "scripts").glob("*.py")):
        try:
            compile(p.read_text(encoding="utf-8"), p.name, "exec")
        except SyntaxError as e:
            errors.append(f"{p.name}:{e.lineno}: {e.msg}")

    for p in sorted((ROOT / "scripts").glob("*.sh")):
        shell = "bash" if p.read_text(encoding="utf-8").startswith("#!/bin/bash") else "sh"
        r = subprocess.run([shell, "-n", str(p)], capture_output=True, text=True)
        if r.returncode:
            errors.append(f"{p.name}: {r.stderr.strip()}")

    node = shutil.which("node")
    for p in sorted((ROOT / "assets/starter/js").glob("*.js")) if node else []:
        r = subprocess.run([node, "--check", str(p)], capture_output=True, text=True)
        if r.returncode:
            errors.append(f"{p.name}: {r.stderr.strip().splitlines()[-1]}")

    for p in sorted(ROOT.rglob("*")):
        if p.suffix in TEXT and p.is_file() and ".git" not in p.parts:
            for n, line in enumerate(p.read_text(encoding="utf-8").splitlines(), 1):
                if HOME_PATH.search(line):
                    errors.append(f"{p.relative_to(ROOT)}:{n}: personal path {HOME_PATH.search(line).group(0)}")

    for e in errors:
        print("ERROR", e)
    print(f"{'FAILED' if errors else 'OK'}: {len(errors)} problem(s)" + ("" if node else " (node not found: JS not checked)"))
    return 1 if errors else 0


if __name__ == "__main__":
    sys.exit(main())
