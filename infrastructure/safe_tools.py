from __future__ import annotations

import hashlib
import logging
import shutil
import subprocess
import tempfile
import time
from pathlib import Path
from typing import Any, Callable, Dict, Optional


class SafeToolError(Exception):
    pass


def resolve_sandbox_path(path_str: str, sandbox_root: Path) -> Path:
    target = (sandbox_root / path_str).resolve()
    if not str(target).startswith(str(sandbox_root.resolve())):
        raise SafeToolError(f"Path traversal blocked: {path_str}")
    return target


def is_allowed_file_type(target: Path, allowed_extensions: set[str]) -> bool:
    suffixes = [suffix.lower() for suffix in target.suffixes]
    joined_suffixes = "".join(suffixes)
    return any(
        target.name.lower().endswith(extension.lower())
        or target.suffix.lower() == extension.lower()
        or joined_suffixes.endswith(extension.lower())
        for extension in allowed_extensions
    )


def looks_like_patch(content: str) -> bool:
    stripped = content.lstrip()
    patch_markers = (
        "*** Begin Patch",
        "diff --git ",
        "--- ",
        "*** ",
        "@@ ",
    )
    return stripped.startswith(patch_markers) or "\n@@ " in content


def _create_backup(target: Path, sandbox: Path, backup_dir_name: str) -> Optional[str]:
    if not target.exists():
        return None

    backup_dir = sandbox / backup_dir_name
    backup_dir.mkdir(parents=True, exist_ok=True)
    ts = time.strftime("%Y%m%d%H%M%S")
    digest = hashlib.sha256(target.read_bytes()).hexdigest()[:8]
    backup_name = f"{target.stem}_{ts}_{digest}{target.suffix}"
    shutil.copy2(target, backup_dir / backup_name)
    return backup_name


def safe_write_text(
    path: str,
    content: str,
    *,
    sandbox: Path,
    allowed_extensions: set[str],
    max_file_size_bytes: int,
    backup_dir_name: str,
    logger: Optional[logging.Logger] = None,
) -> str:
    target = resolve_sandbox_path(path, sandbox)
    if not is_allowed_file_type(target, allowed_extensions):
        raise SafeToolError(f"File type not allowed: {target.name}")
    if not content or not content.strip():
        raise SafeToolError("Patch content is empty")

    try:
        encoded = content.encode("utf-8")
    except UnicodeEncodeError as exc:
        raise SafeToolError(f"Patch is not valid UTF-8: {exc}") from exc

    if len(encoded) > max_file_size_bytes:
        raise SafeToolError("Patch content exceeds maximum file size")

    if target.exists() and target.stat().st_size > max_file_size_bytes:
        raise SafeToolError(
            f"File too large ({target.stat().st_size} bytes, max {max_file_size_bytes})"
        )

    backup_name = _create_backup(target, sandbox, backup_dir_name)
    if logger is not None and backup_name is not None:
        logger.info("Backup created: %s", backup_name)

    target.parent.mkdir(parents=True, exist_ok=True)
    target.write_text(content, encoding="utf-8")
    return f"OK: {target.relative_to(sandbox)}"


def safe_apply_patch(
    path: str,
    patch_text: str,
    *,
    sandbox: Path,
    allowed_extensions: set[str],
    max_file_size_bytes: int,
    backup_dir_name: str,
    logger: Optional[logging.Logger] = None,
) -> str:
    target = resolve_sandbox_path(path, sandbox)
    if not is_allowed_file_type(target, allowed_extensions):
        raise SafeToolError(f"File type not allowed: {target.name}")
    if not target.exists():
        raise SafeToolError("Patch mode requires an existing file")
    if target.stat().st_size > max_file_size_bytes:
        raise SafeToolError(
            f"File too large ({target.stat().st_size} bytes, max {max_file_size_bytes})"
        )

    if patch_text.lstrip().startswith("*** Begin Patch"):
        raise SafeToolError(
            "Single-file FileEdit does not support V4A multi-file patches. "
            "Provide unified diff text for patch mode or plain file contents for write mode."
        )

    backup_name = _create_backup(target, sandbox, backup_dir_name)
    if logger is not None and backup_name is not None:
        logger.info("Backup created: %s", backup_name)

    commands = [
        ["git", "apply", "--check", "--whitespace=nowarn", "--unsafe-paths", "-"],
        ["git", "apply", "--whitespace=nowarn", "--unsafe-paths", "-"],
    ]

    try:
        check = subprocess.run(
            commands[0],
            cwd=str(sandbox),
            input=patch_text,
            text=True,
            capture_output=True,
            timeout=30,
        )
        if check.returncode == 0:
            apply_result = subprocess.run(
                commands[1],
                cwd=str(sandbox),
                input=patch_text,
                text=True,
                capture_output=True,
                timeout=30,
            )
            if apply_result.returncode == 0:
                return f"OK: {target.relative_to(sandbox)}"
    except FileNotFoundError:
        pass

    with tempfile.NamedTemporaryFile("w", encoding="utf-8", suffix=".patch", delete=False) as handle:
        handle.write(patch_text)
        patch_file = Path(handle.name)

    try:
        result = subprocess.run(
            ["patch", "-p0", "--forward", "--reject-file=-", "-i", str(patch_file)],
            cwd=str(sandbox),
            capture_output=True,
            text=True,
            timeout=30,
        )
    except FileNotFoundError as exc:
        raise SafeToolError(
            "Patch application requires either 'git' or 'patch' to be available"
        ) from exc
    finally:
        patch_file.unlink(missing_ok=True)

    if result.returncode != 0:
        stderr = (result.stderr or result.stdout or "").strip()
        raise SafeToolError(f"Patch application failed: {stderr}")
    return f"OK: {target.relative_to(sandbox)}"


def safe_file_edit(
    path: str,
    patch: str,
    *,
    sandbox: Path,
    allowed_extensions: set[str],
    max_file_size_bytes: int,
    backup_dir_name: str,
    logger: Optional[logging.Logger] = None,
) -> Dict[str, Any]:
    mode = "patch" if looks_like_patch(patch) else "write"
    if mode == "patch":
        message = safe_apply_patch(
            path,
            patch,
            sandbox=sandbox,
            allowed_extensions=allowed_extensions,
            max_file_size_bytes=max_file_size_bytes,
            backup_dir_name=backup_dir_name,
            logger=logger,
        )
    else:
        message = safe_write_text(
            path,
            patch,
            sandbox=sandbox,
            allowed_extensions=allowed_extensions,
            max_file_size_bytes=max_file_size_bytes,
            backup_dir_name=backup_dir_name,
            logger=logger,
        )

    return {
        "mode": mode,
        "message": message,
    }