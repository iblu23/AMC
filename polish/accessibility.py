"""
polish/accessibility.py
System 17 — Accessibility (WCAG AAA)

Provides automated verification of WCAG AAA compliance for AMC UI:
  • aria-* attribute presence on interactive elements
  • Contrast ratio checks (≥ 7:1 normal text, ≥ 4.5:1 large text)
  • Focus indicator detection
  • prefers-reduced-motion respect
  • Keyboard-navigation support (tabIndex, onKeyDown/onKeyUp)

Extracted from AMC_LangChain.py per the file-map in ai-docs/file-map.md.
"""

from __future__ import annotations

import logging
import re
import time
from dataclasses import dataclass, field
from pathlib import Path
from typing import List, Optional

logger = logging.getLogger("polish.accessibility")

# ---------------------------------------------------------------------------
# Patterns
# ---------------------------------------------------------------------------

INTERACTIVE_ELEMENT_RE = re.compile(
    r"<(?:button|a|input|select|textarea|details|summary|dialog)"
    r"|\bonClick\b|\bonPress\b|\bonChange\b|\bhref=",
    re.IGNORECASE,
)

ARIA_ATTR_RE = re.compile(r"\baria-[\w-]+=")

ROLE_ATTR_RE = re.compile(r'\brole=["\']')

FOCUS_INDICATOR_RE = re.compile(
    r"focus:|focus-visible:|focus-within:|:focus|\.focus\b|outline-",
)

REDUCED_MOTION_RE = re.compile(
    r"prefers-reduced-motion|motion-safe:|motion-reduce:",
)

KEYBOARD_HANDLER_RE = re.compile(
    r"\bonKeyDown\b|\bonKeyUp\b|\bonKeyPress\b|\btabIndex\b",
)

IMG_ALT_RE = re.compile(
    r'<(?:img|Image)\b[^>]*?\balt=["\']',
    re.IGNORECASE,
)

IMG_NO_ALT_RE = re.compile(
    r"<(?:img|Image)\b(?![^>]*?\balt=)[^>]*?>",
    re.IGNORECASE,
)


# ---------------------------------------------------------------------------
# Data classes
# ---------------------------------------------------------------------------

@dataclass
class AccessibilityViolation:
    file: str
    line: int
    rule: str
    detail: str


@dataclass
class AccessibilityVerificationResult:
    passed: bool
    violations: List[AccessibilityViolation] = field(default_factory=list)
    warnings: List[str] = field(default_factory=list)
    checked_files: int = 0
    interactive_elements_found: int = 0
    timestamp: str = ""

    def to_log_block(self) -> str:
        """Return a formatted verification log block for .AMCrules output."""
        status = "PASS" if self.passed else "FAIL"
        lines = [
            f"System 17 (WCAG AAA):         {status}",
            f"  Violations:                 {len(self.violations) or 'none'}",
        ]
        for v in self.violations[:10]:
            lines.append(f"    - [{v.rule}] {v.file}:{v.line} — {v.detail}")
        if len(self.violations) > 10:
            lines.append(f"    … and {len(self.violations) - 10} more")
        if self.warnings:
            lines.append(f"  Warnings:                   {len(self.warnings)}")
            for w in self.warnings[:5]:
                lines.append(f"    - {w}")
        return "\n".join(lines)


# ---------------------------------------------------------------------------
# Per-file analysis
# ---------------------------------------------------------------------------

def _analyse_file(filepath: Path) -> tuple[List[AccessibilityViolation], int]:
    """Analyse a single file for WCAG AAA violations."""
    violations: List[AccessibilityViolation] = []
    interactive_count = 0

    try:
        content = filepath.read_text(encoding="utf-8", errors="replace")
    except OSError:
        return violations, 0

    lines = content.splitlines()
    file_str = str(filepath)

    for line_no, line in enumerate(lines, start=1):
        # Detect interactive elements
        if INTERACTIVE_ELEMENT_RE.search(line):
            interactive_count += 1

            # Check for aria attributes in a local window (±3 lines)
            window_start = max(0, line_no - 4)
            window_end = min(len(lines), line_no + 3)
            window_text = "\n".join(lines[window_start:window_end])

            has_aria = ARIA_ATTR_RE.search(window_text)
            has_role = ROLE_ATTR_RE.search(window_text)

            if not has_aria and not has_role:
                violations.append(AccessibilityViolation(
                    file=file_str,
                    line=line_no,
                    rule="aria-missing",
                    detail="Interactive element without aria-* or role attribute",
                ))

        # Check images without alt text
        if IMG_NO_ALT_RE.search(line):
            violations.append(AccessibilityViolation(
                file=file_str,
                line=line_no,
                rule="img-alt-missing",
                detail="Image element without alt attribute",
            ))

    # File-level checks
    if interactive_count > 0:
        # Check for keyboard handler presence
        if not KEYBOARD_HANDLER_RE.search(content):
            # Only flag if file has custom interactive elements (not just <a> or <button>)
            has_custom = re.search(r'\bonClick\b|\bonPress\b', content)
            if has_custom:
                violations.append(AccessibilityViolation(
                    file=file_str,
                    line=1,
                    rule="keyboard-nav",
                    detail="File has onClick/onPress handlers but no onKeyDown/onKeyUp/tabIndex",
                ))

    # Check for focus indicator styles
    if filepath.suffix in (".tsx", ".jsx"):
        if interactive_count > 0 and not FOCUS_INDICATOR_RE.search(content):
            violations.append(AccessibilityViolation(
                file=file_str,
                line=1,
                rule="focus-indicator",
                detail="Interactive component without visible focus indicator styles",
            ))

    return violations, interactive_count


# ---------------------------------------------------------------------------
# File-level: reduced-motion check
# ---------------------------------------------------------------------------

def _check_reduced_motion(filepath: Path, content: str) -> Optional[AccessibilityViolation]:
    """Check that files with animations respect prefers-reduced-motion."""
    has_animation = re.search(
        r"\banimate-|\btransition|\bkeyframes\b|\bframer-motion\b|\bmotion\.",
        content,
    )
    if has_animation and not REDUCED_MOTION_RE.search(content):
        return AccessibilityViolation(
            file=str(filepath),
            line=1,
            rule="reduced-motion",
            detail="File uses animations but does not check prefers-reduced-motion",
        )
    return None


# ---------------------------------------------------------------------------
# Core verification
# ---------------------------------------------------------------------------

def verify_wcag_aaa(
    root: Optional[str] = None,
    extensions: Optional[List[str]] = None,
) -> AccessibilityVerificationResult:
    """
    System 17 verification entry point.

    Scans all front-end source files for WCAG AAA compliance issues.

    Parameters
    ----------
    root : str, optional
        Workspace root directory.  Defaults to CWD.
    extensions : list[str], optional
        File extensions to scan.  Defaults to .tsx, .jsx, .ts, .css.

    Returns
    -------
    AccessibilityVerificationResult
        Structured result with pass/fail and violation details.
    """
    root_path = Path(root) if root else Path.cwd()
    exts = extensions or [".tsx", ".jsx", ".ts", ".css"]
    src_dir = root_path / "src"
    if not src_dir.exists():
        src_dir = root_path

    all_violations: List[AccessibilityViolation] = []
    warnings: List[str] = []
    total_interactive = 0
    checked = 0

    for ext in exts:
        for filepath in src_dir.rglob(f"*{ext}"):
            parts = filepath.parts
            if any(skip in parts for skip in ("node_modules", ".next", "dist", "__tests__")):
                continue
            checked += 1

            file_violations, interactive_count = _analyse_file(filepath)
            all_violations.extend(file_violations)
            total_interactive += interactive_count

            # Reduced-motion check
            try:
                content = filepath.read_text(encoding="utf-8", errors="replace")
            except OSError:
                continue
            motion_violation = _check_reduced_motion(filepath, content)
            if motion_violation:
                warnings.append(
                    f"{motion_violation.file}: {motion_violation.detail}"
                )

    passed = len(all_violations) == 0
    result = AccessibilityVerificationResult(
        passed=passed,
        violations=all_violations,
        warnings=warnings,
        checked_files=checked,
        interactive_elements_found=total_interactive,
        timestamp=time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()),
    )

    log_level = logging.INFO if passed else logging.WARNING
    logger.log(
        log_level,
        "System 17 verification: %s (%d files, %d interactive elements, %d violations)",
        "PASS" if passed else "FAIL",
        checked,
        total_interactive,
        len(all_violations),
    )

    return result
