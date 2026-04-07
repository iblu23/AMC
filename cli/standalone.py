from __future__ import annotations

import argparse
import sys
from pathlib import Path
from typing import Optional


def build_parser() -> argparse.ArgumentParser:
    parser = argparse.ArgumentParser(
        description="AMC standalone LangChain orchestrator",
    )
    parser.add_argument("workspace", help="Path to the target workspace")
    parser.add_argument(
        "--persist-dir",
        default="db",
        help="Directory for task history and vector store persistence",
    )
    parser.add_argument(
        "--task",
        help="Explicit task text to execute",
    )
    parser.add_argument(
        "--task-file",
        help="Read task text from a file",
    )
    parser.add_argument(
        "--stdin",
        action="store_true",
        help="Read task text from stdin",
    )
    parser.add_argument(
        "--compliance-class",
        default="standard",
        choices=["standard", "gdpr", "hipaa"],
        help="Compliance tier for output scrubbing and persistence behavior",
    )
    return parser


def resolve_task_text(*, explicit_task: Optional[str], task_file: Optional[str], use_stdin: bool) -> str:
    if explicit_task and explicit_task.strip():
        return explicit_task.strip()
    if task_file:
        return Path(task_file).read_text(encoding="utf-8").strip()
    if use_stdin or not sys.stdin.isatty():
        return sys.stdin.read().strip()
    raise SystemExit(
        "Provide explicit input with --task, --task-file, or pipe task text via stdin."
    )