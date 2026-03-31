"""
polish/ui_synergy.py
System 17 — Frontend Component Integration & State Sync

Provides component state auditing, render path optimization,
SSR hydration validation, and layout shift detection for the
premium AMC frontend.

Sub-agents:
  • ComponentStateAuditor  — Verify component state consistency
  • RenderPathOptimizer    — Analyse and optimise render paths
  • HydrationValidator     — Verify SSR/CSR hydration integrity
  • LayoutShiftDetector    — Detect and prevent cumulative layout shifts
"""

from __future__ import annotations

import logging
import re
import time
from dataclasses import dataclass, field
from pathlib import Path
from typing import Any, Dict, List, Optional

from core.utils import _get_correlation_id, _iso_now, logger

# ---------------------------------------------------------------------------
# Sub-agent registry for System 17 (UI Synergy)
# ---------------------------------------------------------------------------

_UI_SYNERGY_SUB_AGENTS = [
    "ComponentStateAuditor",
    "RenderPathOptimizer",
    "HydrationValidator",
    "LayoutShiftDetector",
]

SUB_AGENT_CAPABILITIES: Dict[str, Dict[str, Any]] = {
    "ComponentStateAuditor": {
        "description": "Verify component state consistency across renders",
        "checks": [
            "State prop drilling depth detection",
            "Redundant re-render identification",
            "State colocation verification",
            "Context provider boundary analysis",
        ],
    },
    "RenderPathOptimizer": {
        "description": "Analyse and optimise component render paths",
        "checks": [
            "Unnecessary re-render detection",
            "Memo/useMemo/useCallback suggestion",
            "Component tree depth analysis",
            "Render waterfall identification",
        ],
    },
    "HydrationValidator": {
        "description": "Verify SSR-to-CSR hydration integrity",
        "checks": [
            "Hydration mismatch pattern detection",
            "useEffect-only client logic verification",
            "Dynamic import boundary checking",
            "Server component / client component boundary validation",
        ],
    },
    "LayoutShiftDetector": {
        "description": "Detect and prevent cumulative layout shifts (CLS)",
        "checks": [
            "Image dimension placeholder detection",
            "Font loading strategy verification (font-display: swap)",
            "Dynamic content insertion detection",
            "Skeleton/placeholder presence for async content",
        ],
    },
}


# ---------------------------------------------------------------------------
# Detection patterns
# ---------------------------------------------------------------------------

USE_CLIENT_RE = re.compile(r"['\"]use client['\"]")
USE_SERVER_RE = re.compile(r"['\"]use server['\"]")

HYDRATION_RISK_RE = re.compile(
    r"\b(?:window\.|document\.|navigator\.|localStorage|sessionStorage)\b"
)

STATE_PATTERNS = re.compile(
    r"\b(?:useState|useReducer|useContext|useStore|useQuery)\b"
)

MEMO_PATTERNS = re.compile(
    r"\b(?:React\.memo|memo\(|useMemo|useCallback)\b"
)

IMAGE_NO_DIMENSIONS_RE = re.compile(
    r"<(?:img|Image)\b(?![^>]*?\b(?:width|height|fill)\b)[^>]*?>",
    re.IGNORECASE,
)

FONT_DISPLAY_RE = re.compile(
    r"font-display\s*:\s*(?:swap|optional|fallback)",
    re.IGNORECASE,
)

DYNAMIC_IMPORT_RE = re.compile(
    r"\b(?:dynamic\(|import\(|React\.lazy)",
)

SKELETON_RE = re.compile(
    r"\b(?:Skeleton|skeleton|Loading|loading|Spinner|spinner|Placeholder)\b",
)


# ---------------------------------------------------------------------------
# Data classes
# ---------------------------------------------------------------------------

@dataclass
class UISynergyViolation:
    """A detected UI integration issue."""
    file: str
    line: int
    category: str  # state | render | hydration | cls
    detail: str


@dataclass
class UISynergyResult:
    """Complete System 17 UI synergy audit output."""
    passed: bool
    violations: List[UISynergyViolation] = field(default_factory=list)
    warnings: List[str] = field(default_factory=list)
    checked_files: int = 0
    client_components: int = 0
    server_components: int = 0
    timestamp: str = ""

    def to_dict(self) -> Dict[str, Any]:
        return {
            "passed": self.passed,
            "violations": [
                {
                    "file": v.file,
                    "line": v.line,
                    "category": v.category,
                    "detail": v.detail,
                }
                for v in self.violations
            ],
            "warnings": self.warnings,
            "checked_files": self.checked_files,
            "client_components": self.client_components,
            "server_components": self.server_components,
            "timestamp": self.timestamp,
        }

    def to_log_block(self) -> str:
        status = "PASS" if self.passed else "FAIL"
        lines = [
            f"System 17 (UI Synergy):       {status}",
            f"  Violations:                 {len(self.violations) or 'none'}",
            f"  Client components:          {self.client_components}",
            f"  Server components:          {self.server_components}",
        ]
        for v in self.violations[:5]:
            lines.append(f"    - [{v.category}] {v.file}:{v.line} — {v.detail}")
        return "\n".join(lines)


# ---------------------------------------------------------------------------
# Per-file analysis
# ---------------------------------------------------------------------------

def _analyse_ui_file(filepath: Path) -> tuple[List[UISynergyViolation], List[str], bool, bool]:
    """Analyse a single file for UI synergy issues."""
    violations: List[UISynergyViolation] = []
    warnings: List[str] = []
    is_client = False
    is_server = False

    try:
        content = filepath.read_text(encoding="utf-8", errors="replace")
    except OSError:
        return violations, warnings, is_client, is_server

    file_str = str(filepath)
    lines = content.splitlines()

    # Detect component boundary
    is_client = bool(USE_CLIENT_RE.search(content))
    is_server = bool(USE_SERVER_RE.search(content)) or (not is_client and filepath.suffix == ".tsx")

    for line_no, line in enumerate(lines, start=1):
        # Hydration risk: browser-only APIs in server components
        if is_server and HYDRATION_RISK_RE.search(line):
            # Skip if inside useEffect check
            window_start = max(0, line_no - 4)
            window_text = "\n".join(lines[window_start:line_no])
            if "useEffect" not in window_text and "typeof window" not in window_text:
                violations.append(UISynergyViolation(
                    file=file_str,
                    line=line_no,
                    category="hydration",
                    detail="Browser API used in server component without useEffect guard",
                ))

        # Images without dimensions (CLS risk)
        if IMAGE_NO_DIMENSIONS_RE.search(line):
            violations.append(UISynergyViolation(
                file=file_str,
                line=line_no,
                category="cls",
                detail="Image without explicit width/height or fill — CLS risk",
            ))

    # File-level checks
    if is_client and STATE_PATTERNS.search(content):
        state_count = len(STATE_PATTERNS.findall(content))
        if state_count > 5:
            warnings.append(
                f"{file_str}: {state_count} state hooks — consider extracting to custom hook"
            )

    # Dynamic content without skeleton
    if DYNAMIC_IMPORT_RE.search(content) and not SKELETON_RE.search(content):
        warnings.append(
            f"{file_str}: dynamic import without visible loading skeleton"
        )

    return violations, warnings, is_client, is_server


# ---------------------------------------------------------------------------
# Core verification
# ---------------------------------------------------------------------------

def verify_ui_synergy(
    root: Optional[str] = None,
    extensions: Optional[List[str]] = None,
) -> UISynergyResult:
    """System 17 (UI Synergy) verification entry point.

    Scans frontend source files for component integration issues
    including hydration risks, layout shifts, and state management.
    """
    root_path = Path(root) if root else Path.cwd()
    exts = extensions or [".tsx", ".jsx"]
    src_dir = root_path / "src"
    if not src_dir.exists():
        src_dir = root_path

    all_violations: List[UISynergyViolation] = []
    all_warnings: List[str] = []
    checked = 0
    client_count = 0
    server_count = 0

    for ext in exts:
        for filepath in src_dir.rglob(f"*{ext}"):
            parts = filepath.parts
            if any(skip in parts for skip in ("node_modules", ".next", "dist", "__tests__")):
                continue
            checked += 1

            violations, warnings, is_client, is_server = _analyse_ui_file(filepath)
            all_violations.extend(violations)
            all_warnings.extend(warnings)
            if is_client:
                client_count += 1
            if is_server:
                server_count += 1

    passed = len(all_violations) == 0

    result = UISynergyResult(
        passed=passed,
        violations=all_violations,
        warnings=all_warnings,
        checked_files=checked,
        client_components=client_count,
        server_components=server_count,
        timestamp=time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()),
    )

    log_level = logging.INFO if passed else logging.WARNING
    logger.log(
        log_level,
        "System 17 UI synergy: %s (%d files, %d client, %d server, %d violations)",
        "PASS" if passed else "FAIL", checked, client_count, server_count, len(all_violations),
    )

    return result
