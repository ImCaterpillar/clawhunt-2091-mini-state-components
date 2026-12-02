"""Build and verify a clean copy without changing the retained screenshots."""

import os
from pathlib import Path
import shutil
import subprocess
from tempfile import TemporaryDirectory


SOURCE = Path(__file__).resolve().parent
PROJECT_FILES = (
    "README.md", "package.json", "pnpm-lock.yaml", "pnpm-workspace.yaml",
    "project.config.json", "tsconfig.json",
)
PROJECT_DIRECTORIES = ("miniprogram", "scripts", "tests")


def main():
    with TemporaryDirectory(prefix="mini-states-") as temporary:
        project = Path(temporary)
        for name in PROJECT_FILES:
            shutil.copy2(SOURCE / name, project / name)
        for name in PROJECT_DIRECTORIES:
            shutil.copytree(SOURCE / name, project / name)
        install = ["pnpm", "install", "--frozen-lockfile"]
        if os.environ.get("MINI_STATES_OFFLINE") == "1":
            install.append("--offline")
        for command in (install, ["pnpm", "test"], ["pnpm", "run", "test:browser"]):
            subprocess.run(command, cwd=project, check=True, timeout=180)
        screenshots = tuple((project / "evidence" / "screenshots").glob("*.png"))
        if len(screenshots) != 11:
            raise RuntimeError(f"Expected 11 screenshots, found {len(screenshots)}")
        print("Clean build, component tests and 11 browser screenshots verified.")


if __name__ == "__main__":
    main()
