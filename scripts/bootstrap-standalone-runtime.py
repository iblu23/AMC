#!/usr/bin/env python3
from __future__ import annotations

import argparse
import os
import subprocess
import sys
import venv
from pathlib import Path


ROOT = Path(__file__).resolve().parents[1]
DEFAULT_VENV_BY_PROFILE = {
    "modern": ROOT / ".venv-standalone-modern",
    "legacy": ROOT / ".venv-standalone-legacy",
}
REQUIREMENTS_BY_PROFILE = {
    "modern": ROOT / "requirements-standalone-modern.txt",
    "legacy": ROOT / "requirements-standalone-legacy.txt",
}
VERIFY_IMPORTS = {
    "modern": [
        "langchain",
        "langchain_openai",
        "langchain_text_splitters",
        "langchain_chroma",
        "openai",
        "chromadb",
    ],
    "legacy": [
        "langchain",
        "openai",
        "chromadb",
    ],
}


def _run(command: list[str], *, env: dict[str, str] | None = None) -> None:
    print("+", " ".join(command))
    subprocess.run(command, cwd=ROOT, check=True, env=env)


def _venv_python(venv_path: Path) -> Path:
    if os.name == "nt":
        return venv_path / "Scripts" / "python.exe"
    return venv_path / "bin" / "python"


def _create_or_refresh_venv(venv_path: Path, *, recreate: bool) -> None:
    builder = venv.EnvBuilder(with_pip=True, clear=recreate, upgrade_deps=False)
    builder.create(venv_path)


def _verify_runtime(python_bin: Path, profile: str) -> None:
    imports = VERIFY_IMPORTS[profile]
    statements = [
        "import importlib",
        f"mods = {imports!r}",
        "for mod in mods:",
        "    importlib.import_module(mod)",
        f"print('verified:{profile}')",
    ]
    _run([str(python_bin), "-c", "\n".join(statements)])


def main() -> int:
    parser = argparse.ArgumentParser(
        description="Create a local standalone AMC runtime venv and install the requested profile.",
    )
    parser.add_argument(
        "--profile",
        choices=("modern", "legacy"),
        default="modern",
        help="Standalone runtime dependency profile to install.",
    )
    parser.add_argument(
        "--venv-path",
        help="Optional custom venv path. Defaults to .venv-standalone-{profile}.",
    )
    parser.add_argument(
        "--recreate",
        action="store_true",
        help="Recreate the venv from scratch before installing dependencies.",
    )
    parser.add_argument(
        "--skip-pip-upgrade",
        action="store_true",
        help="Skip upgrading pip, setuptools, and wheel inside the venv.",
    )
    parser.add_argument(
        "--skip-verify",
        action="store_true",
        help="Skip post-install import verification.",
    )
    args = parser.parse_args()

    venv_path = Path(args.venv_path).expanduser().resolve() if args.venv_path else DEFAULT_VENV_BY_PROFILE[args.profile]
    requirements_path = REQUIREMENTS_BY_PROFILE[args.profile]
    if not requirements_path.is_file():
        raise SystemExit(f"Missing requirements file: {requirements_path}")

    print(f"Bootstrapping AMC standalone runtime profile '{args.profile}'")
    print(f"Workspace: {ROOT}")
    print(f"Virtualenv: {venv_path}")
    print(f"Requirements: {requirements_path}")

    _create_or_refresh_venv(venv_path, recreate=args.recreate)
    python_bin = _venv_python(venv_path)
    env = dict(os.environ)
    env.setdefault("PIP_DISABLE_PIP_VERSION_CHECK", "1")

    if not args.skip_pip_upgrade:
        _run([str(python_bin), "-m", "pip", "install", "--upgrade", "pip", "setuptools", "wheel"], env=env)

    _run([str(python_bin), "-m", "pip", "install", "-r", str(requirements_path)], env=env)

    if not args.skip_verify:
        _verify_runtime(python_bin, args.profile)

    activate_hint = venv_path / ("Scripts/activate" if os.name == "nt" else "bin/activate")
    print("\nBootstrap complete.")
    print(f"Activate with: source {activate_hint}")
    print(f"Run standalone runtime with: {python_bin} main.py langchain {ROOT}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())