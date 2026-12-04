"""Publish the current playable NARA Rescue files to testing-XR."""

from pathlib import Path
import shutil
import subprocess
import tempfile


ROOT = Path(__file__).resolve().parents[1]
REMOTE = "https://github.com/seippppp/testing-XR.git"
BRANCH = "main"
GAME_FILES = (
    ".gitignore", "index.html", "model-viewer.html", "package.json",
    "package-lock.json", "src", "assets", "docs/ASSET-GUIDE.md",
    "docs/GAME-GUIDE.md", "tools/serve.mjs", "tools/quest.mjs",
    "tools/validate-assets.mjs", "tools/nara-vr-demo.template",
    "tools/push_testing_xr.py",
)


def git(repo, *args, capture=False):
    return subprocess.run(
        ["git", "-C", str(repo), *args],
        check=True, text=True, encoding="utf-8", capture_output=capture,
    ).stdout


def main():
    files = git(
        ROOT, "ls-files", "-z", "--cached", "--others", "--exclude-standard",
        "--", *GAME_FILES, capture=True,
    ).split("\0")
    with tempfile.TemporaryDirectory(prefix="nara-testing-xr-") as tmp:
        checkout = Path(tmp)
        git(checkout, "clone", "--depth", "1", "--branch", BRANCH, REMOTE, ".")
        for file in filter(None, files):
            source = ROOT / file
            if source.is_file():
                target = checkout / file
                target.parent.mkdir(parents=True, exist_ok=True)
                shutil.copyfile(source, target)

        git(checkout, "add", "--all")
        if not git(checkout, "diff", "--cached", "--name-only", capture=True):
            print("Versi game di testing-XR sudah terbaru.")
            return

        name = git(ROOT, "config", "user.name", capture=True).strip()
        email = git(ROOT, "config", "user.email", capture=True).strip()
        git(checkout, "-c", f"user.name={name}", "-c", f"user.email={email}",
            "commit", "-m", "Update NARA Rescue testing build")
        git(checkout, "push", "origin", BRANCH)
        print("GitHub Pages: https://seippppp.github.io/testing-XR/")


if __name__ == "__main__":
    main()
