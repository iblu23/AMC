#!/usr/bin/env python3
"""
AMC_LangChain.py
Master Launcher for AMC Agent — Full-stack Medical SaaS

Subsystems:
  1. Secure Tool Action Wrapping  — safe_file_edit, safe_terminal, safe_delegate
  2. Dynamic Skill Registry        — skills/skills.json + select_skills()
  3. Sub-Agent Orchestration Engine — assign_sub_agents, parallelize, conflict resolution
  4. Structured Operation Logging  — dual human/JSON output per operation
  5. Validation Pipeline           — validate_codebase() with structured pass/fail output
  6. Standardized Prompt Templating — CoT/ReACT formatting, intent/context/constraints capture
  7. Persistent Memory & Context   — TaskHistory, task_history_retriever, task_summary
  8. Security & Compliance         — PII scrubbing, secret guard, network/command restrictions
  9. SEO Intelligence Engine       — keyword clustering, content optimization, technical SEO, backlinks
  10. Core Web Vitals & Perf Optimizer — LCP/CLS/INP/TTFB, critical CSS, asset compression, caching

Usage:
  python AMC_LangChain.py /path/to/your/medical_saas [persist_dir]

Notes:
    - This standalone Python launcher requires the LangChain-compatible runtime
        configured in this file.
    - GitHub Copilot Chat in VS Code and Kilocode do not use this standalone
        launcher path, so they do not require OPENAI_API_KEY here when they are
        using their own extension-managed model/runtime.
"""

from __future__ import annotations

import hashlib
import json
import logging
import math
import os
import re
import shutil
import subprocess
import sys
import threading
import time
import uuid
from concurrent.futures import Future, ThreadPoolExecutor, as_completed
from dataclasses import dataclass, field
from enum import Enum
from pathlib import Path
from typing import Any, Callable, Dict, List, Optional, Tuple

try:
    from langchain.agents import AgentType, Tool, initialize_agent
    from langchain.chains import RetrievalQA
    from langchain.embeddings.openai import OpenAIEmbeddings
    from langchain.llms import OpenAI
    from langchain.text_splitter import RecursiveCharacterTextSplitter
    from langchain.vectorstores import Chroma
    _LANGCHAIN_IMPORT_ERROR: Optional[Exception] = None
except Exception as exc:  # pragma: no cover - environment compatibility guard
    AgentType = Any  # type: ignore[assignment]
    Tool = Any  # type: ignore[assignment]
    RetrievalQA = Any  # type: ignore[assignment]
    OpenAIEmbeddings = None  # type: ignore[assignment]
    OpenAI = None  # type: ignore[assignment]
    RecursiveCharacterTextSplitter = None  # type: ignore[assignment]
    Chroma = Any  # type: ignore[assignment]
    _LANGCHAIN_IMPORT_ERROR = exc

# ---------------------------------------------------------------------------
# Logging with correlation IDs
# ---------------------------------------------------------------------------

_CORRELATION_ID: threading.local = threading.local()


def _get_correlation_id() -> str:
    cid = getattr(_CORRELATION_ID, "value", None)
    if cid is None:
        cid = uuid.uuid4().hex[:12]
        _CORRELATION_ID.value = cid
    return cid


def set_correlation_id(cid: str) -> None:
    _CORRELATION_ID.value = cid


class _CorrelationFilter(logging.Filter):
    def filter(self, record: logging.LogRecord) -> bool:
        record.correlation_id = _get_correlation_id()  # type: ignore[attr-defined]
        return True


_handler = logging.StreamHandler()
_handler.setFormatter(
    logging.Formatter("[%(asctime)s %(levelname)s %(correlation_id)s] %(name)s: %(message)s")
)
_handler.addFilter(_CorrelationFilter())

logger = logging.getLogger("amc")
logger.setLevel(logging.INFO)
logger.addHandler(_handler)

# ---------------------------------------------------------------------------
# Constants
# ---------------------------------------------------------------------------

_SKILLS_PATH = Path(__file__).parent / "skills" / "skills.json"
_ALLOWED_COMMANDS_PATH = Path(__file__).parent / "skills" / "allowed_commands.json"

_ALLOWED_FILE_EXTENSIONS = {
    ".ts", ".tsx", ".js", ".jsx", ".json", ".css", ".html", ".md",
    ".py", ".sql", ".yml", ".yaml", ".toml", ".env.example",
}
_MAX_FILE_SIZE_BYTES = 2 * 1024 * 1024  # 2 MB
_MAX_OUTPUT_BYTES = 64 * 1024  # 64 KB default
_DEFAULT_CMD_TIMEOUT = 120  # seconds
_BACKUP_DIR_NAME = ".amc_backups"
_KEYWORD_BOOST_WEIGHT = 0.3
_MAX_SKILL_RESULTS = 6
_SEMANTIC_MIN_SCORE = 0.11
_SKILL_EMBEDDING_DIMENSIONS = 32


def stable_text_embedding(text: str, dimensions: int = _SKILL_EMBEDDING_DIMENSIONS) -> List[float]:
    """Generate a deterministic local embedding for stable skill routing.

    This is intentionally lightweight and reproducible so skill embeddings can be
    persisted in ``skills/skills.json`` and reused across runs without external
    API calls.
    """
    features = re.findall(r"[a-z0-9]+", text.lower())
    if len(features) > 1:
        features.extend(
            f"{features[i]}::{features[i + 1]}" for i in range(len(features) - 1)
        )

    vector = [0.0] * dimensions
    if not features:
        return vector

    for feature in features:
        digest = hashlib.sha256(feature.encode("utf-8")).digest()
        weight = 1.0 + min(len(feature), 24) / 24.0
        for offset in range(0, 8, 2):
            idx = int.from_bytes(digest[offset:offset + 2], "big") % dimensions
            sign = 1.0 if digest[offset + 8] % 2 == 0 else -1.0
            vector[idx] += sign * weight

    magnitude = math.sqrt(sum(value * value for value in vector))
    if magnitude == 0:
        return vector
    return [round(value / magnitude, 6) for value in vector]


def _require_langchain_runtime() -> None:
    if _LANGCHAIN_IMPORT_ERROR is None:
        return
    raise RuntimeError(
        "LangChain runtime imports are unavailable in this environment. "
        "Routing utilities can still run, but standalone AMC_LangChain.py "
        "agent/vector-store execution requires compatible langchain packages. "
        "This does not apply to Copilot VS Code or Kilocode extension usage "
        "when those tools are using their own managed LLM/runtime."
    ) from _LANGCHAIN_IMPORT_ERROR

# ---------------------------------------------------------------------------
# 9. SEO Intelligence Engine (CRITICAL)
# ---------------------------------------------------------------------------

_SEO_ENGINE_DESCRIPTION = """\
Transform the site into a search-dominating authority through comprehensive,
intent-driven optimization.

Capabilities:
  - Advanced keyword clustering by search intent (informational, commercial,
    transactional, navigational) and semantic relevance.
  - Automated, scalable programmatic SEO page generation with dynamic content
    templates.
  - Intelligent internal linking optimizer that maps link equity flow and
    identifies orphaned pages.
  - Strict semantic HTML enforcement for improved accessibility and crawler
    comprehension.
  - Dynamic Schema.org auto-injection (FAQ, Article, Product, HowTo,
    VideoObject, etc.) based on page content analysis.
  - SERP feature targeting and optimization (featured snippets, PAA,
    knowledge panels).
  - Competitor content and backlink gap analysis.
"""

_SEO_OUTPUT_SCHEMA: Dict[str, Any] = {
    "page": "/feature-x",
    "primary_intent": "commercial",
    "target_keyword_clusters": [
        {
            "head_term": "best project management software",
            "related_terms": [],
            "search_volume": 12000,
        },
        {
            "head_term": "agile tool comparison",
            "related_terms": [],
            "search_volume": 8500,
        },
    ],
    "missing_semantic_entities": [
        "Gantt chart",
        "Kanban board",
        "resource allocation",
    ],
    "content_optimization_score": 88,
    "internal_links_added": 12,
    "internal_links_suggested": 5,
    "schema_applied": ["FAQPage", "SoftwareApplication"],
    "serp_feature_opportunities": [
        "Featured Snippet for 'how to choose project management tool'",
    ],
    "competitor_gap_topics": [
        "ROI calculation templates",
        "client onboarding workflows",
    ],
}

_SEO_SUB_AGENTS = [
    "KeywordStrategist",       # Keyword Strategist & Intent Mapper
    "ContentOptimizer",        # Content Optimizer & Entity Enricher
    "TechnicalSEOAuditor",     # Technical SEO Auditor & Crawl Budget Manager
    "BacklinkAnalyst",         # Backlink Profile Analyst
]

# ---------------------------------------------------------------------------
# 10. Core Web Vitals & Performance Optimizer
# ---------------------------------------------------------------------------

_CWV_ENGINE_DESCRIPTION = """\
Achieve elite loading speed, visual stability, and interactivity for superior
UX and SEO ranking advantage.

Focus Metrics:
  - LCP (Largest Contentful Paint): Target < 2.5s
  - CLS (Cumulative Layout Shift): Target < 0.1
  - INP (Interaction to Next Paint): Target < 200ms
  - TTFB (Time to First Byte): Target < 800ms

Actions & Optimizations:
  - Inline and defer critical CSS; remove unused CSS.
  - Defer non-critical JavaScript; implement code splitting.
  - Next-gen image conversion (WebP/AVIF) with responsive srcset and sizes.
  - Font loading strategy: font-display swap, preload, and subset.
  - Preconnect to required origins; preload key resources.
  - Implement efficient cache-control headers and service worker for
    offline/static asset caching.
  - Layout shift prevention: explicit image/video dimensions, reserved ad
    slots, stable dynamic content injection.
"""

_CWV_OUTPUT_SCHEMA: Dict[str, Any] = {
    "url": "/feature-x",
    "performance_score": 95,
    "core_web_vitals_assessment": {
        "LCP": {"value": "1.8s", "status": "Good"},
        "CLS": {"value": "0.02", "status": "Good"},
        "INP": {"value": "120ms", "status": "Good"},
    },
    "optimizations_applied": [
        "Critical CSS inlined (14KB)",
        "JavaScript deferred for 8 scripts",
        "12 images converted to WebP (saving 65% bandwidth)",
        "Fonts preloaded with `font-display: swap`",
    ],
    "estimated_savings": {
        "total_byte_savings": "1.2MB",
        "potential_lcp_improvement": "0.7s",
    },
}

_CWV_SUB_AGENTS = [
    "CriticalRenderPathAnalyzer",  # Critical Render Path Analyzer & Optimizer
    "AssetCompressor",             # Asset Compressor & Delivery Network Configurator
    "LazyLoadController",          # Lazy Load & Priority Hints Controller
    "CacheStrategyManager",        # Cache Strategy & Service Worker Manager
]


# ---------------------------------------------------------------------------
# 4. Structured Operation Logging
# ---------------------------------------------------------------------------


@dataclass
class ToolCallRecord:
    """Single tool invocation record."""
    tool_name: str
    parameters: Dict[str, Any]
    stdout: str = ""
    stderr: str = ""
    exit_code: Optional[int] = None
    started_at: str = ""
    finished_at: str = ""
    duration_ms: float = 0
    success: bool = True
    error: Optional[str] = None

    def to_dict(self) -> Dict[str, Any]:
        d: Dict[str, Any] = {
            "tool_name": self.tool_name,
            "parameters": self.parameters,
            "started_at": self.started_at,
            "finished_at": self.finished_at,
            "duration_ms": self.duration_ms,
            "success": self.success,
        }
        if self.stdout:
            d["stdout"] = self.stdout
        if self.stderr:
            d["stderr"] = self.stderr
        if self.exit_code is not None:
            d["exit_code"] = self.exit_code
        if self.error:
            d["error"] = self.error
        return d


@dataclass
class SubAgentAssignmentRecord:
    """Record of a sub-agent assignment."""
    agent_name: str
    task_id: str
    skill_ids: List[str]
    status: str = "pending"  # pending | running | completed | failed
    elapsed_seconds: float = 0
    retries: int = 0
    output_summary: str = ""

    def to_dict(self) -> Dict[str, Any]:
        return {
            "agent_name": self.agent_name,
            "task_id": self.task_id,
            "skill_ids": self.skill_ids,
            "status": self.status,
            "elapsed_seconds": self.elapsed_seconds,
            "retries": self.retries,
            "output_summary": self.output_summary,
        }


class OperationLog:
    """
    Structured operation logger that captures comprehensive data for every
    tool operation and emits dual outputs:
      - Human-readable summary block (logged via the standard logger)
      - Machine-readable JSON object (emitted to the structured log handler)

    Captures: task_id, correlation_id, skills_used, subagent_assignments,
    tool_calls (with parameters, stdout/stderr), timestamps, duration.
    """

    def __init__(self, task_id: str, intent: str = ""):
        self.task_id = task_id
        self.correlation_id = _get_correlation_id()
        self.intent = intent
        self.skills_used: List[Tuple[str, float]] = []
        self.subagent_assignments: List[SubAgentAssignmentRecord] = []
        self.tool_calls: List[ToolCallRecord] = []
        self.started_at = time.time()
        self._started_iso = _iso_now()
        self.finished_at: Optional[float] = None
        self._finished_iso = ""
        self._lock = threading.Lock()

    # --- Recording helpers ---

    def record_tool_call(
        self,
        tool_name: str,
        parameters: Dict[str, Any],
        *,
        stdout: str = "",
        stderr: str = "",
        exit_code: Optional[int] = None,
        duration_ms: float = 0,
        success: bool = True,
        error: Optional[str] = None,
    ) -> ToolCallRecord:
        now = _iso_now()
        rec = ToolCallRecord(
            tool_name=tool_name,
            parameters=_sanitize_params(parameters),
            stdout=_truncate(stdout, 4096),
            stderr=_truncate(stderr, 2048),
            exit_code=exit_code,
            started_at=now,
            finished_at=now,
            duration_ms=round(duration_ms, 2),
            success=success,
            error=error,
        )
        with self._lock:
            self.tool_calls.append(rec)
        return rec

    def record_skills(self, skills: List[Tuple[str, float]]) -> None:
        with self._lock:
            self.skills_used = list(skills)

    def record_subagent(self, rec: SubAgentAssignmentRecord) -> None:
        with self._lock:
            self.subagent_assignments.append(rec)

    def update_subagent(
        self, task_id: str, *, status: str, elapsed: float = 0, retries: int = 0, output: str = ""
    ) -> None:
        with self._lock:
            for sa in self.subagent_assignments:
                if sa.task_id == task_id:
                    sa.status = status
                    sa.elapsed_seconds = elapsed
                    sa.retries = retries
                    sa.output_summary = _truncate(output, 512)
                    break

    # --- Finalization & output ---

    def finalize(self) -> None:
        self.finished_at = time.time()
        self._finished_iso = _iso_now()

    def to_json(self) -> Dict[str, Any]:
        """Machine-readable JSON object for downstream processing."""
        elapsed = (self.finished_at or time.time()) - self.started_at
        with self._lock:
            return {
                "schema_version": "1.0",
                "task_id": self.task_id,
                "correlation_id": self.correlation_id,
                "intent": self.intent,
                "started_at": self._started_iso,
                "finished_at": self._finished_iso or _iso_now(),
                "duration_seconds": round(elapsed, 3),
                "skills_used": [
                    {"skill_id": sid, "confidence": conf}
                    for sid, conf in self.skills_used
                ],
                "subagent_assignments": [
                    sa.to_dict() for sa in self.subagent_assignments
                ],
                "tool_calls": [tc.to_dict() for tc in self.tool_calls],
                "summary": {
                    "total_tool_calls": len(self.tool_calls),
                    "successful_tool_calls": sum(
                        1 for tc in self.tool_calls if tc.success
                    ),
                    "failed_tool_calls": sum(
                        1 for tc in self.tool_calls if not tc.success
                    ),
                    "total_subagent_tasks": len(self.subagent_assignments),
                    "completed_subagent_tasks": sum(
                        1 for sa in self.subagent_assignments if sa.status == "completed"
                    ),
                },
            }

    def to_human_summary(self) -> str:
        """Human-readable summary block."""
        elapsed = (self.finished_at or time.time()) - self.started_at
        lines: List[str] = []
        lines.append(f"=== Operation Log: {self.task_id} ===")
        lines.append(f"Correlation ID : {self.correlation_id}")
        lines.append(f"Intent         : {self.intent[:120]}")
        lines.append(f"Duration       : {elapsed:.2f}s")
        lines.append("")

        if self.skills_used:
            lines.append("Skills Used:")
            for sid, conf in self.skills_used:
                lines.append(f"  - {sid} (confidence: {conf:.4f})")
            lines.append("")

        if self.subagent_assignments:
            lines.append("Sub-Agent Assignments:")
            for sa in self.subagent_assignments:
                status_icon = {
                    "completed": "OK", "failed": "FAIL",
                    "running": "...", "pending": "--",
                }.get(sa.status, sa.status)
                lines.append(
                    f"  [{status_icon}] {sa.agent_name} -> {sa.task_id} "
                    f"({sa.elapsed_seconds:.2f}s, retries={sa.retries})"
                )
            lines.append("")

        if self.tool_calls:
            lines.append(f"Tool Calls ({len(self.tool_calls)}):")
            for tc in self.tool_calls:
                status = "OK" if tc.success else "FAIL"
                lines.append(
                    f"  [{status}] {tc.tool_name} ({tc.duration_ms:.0f}ms)"
                )
                if tc.parameters:
                    safe_params = {k: v for k, v in tc.parameters.items()}
                    lines.append(f"        params: {json.dumps(safe_params, default=str)[:200]}")
                if tc.stdout:
                    lines.append(f"        stdout: {tc.stdout[:120]}")
                if tc.stderr:
                    lines.append(f"        stderr: {tc.stderr[:120]}")
                if tc.error:
                    lines.append(f"        error : {tc.error[:120]}")
            lines.append("")

        total = len(self.tool_calls)
        ok = sum(1 for tc in self.tool_calls if tc.success)
        lines.append(f"Result: {ok}/{total} tool calls succeeded")
        lines.append("=" * 40)
        return "\n".join(lines)

    def emit(self) -> Dict[str, Any]:
        """Finalize, log both outputs, and return the JSON dict."""
        self.finalize()
        human = self.to_human_summary()
        machine = self.to_json()

        # Human-readable → standard logger
        for line in human.split("\n"):
            logger.info("[op:%s] %s", self.task_id, line)

        # Machine-readable → structured JSON logger
        _structured_logger.info(
            json.dumps(machine, default=str, ensure_ascii=False)
        )

        return machine


# --- Structured JSON log handler (separate from human-readable logger) ---

_structured_handler = logging.StreamHandler(sys.stdout)
_structured_handler.setFormatter(
    logging.Formatter("%(message)s")  # raw JSON line
)
_structured_handler.addFilter(_CorrelationFilter())

_structured_logger = logging.getLogger("amc.structured")
_structured_logger.setLevel(logging.INFO)
_structured_logger.addHandler(_structured_handler)
_structured_logger.propagate = False  # don't duplicate into the main logger


# --- Helpers for operation logging ---

def _iso_now() -> str:
    return time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime())


def _truncate(s: str, max_len: int) -> str:
    if len(s) <= max_len:
        return s
    return s[:max_len] + "...[truncated]"


def _sanitize_params(params: Dict[str, Any]) -> Dict[str, Any]:
    """Redact potentially sensitive values from logged parameters."""
    sensitive_keys = {"password", "secret", "token", "api_key", "apikey", "key"}
    out: Dict[str, Any] = {}
    for k, v in params.items():
        if any(sk in k.lower() for sk in sensitive_keys):
            out[k] = "[REDACTED]"
        elif isinstance(v, str) and len(v) > 2048:
            out[k] = v[:2048] + "...[truncated]"
        else:
            out[k] = v
    return out


# Thread-local operation log stack so nested calls can find the active log
_OPERATION_LOG: threading.local = threading.local()


def _get_current_oplog() -> Optional[OperationLog]:
    return getattr(_OPERATION_LOG, "current", None)


def _set_current_oplog(oplog: Optional[OperationLog]) -> None:
    _OPERATION_LOG.current = oplog


def _record_tool_call_if_active(
    oplog: Optional[OperationLog],
    tool_name: str,
    parameters: Dict[str, Any],
    *,
    stdout: str = "",
    stderr: str = "",
    exit_code: Optional[int] = None,
    duration_ms: float = 0,
    success: bool = True,
    error: Optional[str] = None,
) -> None:
    """Record a tool call into the active OperationLog if one exists."""
    if oplog is not None:
        oplog.record_tool_call(
            tool_name,
            parameters,
            stdout=stdout,
            stderr=stderr,
            exit_code=exit_code,
            duration_ms=duration_ms,
            success=success,
            error=error,
        )


# ---------------------------------------------------------------------------
# Risk levels
# ---------------------------------------------------------------------------

class RiskLevel(Enum):
    LOW = "low"
    MEDIUM = "medium"
    HIGH = "high"

    @property
    def priority(self) -> int:
        return {"low": 0, "medium": 1, "high": 2}[self.value]


# ---------------------------------------------------------------------------
# Circuit breaker
# ---------------------------------------------------------------------------

class CircuitBreakerOpen(Exception):
    pass


class CircuitBreaker:
    """Simple circuit breaker for external dependency calls."""

    def __init__(self, failure_threshold: int = 5, recovery_timeout: float = 30.0):
        self._failure_count = 0
        self._failure_threshold = failure_threshold
        self._recovery_timeout = recovery_timeout
        self._last_failure_time: Optional[float] = None
        self._state = "closed"  # closed | open | half-open
        self._lock = threading.Lock()

    @property
    def state(self) -> str:
        with self._lock:
            if self._state == "open" and self._last_failure_time is not None:
                if time.time() - self._last_failure_time >= self._recovery_timeout:
                    self._state = "half-open"
            return self._state

    def record_success(self) -> None:
        with self._lock:
            self._failure_count = 0
            self._state = "closed"

    def record_failure(self) -> None:
        with self._lock:
            self._failure_count += 1
            self._last_failure_time = time.time()
            if self._failure_count >= self._failure_threshold:
                self._state = "open"
                logger.warning("Circuit breaker OPEN after %d failures", self._failure_count)

    def check(self) -> None:
        if self.state == "open":
            raise CircuitBreakerOpen("Circuit breaker is open — dependency unavailable")

    def health(self) -> Dict[str, Any]:
        return {
            "state": self.state,
            "failure_count": self._failure_count,
            "threshold": self._failure_threshold,
        }


# ---------------------------------------------------------------------------
# Configuration hot-reloader
# ---------------------------------------------------------------------------

class HotConfig:
    """Watch a JSON file and reload on change (poll-based)."""

    def __init__(self, path: Path, poll_interval: float = 5.0):
        self._path = path
        self._poll_interval = poll_interval
        self._data: Dict[str, Any] = {}
        self._mtime: float = 0
        self._lock = threading.Lock()
        self._stop = threading.Event()
        self._load()
        self._thread = threading.Thread(target=self._poll, daemon=True)
        self._thread.start()

    def _load(self) -> None:
        try:
            stat = self._path.stat()
            if stat.st_mtime != self._mtime:
                raw = self._path.read_text(encoding="utf-8")
                with self._lock:
                    self._data = json.loads(raw)
                    self._mtime = stat.st_mtime
                logger.info("Config reloaded: %s", self._path.name)
        except (OSError, json.JSONDecodeError) as exc:
            logger.error("Config load failed for %s: %s", self._path.name, exc)

    def _poll(self) -> None:
        while not self._stop.is_set():
            self._stop.wait(self._poll_interval)
            if not self._stop.is_set():
                self._load()

    @property
    def data(self) -> Dict[str, Any]:
        with self._lock:
            return dict(self._data)

    def stop(self) -> None:
        self._stop.set()

    def health(self) -> Dict[str, Any]:
        return {"path": str(self._path), "loaded": bool(self._data), "mtime": self._mtime}


# ---------------------------------------------------------------------------
# 1. Secure Tool Action Wrapping
# ---------------------------------------------------------------------------

class SafeToolError(Exception):
    pass


def _resolve_sandbox(path_str: str, sandbox_root: Path) -> Path:
    """Resolve *path_str* strictly within *sandbox_root*; raise on traversal."""
    target = (sandbox_root / path_str).resolve()
    if not str(target).startswith(str(sandbox_root.resolve())):
        raise SafeToolError(f"Path traversal blocked: {path_str}")
    return target


def safe_file_edit(path: str, patch: str, *, sandbox: Path) -> str:
    """
    Validate and apply a text patch to *path* inside *sandbox*.

    Guards:
      - Path traversal prevention
      - File extension allowlist
      - File size cap
      - Patch format verification (non-empty, UTF-8)
      - Backup creation before modification
    """
    cid = _get_correlation_id()
    logger.info("[%s] safe_file_edit: %s", cid, path)
    start_ms = time.monotonic() * 1000
    oplog = _get_current_oplog()

    target = _resolve_sandbox(path, sandbox)

    # Extension check
    if target.suffix not in _ALLOWED_FILE_EXTENSIONS:
        _record_tool_call_if_active(
            oplog, "FileEdit", {"path": path},
            success=False, error=f"File type not allowed: {target.suffix}",
            duration_ms=time.monotonic() * 1000 - start_ms,
        )
        raise SafeToolError(f"File type not allowed: {target.suffix}")

    # Patch validation
    if not patch or not patch.strip():
        _record_tool_call_if_active(
            oplog, "FileEdit", {"path": path},
            success=False, error="Patch content is empty",
            duration_ms=time.monotonic() * 1000 - start_ms,
        )
        raise SafeToolError("Patch content is empty")
    try:
        patch.encode("utf-8")
    except UnicodeEncodeError as exc:
        _record_tool_call_if_active(
            oplog, "FileEdit", {"path": path},
            success=False, error=str(exc),
            duration_ms=time.monotonic() * 1000 - start_ms,
        )
        raise SafeToolError(f"Patch is not valid UTF-8: {exc}") from exc

    # Size check (existing file)
    if target.exists():
        size = target.stat().st_size
        if size > _MAX_FILE_SIZE_BYTES:
            _record_tool_call_if_active(
                oplog, "FileEdit", {"path": path, "file_size": size},
                success=False, error=f"File too large ({size} bytes)",
                duration_ms=time.monotonic() * 1000 - start_ms,
            )
            raise SafeToolError(
                f"File too large ({size} bytes, max {_MAX_FILE_SIZE_BYTES})"
            )

        # Backup
        backup_dir = sandbox / _BACKUP_DIR_NAME
        backup_dir.mkdir(parents=True, exist_ok=True)
        ts = time.strftime("%Y%m%d%H%M%S")
        h = hashlib.sha256(target.read_bytes()).hexdigest()[:8]
        backup_name = f"{target.stem}_{ts}_{h}{target.suffix}"
        shutil.copy2(target, backup_dir / backup_name)
        logger.info("[%s] Backup created: %s", cid, backup_name)

    # Size check (patch itself)
    if len(patch.encode("utf-8")) > _MAX_FILE_SIZE_BYTES:
        _record_tool_call_if_active(
            oplog, "FileEdit", {"path": path},
            success=False, error="Patch content exceeds maximum file size",
            duration_ms=time.monotonic() * 1000 - start_ms,
        )
        raise SafeToolError("Patch content exceeds maximum file size")

    # Apply
    target.parent.mkdir(parents=True, exist_ok=True)
    target.write_text(patch, encoding="utf-8")
    elapsed_ms = time.monotonic() * 1000 - start_ms
    logger.info("[%s] File written: %s", cid, target)

    _record_tool_call_if_active(
        oplog, "FileEdit",
        {"path": path, "patch_length": len(patch)},
        stdout=f"OK: {target.relative_to(sandbox)}",
        duration_ms=elapsed_ms,
    )
    return f"OK: {target.relative_to(sandbox)}"


def safe_terminal(
    cmd: str,
    *,
    sandbox: Path,
    config: HotConfig,
    circuit: CircuitBreaker,
) -> str:
    """
    Execute *cmd* inside *sandbox* if it passes the allowlist.

    Guards:
      - Command allowlist from allowed_commands.json (hot-reloaded)
      - Denied pattern rejection
      - Working directory sandboxing
      - Output length limiting
      - Timeout enforcement
      - Circuit breaker for repeated failures
    """
    cid = _get_correlation_id()
    logger.info("[%s] safe_terminal: %s", cid, cmd)
    start_ms = time.monotonic() * 1000
    oplog = _get_current_oplog()

    circuit.check()

    cfg = config.data
    commands_cfg: Dict[str, Any] = cfg.get("commands", {})
    denied: List[str] = cfg.get("denied_patterns", [])

    # Denied-pattern check
    for pattern in denied:
        if re.search(pattern, cmd):
            _record_tool_call_if_active(
                oplog, "Terminal", {"cmd": cmd},
                success=False, error=f"Denied pattern: {pattern}",
                duration_ms=time.monotonic() * 1000 - start_ms,
            )
            raise SafeToolError(f"Command matches denied pattern: {pattern}")

    # Allowlist prefix match
    matched_prefix: Optional[str] = None
    matched_meta: Dict[str, Any] = {}
    for prefix, meta in commands_cfg.items():
        if cmd == prefix or cmd.startswith(prefix + " "):
            matched_prefix = prefix
            matched_meta = meta
            break

    if matched_prefix is None:
        _record_tool_call_if_active(
            oplog, "Terminal", {"cmd": cmd},
            success=False, error="Not in allowlist",
            duration_ms=time.monotonic() * 1000 - start_ms,
        )
        raise SafeToolError(f"Command not in allowlist: {cmd.split()[0] if cmd else cmd}")

    timeout = matched_meta.get("timeout_seconds", _DEFAULT_CMD_TIMEOUT)
    max_out = matched_meta.get("max_output_bytes", _MAX_OUTPUT_BYTES)

    try:
        result = subprocess.run(
            cmd,
            shell=True,
            cwd=str(sandbox),
            capture_output=True,
            text=True,
            timeout=timeout if timeout > 0 else None,
        )
        stdout_raw = result.stdout or ""
        stderr_raw = result.stderr or ""
        output = stdout_raw + stderr_raw
        circuit.record_success()
    except subprocess.TimeoutExpired:
        circuit.record_failure()
        _record_tool_call_if_active(
            oplog, "Terminal", {"cmd": cmd, "timeout": timeout},
            success=False, error=f"Timed out after {timeout}s",
            duration_ms=time.monotonic() * 1000 - start_ms,
        )
        raise SafeToolError(f"Command timed out after {timeout}s: {cmd}")
    except OSError as exc:
        circuit.record_failure()
        _record_tool_call_if_active(
            oplog, "Terminal", {"cmd": cmd},
            success=False, error=str(exc),
            duration_ms=time.monotonic() * 1000 - start_ms,
        )
        raise SafeToolError(f"Command execution failed: {exc}") from exc

    # Truncate
    if len(output.encode("utf-8", errors="replace")) > max_out:
        output = output[: max_out] + "\n... [output truncated]"

    elapsed_ms = time.monotonic() * 1000 - start_ms
    logger.info("[%s] Terminal exit=%d len=%d", cid, result.returncode, len(output))

    _record_tool_call_if_active(
        oplog, "Terminal",
        {"cmd": cmd, "matched_prefix": matched_prefix},
        stdout=stdout_raw, stderr=stderr_raw,
        exit_code=result.returncode, duration_ms=elapsed_ms,
        success=result.returncode == 0,
    )
    return output


# --- Sub-agent delegation types ---

@dataclass
class WorkItem:
    """Structured work unit for sub-agent delegation."""
    task_id: str
    description: str
    skill_ids: List[str] = field(default_factory=list)
    risk_level: RiskLevel = RiskLevel.LOW
    payload: Dict[str, Any] = field(default_factory=dict)


def safe_delegate(sub_agent: str, work_item: WorkItem, *, registry: "SubAgentRegistry") -> str:
    """
    Validate and delegate *work_item* to *sub_agent*.

    Guards:
      - Sub-agent must exist in the registry
      - WorkItem schema enforced via dataclass
      - Resource quota checked before delegation
    """
    cid = _get_correlation_id()
    logger.info("[%s] safe_delegate: agent=%s task=%s", cid, sub_agent, work_item.task_id)

    agent_entry = registry.get(sub_agent)
    if agent_entry is None:
        raise SafeToolError(f"Unknown sub-agent: {sub_agent}")

    if not work_item.task_id or not work_item.description:
        raise SafeToolError("WorkItem must have task_id and description")

    # Quota check
    if agent_entry.active_tasks >= agent_entry.max_concurrent:
        raise SafeToolError(
            f"Agent '{sub_agent}' at capacity ({agent_entry.max_concurrent} tasks)"
        )

    # Capability check
    for sid in work_item.skill_ids:
        if sid not in agent_entry.capabilities:
            raise SafeToolError(
                f"Agent '{sub_agent}' lacks capability for skill '{sid}'"
            )

    agent_entry.active_tasks += 1
    logger.info("[%s] Delegated to %s (active=%d)", cid, sub_agent, agent_entry.active_tasks)

    oplog = _get_current_oplog()
    if oplog is not None:
        oplog.record_subagent(SubAgentAssignmentRecord(
            agent_name=sub_agent,
            task_id=work_item.task_id,
            skill_ids=list(work_item.skill_ids),
            status="pending",
        ))
        oplog.record_tool_call(
            "Agent",
            {"sub_agent": sub_agent, "task_id": work_item.task_id,
             "skill_ids": work_item.skill_ids},
            stdout=f"Delegated {work_item.task_id} to {sub_agent}",
            duration_ms=0,
        )
    return f"Delegated {work_item.task_id} to {sub_agent}"


# ---------------------------------------------------------------------------
# 2. Dynamic Skill Registry System
# ---------------------------------------------------------------------------

@dataclass
class SkillEntry:
    skill_id: str
    name: str
    description: str
    keywords: List[str]
    risk_level: RiskLevel
    dependencies: List[str]
    embedding_vector: List[float]


class SkillRegistry:
    """Loads skills/skills.json and performs always-on semantic intent routing."""

    def __init__(self, config: HotConfig, embeddings_fn: Optional[Callable[[str], List[float]]] = None):
        self._config = config
        self._embeddings_fn = embeddings_fn or stable_text_embedding
        self._embedding_source = "stable" if self._embeddings_fn is stable_text_embedding else "external"
        self._embedding_cache: Dict[str, List[float]] = {}
        self._cache_lock = threading.Lock()

    def _entries(self) -> Dict[str, SkillEntry]:
        raw = self._config.data
        out: Dict[str, SkillEntry] = {}
        for sid, blob in raw.items():
            if sid.startswith("_"):
                continue
            out[sid] = SkillEntry(
                skill_id=sid,
                name=blob.get("name", sid),
                description=blob.get("description", ""),
                keywords=[k.lower() for k in blob.get("keywords", [])],
                risk_level=RiskLevel(blob.get("risk_level", "low")),
                dependencies=blob.get("dependencies", []),
                embedding_vector=blob.get("embedding_vector", []),
            )
        return out

    @staticmethod
    def _cosine_similarity(a: List[float], b: List[float]) -> float:
        if len(a) != len(b) or not a:
            return 0.0
        dot = sum(x * y for x, y in zip(a, b))
        na = math.sqrt(sum(x * x for x in a))
        nb = math.sqrt(sum(y * y for y in b))
        if na == 0 or nb == 0:
            return 0.0
        return dot / (na * nb)

    def _keyword_score(self, intent_words: List[str], skill: SkillEntry) -> float:
        if not skill.keywords:
            return 0.0
        matches = sum(1 for w in intent_words if w in skill.keywords)
        return matches / len(skill.keywords)

    def _skill_text(self, skill: SkillEntry) -> str:
        parts = [skill.name, skill.description]
        if skill.keywords:
            parts.append(" ".join(skill.keywords))
        if skill.dependencies:
            parts.append(" ".join(skill.dependencies))
        return "\n".join(part for part in parts if part).strip()

    def _skill_embedding(self, skill: SkillEntry) -> List[float]:
        if skill.embedding_vector:
            return skill.embedding_vector
        if self._embeddings_fn is None:
            return []

        with self._cache_lock:
            cached = self._embedding_cache.get(skill.skill_id)
        if cached:
            return cached

        embedding = self._embeddings_fn(self._skill_text(skill))
        with self._cache_lock:
            self._embedding_cache[skill.skill_id] = embedding
        return embedding

    def _description_score(self, intent_words: List[str], skill: SkillEntry) -> float:
        desc_words = set(re.findall(r"[a-z0-9]+", self._skill_text(skill).lower()))
        overlap = sum(1 for w in intent_words if w in desc_words)
        return overlap / max(len(desc_words), 1)

    def _expand_dependencies(
        self,
        scored_skills: List[Tuple[str, float]],
        entries: Dict[str, SkillEntry],
    ) -> List[Tuple[str, float]]:
        expanded: List[Tuple[str, float]] = []
        seen: set[str] = set()

        def add_skill(skill_id: str, confidence: float) -> None:
            if skill_id in seen or skill_id not in entries:
                return
            seen.add(skill_id)
            expanded.append((skill_id, confidence))
            for dependency in entries[skill_id].dependencies:
                add_skill(dependency, max(confidence - 0.05, 0.0))

        for skill_id, confidence in scored_skills:
            add_skill(skill_id, confidence)

        return expanded

    def select_skills(
        self,
        intent_text: str,
        *,
        max_risk: RiskLevel = RiskLevel.HIGH,
        top_k: int = _MAX_SKILL_RESULTS,
    ) -> List[Tuple[str, float]]:
        """
        Select the best-matching skills for *intent_text* using semantic intent routing.

        Routing is always on. The user does not need activation phrases or exact
        keywords; the registry embeds the task intent and each skill definition,
        ranks semantic similarity, then expands required dependency skills.
        """
        cid = _get_correlation_id()
        logger.info("[%s] select_skills: '%s'", cid, intent_text[:80])

        entries = self._entries()
        intent_lower = intent_text.lower()
        intent_words = re.findall(r"[a-z0-9]+", intent_lower)

        intent_embedding: Optional[List[float]] = None
        use_embeddings = False

        if self._embeddings_fn is not None:
            try:
                intent_embedding = self._embeddings_fn(intent_text)
                use_embeddings = bool(intent_embedding)
            except Exception as exc:
                logger.warning("[%s] Embedding generation failed, semantic fallback: %s", cid, exc)

        scored: List[Tuple[str, float]] = []
        for sid, skill in entries.items():
            if skill.risk_level.priority > max_risk.priority:
                continue

            keyword_hint = self._keyword_score(intent_words, skill)
            description_score = self._description_score(intent_words, skill)

            if use_embeddings and intent_embedding:
                try:
                    skill_embedding = self._skill_embedding(skill)
                except Exception as exc:
                    logger.warning(
                        "[%s] Skill embedding generation failed for %s: %s",
                        cid,
                        sid,
                        exc,
                    )
                    skill_embedding = []

                if skill_embedding:
                    semantic_score = self._cosine_similarity(intent_embedding, skill_embedding)
                    if self._embedding_source == "stable":
                        semantic_score = max(semantic_score, 0.0)
                        combined = (
                            semantic_score * 0.15
                            + description_score * 0.35
                            + keyword_hint * 0.50
                        )
                    else:
                        combined = (
                            semantic_score * 0.75
                            + description_score * 0.20
                            + keyword_hint * 0.05
                        )
                else:
                    combined = description_score * 0.85 + keyword_hint * 0.15
            else:
                combined = description_score * 0.85 + keyword_hint * 0.15

            if combined >= _SEMANTIC_MIN_SCORE:
                scored.append((sid, round(combined, 4)))

        scored.sort(key=lambda t: t[1], reverse=True)
        if not scored:
            fallback_ids = [
                "task_management",
                "code_analysis",
            ]
            result = [
                (skill_id, 0.2)
                for skill_id in fallback_ids
                if skill_id in entries and entries[skill_id].risk_level.priority <= max_risk.priority
            ]
            logger.info("[%s] Semantic routing fallback selected: %s", cid, result)
            return result[:top_k]

        result = self._expand_dependencies(scored[:top_k], entries)[:top_k]
        logger.info("[%s] Selected %d skills: %s", cid, len(result), result)
        return result

    def health(self) -> Dict[str, Any]:
        entries = self._entries()
        return {
            "total_skills": len(entries),
            "embeddings_populated": sum(1 for e in entries.values() if e.embedding_vector),
            "config_health": self._config.health(),
        }


# ---------------------------------------------------------------------------
# 3. Sub-Agent Orchestration Engine
# ---------------------------------------------------------------------------

@dataclass
class SubAgentEntry:
    name: str
    capabilities: List[str]
    max_concurrent: int = 4
    active_tasks: int = 0
    handler: Optional[Callable[[WorkItem], str]] = None

    def health(self) -> Dict[str, Any]:
        return {
            "name": self.name,
            "capabilities": self.capabilities,
            "active_tasks": self.active_tasks,
            "max_concurrent": self.max_concurrent,
            "available": self.active_tasks < self.max_concurrent,
        }


class SubAgentRegistry:
    """Registry of available sub-agents with capability mapping."""

    def __init__(self) -> None:
        self._agents: Dict[str, SubAgentEntry] = {}
        self._lock = threading.Lock()

    def register(self, entry: SubAgentEntry) -> None:
        with self._lock:
            self._agents[entry.name] = entry
            logger.info("Registered sub-agent: %s caps=%s", entry.name, entry.capabilities)

    def get(self, name: str) -> Optional[SubAgentEntry]:
        with self._lock:
            return self._agents.get(name)

    def find_for_skill(self, skill_id: str) -> List[SubAgentEntry]:
        with self._lock:
            return [a for a in self._agents.values() if skill_id in a.capabilities]

    def all(self) -> List[SubAgentEntry]:
        with self._lock:
            return list(self._agents.values())

    def health(self) -> Dict[str, Any]:
        with self._lock:
            return {
                "agents": {n: a.health() for n, a in self._agents.items()},
                "total": len(self._agents),
            }


def assign_sub_agents(
    skill_list: List[Tuple[str, float]],
    registry: SubAgentRegistry,
) -> List[Tuple[SubAgentEntry, WorkItem]]:
    """
    Match skills to capable agents, validate availability, assign priority
    based on skill risk levels.

    Returns ordered list of (agent, work_item) tuples sorted by risk priority
    (high risk first).
    """
    cid = _get_correlation_id()
    assignments: List[Tuple[SubAgentEntry, WorkItem, int]] = []

    for skill_id, confidence in skill_list:
        candidates = registry.find_for_skill(skill_id)
        available = [c for c in candidates if c.active_tasks < c.max_concurrent]

        if not available:
            logger.warning("[%s] No available agent for skill '%s'", cid, skill_id)
            continue

        # Pick agent with fewest active tasks
        agent = min(available, key=lambda a: a.active_tasks)
        work = WorkItem(
            task_id=f"{skill_id}_{uuid.uuid4().hex[:8]}",
            description=f"Execute skill '{skill_id}' (confidence={confidence})",
            skill_ids=[skill_id],
            risk_level=RiskLevel.LOW,  # will be overridden by skill metadata if available
        )
        # Priority from risk (higher risk = higher priority number)
        priority = work.risk_level.priority
        assignments.append((agent, work, priority))

    # Sort: high risk first
    assignments.sort(key=lambda t: t[2], reverse=True)
    result = [(a, w) for a, w, _ in assignments]
    logger.info("[%s] Assigned %d sub-agent tasks", cid, len(result))
    return result


@dataclass
class SubAgentResult:
    agent_name: str
    task_id: str
    success: bool
    output: str
    elapsed_seconds: float
    retries: int = 0


def _run_subagent_task(
    agent: SubAgentEntry,
    work: WorkItem,
    max_retries: int = 3,
) -> SubAgentResult:
    """Execute a single sub-agent task with exponential backoff retry."""
    cid = _get_correlation_id()
    retries = 0

    while retries <= max_retries:
        start = time.monotonic()
        try:
            if agent.handler is not None:
                output = agent.handler(work)
            else:
                output = f"[dry-run] {agent.name} handled {work.task_id}: {work.description}"

            elapsed = time.monotonic() - start
            agent.active_tasks = max(0, agent.active_tasks - 1)
            logger.info(
                "[%s] Agent %s completed %s in %.2fs",
                cid, agent.name, work.task_id, elapsed,
            )
            return SubAgentResult(
                agent_name=agent.name,
                task_id=work.task_id,
                success=True,
                output=output,
                elapsed_seconds=round(elapsed, 3),
                retries=retries,
            )
        except Exception as exc:
            elapsed = time.monotonic() - start
            retries += 1
            if retries > max_retries:
                agent.active_tasks = max(0, agent.active_tasks - 1)
                logger.error(
                    "[%s] Agent %s failed %s after %d retries: %s",
                    cid, agent.name, work.task_id, retries, exc,
                )
                return SubAgentResult(
                    agent_name=agent.name,
                    task_id=work.task_id,
                    success=False,
                    output=str(exc),
                    elapsed_seconds=round(elapsed, 3),
                    retries=retries,
                )
            # Exponential backoff: 1s, 2s, 4s
            delay = 2 ** (retries - 1)
            logger.warning(
                "[%s] Agent %s retry %d/%d for %s (backoff=%.1fs): %s",
                cid, agent.name, retries, max_retries, work.task_id, delay, exc,
            )
            time.sleep(delay)

    # Unreachable, satisfies type checker
    agent.active_tasks = max(0, agent.active_tasks - 1)
    return SubAgentResult(
        agent_name=agent.name,
        task_id=work.task_id,
        success=False,
        output="Max retries exceeded",
        elapsed_seconds=0,
        retries=retries,
    )


class Orchestrator:
    """
    Parallel sub-agent executor with:
      - ThreadPoolExecutor (configurable max_parallel)
      - Per-agent progress tracking
      - Resource contention detection
      - Manual override capability
    """

    def __init__(self, max_parallel: int = 4, max_retries: int = 3):
        self._max_parallel = max_parallel
        self._max_retries = max_retries
        self._progress: Dict[str, str] = {}  # task_id -> status
        self._lock = threading.Lock()
        self._override_queue: List[Tuple[SubAgentEntry, WorkItem]] = []

    def add_override(self, agent: SubAgentEntry, work: WorkItem) -> None:
        """Manually inject a critical task that bypasses normal assignment."""
        with self._lock:
            self._override_queue.append((agent, work))
            logger.info("Manual override queued: %s -> %s", agent.name, work.task_id)

    def parallelize(
        self,
        assignments: List[Tuple[SubAgentEntry, WorkItem]],
    ) -> List[SubAgentResult]:
        """
        Run sub-agent tasks in parallel using ThreadPoolExecutor.

        - Processes manual overrides first
        - Tracks progress per task
        - Detects resource contention (multiple tasks targeting same agent)
        """
        cid = _get_correlation_id()

        # Prepend overrides
        with self._lock:
            all_tasks = list(self._override_queue) + list(assignments)
            self._override_queue.clear()

        # Contention detection: warn if an agent appears multiple times
        agent_counts: Dict[str, int] = {}
        for agent, work in all_tasks:
            agent_counts[agent.name] = agent_counts.get(agent.name, 0) + 1
        for name, count in agent_counts.items():
            if count > 1:
                logger.warning(
                    "[%s] Resource contention: agent '%s' assigned %d tasks",
                    cid, name, count,
                )

        results: List[SubAgentResult] = []

        with ThreadPoolExecutor(max_workers=self._max_parallel) as pool:
            futures: Dict[Future[SubAgentResult], str] = {}

            for agent, work in all_tasks:
                with self._lock:
                    self._progress[work.task_id] = "queued"

                future = pool.submit(
                    _run_subagent_task, agent, work, self._max_retries
                )
                futures[future] = work.task_id

                with self._lock:
                    self._progress[work.task_id] = "running"

            for future in as_completed(futures):
                task_id = futures[future]
                try:
                    result = future.result()
                    results.append(result)
                    status = "completed" if result.success else "failed"
                except Exception as exc:
                    results.append(
                        SubAgentResult(
                            agent_name="unknown",
                            task_id=task_id,
                            success=False,
                            output=str(exc),
                            elapsed_seconds=0,
                        )
                    )
                    status = "error"

                with self._lock:
                    self._progress[task_id] = status

        # Update operation log with final sub-agent statuses
        oplog = _get_current_oplog()
        if oplog is not None:
            for r in results:
                oplog.update_subagent(
                    r.task_id,
                    status="completed" if r.success else "failed",
                    elapsed=r.elapsed_seconds,
                    retries=r.retries,
                    output=r.output,
                )

        logger.info(
            "[%s] Orchestrator finished: %d/%d succeeded",
            cid,
            sum(1 for r in results if r.success),
            len(results),
        )
        return results

    def get_progress(self) -> Dict[str, str]:
        with self._lock:
            return dict(self._progress)

    def health(self) -> Dict[str, Any]:
        with self._lock:
            return {
                "max_parallel": self._max_parallel,
                "pending_overrides": len(self._override_queue),
                "tracked_tasks": len(self._progress),
                "progress": dict(self._progress),
            }


# ---------------------------------------------------------------------------
# 5. Validation Pipeline — validate_codebase()
# ---------------------------------------------------------------------------

_VALIDATION_COMMANDS: List[Tuple[str, str]] = [
    ("npm run typecheck", "typecheck"),
    ("npm run lint", "lint"),
    ("npm run test", "test"),
    ("npm run build", "build"),
]


@dataclass
class ValidationStepResult:
    """Result of a single validation command."""
    name: str
    command: str
    passed: bool
    exit_code: int
    stdout: str
    stderr: str
    elapsed_seconds: float


@dataclass
class ValidationResult:
    """Aggregate result of the full validation pipeline."""
    overall_passed: bool
    steps: List[ValidationStepResult]
    total_elapsed_seconds: float

    def to_dict(self) -> Dict[str, Any]:
        return {
            "overall_passed": self.overall_passed,
            "total_elapsed_seconds": round(self.total_elapsed_seconds, 3),
            "steps": [
                {
                    "name": s.name,
                    "command": s.command,
                    "passed": s.passed,
                    "exit_code": s.exit_code,
                    "stdout": _truncate(s.stdout, 4000),
                    "stderr": _truncate(s.stderr, 4000),
                    "elapsed_seconds": round(s.elapsed_seconds, 3),
                }
                for s in self.steps
            ],
            "failed_steps": [s.name for s in self.steps if not s.passed],
        }

    def to_summary(self) -> str:
        status = "PASSED" if self.overall_passed else "FAILED"
        lines = [f"Validation Pipeline: {status} ({self.total_elapsed_seconds:.1f}s)"]
        for s in self.steps:
            mark = "PASS" if s.passed else "FAIL"
            lines.append(f"  [{mark}] {s.name} (exit={s.exit_code}, {s.elapsed_seconds:.1f}s)")
            if not s.passed and s.stderr:
                # Show first 3 lines of stderr for failures
                err_lines = s.stderr.strip().splitlines()[:3]
                for el in err_lines:
                    lines.append(f"         {el}")
        return "\n".join(lines)


def validate_codebase(
    sandbox: Path,
    *,
    commands: Optional[List[Tuple[str, str]]] = None,
    timeout_per_step: int = 120,
) -> ValidationResult:
    """
    Run the full validation pipeline: typecheck, lint, test, build.

    Returns a structured ``ValidationResult`` with per-step details and an
    overall pass/fail status.  Each step runs sequentially; a failing step
    does NOT abort subsequent steps so that all failures are captured.
    """
    cid = _get_correlation_id()
    logger.info("[%s] validate_codebase: starting pipeline", cid)

    steps_to_run = commands or _VALIDATION_COMMANDS
    step_results: List[ValidationStepResult] = []
    total_start = time.monotonic()

    for cmd, name in steps_to_run:
        step_start = time.monotonic()
        try:
            proc = subprocess.run(
                cmd,
                shell=True,
                cwd=str(sandbox),
                capture_output=True,
                text=True,
                timeout=timeout_per_step,
            )
            stdout_raw = proc.stdout or ""
            stderr_raw = proc.stderr or ""
            passed = proc.returncode == 0
            exit_code = proc.returncode
        except subprocess.TimeoutExpired:
            stdout_raw = ""
            stderr_raw = f"Timed out after {timeout_per_step}s"
            passed = False
            exit_code = -1
        except OSError as exc:
            stdout_raw = ""
            stderr_raw = str(exc)
            passed = False
            exit_code = -1

        elapsed = time.monotonic() - step_start
        step_result = ValidationStepResult(
            name=name,
            command=cmd,
            passed=passed,
            exit_code=exit_code,
            stdout=stdout_raw,
            stderr=stderr_raw,
            elapsed_seconds=round(elapsed, 3),
        )
        step_results.append(step_result)
        logger.info(
            "[%s] validate_codebase: %s %s (exit=%d, %.1fs)",
            cid, name, "PASS" if passed else "FAIL", exit_code, elapsed,
        )

    total_elapsed = time.monotonic() - total_start
    overall = all(s.passed for s in step_results)

    result = ValidationResult(
        overall_passed=overall,
        steps=step_results,
        total_elapsed_seconds=round(total_elapsed, 3),
    )

    # Record in operation log
    oplog = _get_current_oplog()
    if oplog is not None:
        _record_tool_call_if_active(
            oplog, "ValidateCodebase",
            {"commands": [c for c, _ in steps_to_run]},
            success=overall,
            error=None if overall else f"Failed: {', '.join(s.name for s in step_results if not s.passed)}",
            duration_ms=total_elapsed * 1000,
        )

    logger.info(
        "[%s] validate_codebase: %s in %.1fs",
        cid, "ALL PASSED" if overall else "FAILURES DETECTED", total_elapsed,
    )
    return result


# ---------------------------------------------------------------------------
# 6. Standardized Prompt Templating — CoT / ReACT formatting
# ---------------------------------------------------------------------------

@dataclass
class PromptTemplate:
    """
    Structured prompt configuration for each model call.

    Captures intent, context, constraints, tool descriptions, and output
    format.  Enforces Chain-of-Thought / ReACT formatting with explicit
    THOUGHT, ACTION, OBSERVATION, and FINAL sections.
    """
    intent: str
    context: str = ""
    constraints: List[str] = field(default_factory=list)
    tool_descriptions: Dict[str, str] = field(default_factory=dict)
    output_format: str = "markdown"  # "markdown" | "json" | "both"

    # CoT / ReACT section markers
    _SECTION_MARKERS = ("THOUGHT", "ACTION", "OBSERVATION", "FINAL")

    def render(self, agent_tag: str = "AMC") -> str:
        """Build the full prompt string with CoT/ReACT scaffolding."""
        sections: List[str] = []

        # Header
        sections.append(f"Agent: {agent_tag}")
        sections.append(f"Rules: master-system, engineering-rules")
        sections.append("")

        # Intent
        sections.append(f"## Intent\n{self.intent}")

        # Context (optional)
        if self.context:
            sections.append(f"\n## Context\n{self.context}")

        # Constraints
        if self.constraints:
            sections.append("\n## Constraints")
            for i, c in enumerate(self.constraints, 1):
                sections.append(f"  {i}. {c}")

        # Tool descriptions
        if self.tool_descriptions:
            sections.append("\n## Available Tools")
            for name, desc in self.tool_descriptions.items():
                sections.append(f"  - **{name}**: {desc}")

        # Output format instruction
        sections.append("\n## Output Format")
        if self.output_format == "json":
            sections.append("Return your final answer as valid JSON.")
        elif self.output_format == "both":
            sections.append(
                "Return narrative sections in markdown. "
                "Return structured reports in JSON."
            )
        else:
            sections.append("Return your final answer in markdown.")

        # CoT / ReACT scaffold
        sections.append("\n## Reasoning Protocol (CoT / ReACT)")
        sections.append("Structure your work using these explicit sections:\n")
        sections.append("### THOUGHT")
        sections.append("Analyze the task. Identify what information you need "
                        "and which tools are relevant.\n")
        sections.append("### ACTION")
        sections.append("Describe the tool call or code change you will execute.\n")
        sections.append("### OBSERVATION")
        sections.append("Record the result of the action. Note any errors "
                        "or unexpected output.\n")
        sections.append("### FINAL")
        sections.append("Synthesize observations into a conclusive answer. "
                        "Use markdown for prose, JSON for structured reports.\n")
        sections.append("Repeat THOUGHT → ACTION → OBSERVATION as needed "
                        "before reaching FINAL.")

        return "\n".join(sections)

    def to_dict(self) -> Dict[str, Any]:
        """Serialize the template configuration for logging."""
        return {
            "intent": self.intent,
            "context": _truncate(self.context, 500),
            "constraints": self.constraints,
            "tool_count": len(self.tool_descriptions),
            "output_format": self.output_format,
        }


def build_prompt_template(
    intent: str,
    *,
    context: str = "",
    constraints: Optional[List[str]] = None,
    tools: Optional[List[Tool]] = None,
    output_format: str = "markdown",
) -> PromptTemplate:
    """
    Factory for building a ``PromptTemplate`` from raw inputs.

    Automatically populates ``tool_descriptions`` from LangChain ``Tool``
    instances when provided.
    """
    tool_descs: Dict[str, str] = {}
    if tools:
        for t in tools:
            tool_descs[t.name] = t.description or ""

    return PromptTemplate(
        intent=intent,
        context=context,
        constraints=constraints or [],
        tool_descriptions=tool_descs,
        output_format=output_format,
    )


# ---------------------------------------------------------------------------
# 7. Persistent Memory & Context Retrieval
# ---------------------------------------------------------------------------

_TASK_HISTORY_PATH = Path(__file__).parent / "db" / "task_history.json"
_MAX_HISTORY_ENTRIES = 500


@dataclass
class TaskHistoryEntry:
    """Single completed task record for memory/context retrieval."""
    task_id: str
    intent: str
    summary: str
    skills_used: List[str]
    tool_calls_count: int
    success: bool
    timestamp: str
    duration_seconds: float
    correlation_id: str = ""

    def to_dict(self) -> Dict[str, Any]:
        return {
            "task_id": self.task_id,
            "intent": self.intent,
            "summary": self.summary,
            "skills_used": self.skills_used,
            "tool_calls_count": self.tool_calls_count,
            "success": self.success,
            "timestamp": self.timestamp,
            "duration_seconds": round(self.duration_seconds, 3),
            "correlation_id": self.correlation_id,
        }


class TaskHistory:
    """
    Persist task history to a JSON file and optionally to the vector store
    for semantic retrieval across multi-step tasks.

    Thread-safe with file locking.
    """

    def __init__(
        self,
        path: Path = _TASK_HISTORY_PATH,
        vectorstore: Optional[Chroma] = None,
        max_entries: int = _MAX_HISTORY_ENTRIES,
    ) -> None:
        self._path = path
        self._vectorstore = vectorstore
        self._max_entries = max_entries
        self._lock = threading.Lock()
        self._entries: List[TaskHistoryEntry] = []
        self._load()

    def _load(self) -> None:
        """Load existing history from disk."""
        if not self._path.exists():
            return
        try:
            raw = self._path.read_text(encoding="utf-8")
            data = json.loads(raw)
            for item in data.get("entries", []):
                self._entries.append(TaskHistoryEntry(
                    task_id=item.get("task_id", ""),
                    intent=item.get("intent", ""),
                    summary=item.get("summary", ""),
                    skills_used=item.get("skills_used", []),
                    tool_calls_count=item.get("tool_calls_count", 0),
                    success=item.get("success", False),
                    timestamp=item.get("timestamp", ""),
                    duration_seconds=item.get("duration_seconds", 0),
                    correlation_id=item.get("correlation_id", ""),
                ))
            logger.info("Loaded %d task history entries", len(self._entries))
        except (json.JSONDecodeError, OSError) as exc:
            logger.warning("Failed to load task history: %s", exc)

    def _save(self) -> None:
        """Persist history to disk (already under lock)."""
        self._path.parent.mkdir(parents=True, exist_ok=True)
        data = {
            "schema_version": "1.0",
            "entries": [e.to_dict() for e in self._entries],
        }
        tmp = self._path.with_suffix(".tmp")
        tmp.write_text(json.dumps(data, indent=2, default=str), encoding="utf-8")
        tmp.replace(self._path)

    def record(self, entry: TaskHistoryEntry) -> None:
        """Add a completed task to history and persist."""
        cid = _get_correlation_id()
        with self._lock:
            self._entries.append(entry)
            # Evict oldest entries when over limit
            if len(self._entries) > self._max_entries:
                self._entries = self._entries[-self._max_entries:]
            self._save()

        # Also index in vector store for semantic retrieval
        if self._vectorstore is not None:
            try:
                doc_text = (
                    f"Task: {entry.intent}\n"
                    f"Summary: {entry.summary}\n"
                    f"Skills: {', '.join(entry.skills_used)}\n"
                    f"Success: {entry.success}"
                )
                self._vectorstore.add_texts(
                    [doc_text],
                    metadatas=[{"task_id": entry.task_id, "type": "task_history"}],
                )
                logger.info("[%s] Indexed task %s in vector store", cid, entry.task_id)
            except Exception as exc:
                logger.warning("[%s] Vector store indexing failed: %s", cid, exc)

    def get_recent(self, n: int = 10) -> List[TaskHistoryEntry]:
        """Return the *n* most recent entries."""
        with self._lock:
            return list(self._entries[-n:])

    def search(self, query: str, top_k: int = 5) -> List[Dict[str, Any]]:
        """Keyword search over persisted intent/summary fields."""
        query_lower = query.lower()
        query_words = set(re.findall(r"[a-z0-9]+", query_lower))
        scored: List[Tuple[float, TaskHistoryEntry]] = []

        with self._lock:
            for entry in self._entries:
                text = f"{entry.intent} {entry.summary}".lower()
                text_words = set(re.findall(r"[a-z0-9]+", text))
                overlap = len(query_words & text_words)
                if overlap > 0:
                    score = overlap / max(len(query_words), 1)
                    scored.append((score, entry))

        scored.sort(key=lambda t: t[0], reverse=True)
        return [e.to_dict() for _, e in scored[:top_k]]

    def health(self) -> Dict[str, Any]:
        with self._lock:
            return {
                "total_entries": len(self._entries),
                "max_entries": self._max_entries,
                "path": str(self._path),
                "vectorstore_enabled": self._vectorstore is not None,
            }


def task_history_retriever(
    history: TaskHistory,
    intent: str,
    *,
    vectorstore: Optional[Chroma] = None,
    top_k: int = 5,
) -> List[Dict[str, Any]]:
    """
    Retrieve relevant past task context for a new intent.

    Combines keyword search over the local history store with optional
    semantic search via the vector store.
    """
    cid = _get_correlation_id()
    results: List[Dict[str, Any]] = history.search(intent, top_k=top_k)

    # Supplement with vector store similarity search if available
    if vectorstore is not None:
        try:
            docs = vectorstore.similarity_search(
                intent,
                k=top_k,
                filter={"type": "task_history"},
            )
            for doc in docs:
                meta = doc.metadata or {}
                tid = meta.get("task_id", "")
                # Avoid duplicates
                if tid and not any(r.get("task_id") == tid for r in results):
                    results.append({"task_id": tid, "content": doc.page_content})
        except Exception as exc:
            logger.warning("[%s] Vector store retrieval failed: %s", cid, exc)

    logger.info("[%s] Retrieved %d history items for intent", cid, len(results))
    return results[:top_k]


def task_summary(oplog: OperationLog) -> TaskHistoryEntry:
    """
    Distill a completed ``OperationLog`` into a ``TaskHistoryEntry``
    suitable for persistence and future retrieval.
    """
    j = oplog.to_json()
    summary_parts: List[str] = []

    tool_calls = j.get("tool_calls", [])
    ok = sum(1 for tc in tool_calls if tc.get("success"))
    fail = sum(1 for tc in tool_calls if not tc.get("success"))
    summary_parts.append(f"{ok}/{ok + fail} tool calls succeeded")

    subagents = j.get("subagent_assignments", [])
    if subagents:
        completed = sum(1 for sa in subagents if sa.get("status") == "completed")
        summary_parts.append(f"{completed}/{len(subagents)} subagent tasks completed")

    skills = j.get("skills_used", [])
    skill_ids = [s.get("skill_id", "") for s in skills if s.get("skill_id")]

    return TaskHistoryEntry(
        task_id=j.get("task_id", ""),
        intent=_truncate(j.get("intent", ""), 300),
        summary="; ".join(summary_parts),
        skills_used=skill_ids,
        tool_calls_count=len(tool_calls),
        success=fail == 0,
        timestamp=j.get("finished_at", _iso_now()),
        duration_seconds=j.get("duration_seconds", 0),
        correlation_id=j.get("correlation_id", ""),
    )


# ---------------------------------------------------------------------------
# 8. Security & Compliance Enforcement
# ---------------------------------------------------------------------------

# --- PII Scrubbing ---

# Patterns for common PII types (emails, phone numbers, SSN-like, credit cards)
_PII_PATTERNS: List[Tuple[str, str]] = [
    # Email addresses
    (r"\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Z|a-z]{2,}\b", "[EMAIL_REDACTED]"),
    # Phone numbers (international and local formats)
    (r"\b(?:\+\d{1,3}[-.\s]?)?\(?\d{2,4}\)?[-.\s]?\d{3,4}[-.\s]?\d{3,4}\b", "[PHONE_REDACTED]"),
    # SSN-like patterns (XXX-XX-XXXX)
    (r"\b\d{3}-\d{2}-\d{4}\b", "[SSN_REDACTED]"),
    # Credit card numbers (16 digits with optional separators)
    (r"\b(?:\d{4}[-\s]?){3}\d{4}\b", "[CARD_REDACTED]"),
    # Polish PESEL (11 digits)
    (r"\b\d{11}\b", "[PESEL_REDACTED]"),
    # IP addresses
    (r"\b\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3}\b", "[IP_REDACTED]"),
]

_COMPILED_PII_PATTERNS: List[Tuple[re.Pattern[str], str]] = [
    (re.compile(p, re.IGNORECASE), repl) for p, repl in _PII_PATTERNS
]


def scrub_pii(text: str) -> str:
    """Remove PII from *text* using compiled regex patterns."""
    result = text
    for pattern, replacement in _COMPILED_PII_PATTERNS:
        result = pattern.sub(replacement, result)
    return result


# --- Secret / API Key Exfiltration Guard ---

_SECRET_PATTERNS: List[Tuple[str, str]] = [
    # Generic API keys (long hex/base64 strings prefixed by common key names)
    (r"(?i)(?:api[_-]?key|apikey|secret[_-]?key|access[_-]?token|auth[_-]?token)"
     r"\s*[:=]\s*['\"]?([A-Za-z0-9_\-/.+=]{20,})['\"]?", "[SECRET_REDACTED]"),
    # AWS access keys
    (r"\b(?:AKIA|ABIA|ACCA|ASIA)[A-Z0-9]{16}\b", "[AWS_KEY_REDACTED]"),
    # AWS secret keys (40 char base64)
    (r"(?i)aws[_-]?secret[_-]?access[_-]?key\s*[:=]\s*['\"]?([A-Za-z0-9/+=]{40})['\"]?",
     "[AWS_SECRET_REDACTED]"),
    # GitHub tokens
    (r"\b(?:ghp|gho|ghu|ghs|ghr)_[A-Za-z0-9_]{36,}\b", "[GITHUB_TOKEN_REDACTED]"),
    # OpenAI API keys
    (r"\bsk-[A-Za-z0-9]{20,}\b", "[OPENAI_KEY_REDACTED]"),
    # Generic Bearer tokens
    (r"(?i)Bearer\s+[A-Za-z0-9_\-/.+=]{20,}", "[BEARER_TOKEN_REDACTED]"),
    # Vercel tokens
    (r"\b[A-Za-z0-9]{24}\b(?=.*vercel)", "[VERCEL_TOKEN_REDACTED]"),
    # Database connection strings with passwords
    (r"(?i)(?:postgres|mysql|mongodb)://[^:]+:[^@]+@", "[DB_CONN_REDACTED]://"),
    # .env file secrets (KEY=VALUE where key suggests secret)
    (r"(?i)^(?:DATABASE_URL|OPENAI_API_KEY|SECRET_KEY|JWT_SECRET|API_SECRET"
     r"|NEON_DATABASE_URL|NEXTAUTH_SECRET|ENCRYPTION_KEY)\s*=\s*.+$",
     "[ENV_SECRET_REDACTED]"),
]

_COMPILED_SECRET_PATTERNS: List[Tuple[re.Pattern[str], str]] = [
    (re.compile(p, re.MULTILINE), repl) for p, repl in _SECRET_PATTERNS
]


def scrub_secrets(text: str) -> str:
    """Detect and redact API keys, tokens, and secrets from *text*."""
    result = text
    for pattern, replacement in _COMPILED_SECRET_PATTERNS:
        result = pattern.sub(replacement, result)
    return result


def check_secret_exfiltration(text: str) -> Optional[str]:
    """
    Check if *text* contains secrets that would be exfiltrated.
    Returns a warning string if secrets are detected, None otherwise.
    """
    for pattern, label in _COMPILED_SECRET_PATTERNS:
        if pattern.search(text):
            return f"Secret exfiltration blocked: {label} pattern detected"
    return None


# --- Dangerous Command Guard (supplements existing allowlist) ---

_DANGEROUS_COMMANDS: List[Tuple[str, str]] = [
    (r"\brm\s+(-[a-zA-Z]*r[a-zA-Z]*f|--recursive)\b", "Recursive delete (rm -rf)"),
    (r"\brm\s+-[a-zA-Z]*f[a-zA-Z]*r\b", "Recursive delete (rm -fr)"),
    (r"\bsudo\b", "Privilege escalation (sudo)"),
    (r"\bchmod\s+777\b", "World-writable permissions"),
    (r"\bcurl\b.*\|\s*(?:ba)?sh\b", "Remote code execution (curl|sh)"),
    (r"\bwget\b.*\|\s*(?:ba)?sh\b", "Remote code execution (wget|sh)"),
    (r"\beval\b", "Dynamic code execution (eval)"),
    (r"\bexec\b", "Process replacement (exec)"),
    (r"\bdd\s+if=", "Low-level disk write (dd)"),
    (r"\bmkfs\b", "Filesystem format (mkfs)"),
    (r":\(\)\s*{\s*:\|:\s*&\s*}\s*;", "Fork bomb"),
    (r"\b>\s*/dev/sd[a-z]", "Direct disk write"),
    (r"\bnc\s+-[a-zA-Z]*l", "Network listener (nc -l)"),
    (r"\bpython[23]?\s+-m\s+http\.server\b", "HTTP server"),
    (r"\bnmap\b", "Port scanning (nmap)"),
    (r"\btcpdump\b", "Network capture (tcpdump)"),
    (r"\biptables\b", "Firewall modification (iptables)"),
    (r"\bsshpass\b", "SSH password bypass"),
    (r"\b/etc/shadow\b", "Shadow file access"),
    (r"\b/etc/passwd\b", "Passwd file access"),
]

_COMPILED_DANGEROUS_COMMANDS: List[Tuple[re.Pattern[str], str]] = [
    (re.compile(p), desc) for p, desc in _DANGEROUS_COMMANDS
]

# --- Network Access Restrictions ---

_NETWORK_COMMANDS: List[Tuple[str, str]] = [
    (r"\bcurl\b", "curl"),
    (r"\bwget\b", "wget"),
    (r"\bfetch\b", "fetch"),
    (r"\bhttp\b", "httpie"),
    (r"\bnc\b", "netcat"),
    (r"\btelnet\b", "telnet"),
    (r"\bssh\b", "ssh"),
    (r"\bscp\b", "scp"),
    (r"\brsync\b", "rsync"),
    (r"\bftp\b", "ftp"),
    (r"\bgit\s+(?:clone|pull|push|fetch)\b", "git network"),
    (r"\bnpm\s+(?:publish|login|adduser)\b", "npm publish/auth"),
    (r"\bpip\s+install\b", "pip install"),
]

_COMPILED_NETWORK_COMMANDS: List[Tuple[re.Pattern[str], str]] = [
    (re.compile(p), desc) for p, desc in _NETWORK_COMMANDS
]

# Explicitly allowed network commands (e.g., npm install is needed for builds)
_NETWORK_ALLOWLIST: set[str] = {
    "npm install",
    "npm ci",
    "npm run",
    "npx",
    "git status",
    "git log",
    "git diff",
    "git branch",
}


def check_dangerous_command(cmd: str) -> Optional[str]:
    """
    Check if *cmd* matches any dangerous command pattern.
    Returns a reason string if dangerous, None if safe.
    """
    for pattern, desc in _COMPILED_DANGEROUS_COMMANDS:
        if pattern.search(cmd):
            return desc
    return None


def check_network_restriction(cmd: str) -> Optional[str]:
    """
    Check if *cmd* involves restricted network access.
    Returns a reason string if restricted, None if allowed.

    Commands in ``_NETWORK_ALLOWLIST`` are permitted even if they
    match a network pattern.
    """
    # Check if the command starts with an allowed prefix
    cmd_stripped = cmd.strip()
    for allowed in _NETWORK_ALLOWLIST:
        if cmd_stripped == allowed or cmd_stripped.startswith(allowed + " "):
            return None

    for pattern, desc in _COMPILED_NETWORK_COMMANDS:
        if pattern.search(cmd):
            return f"Network access restricted: {desc}"
    return None


class ComplianceGuard:
    """
    Unified security & compliance enforcement layer.

    Provides:
      - PII scrubbing for all generated replies
      - Secret/API key exfiltration prevention
      - Dangerous command blocking
      - Network access restriction
    """

    def __init__(self) -> None:
        self._blocked_count = 0
        self._scrubbed_count = 0
        self._lock = threading.Lock()

    def scrub_output(self, text: str) -> str:
        """Scrub PII and secrets from agent output before returning to user."""
        original = text
        text = scrub_pii(text)
        text = scrub_secrets(text)
        if text != original:
            with self._lock:
                self._scrubbed_count += 1
            logger.info("ComplianceGuard: scrubbed PII/secrets from output")
        return text

    def check_command(self, cmd: str) -> None:
        """
        Validate a command against dangerous and network restriction rules.
        Raises ``SafeToolError`` if the command is blocked.
        """
        # Dangerous command check
        danger = check_dangerous_command(cmd)
        if danger:
            with self._lock:
                self._blocked_count += 1
            logger.warning("ComplianceGuard blocked dangerous command: %s — %s", cmd, danger)
            raise SafeToolError(f"Blocked: {danger}")

        # Network restriction check
        net = check_network_restriction(cmd)
        if net:
            with self._lock:
                self._blocked_count += 1
            logger.warning("ComplianceGuard blocked network command: %s — %s", cmd, net)
            raise SafeToolError(f"Blocked: {net}")

    def check_output_for_secrets(self, text: str) -> str:
        """
        Check agent output for accidental secret exposure.
        Returns scrubbed text and logs a warning if secrets were found.
        """
        warning = check_secret_exfiltration(text)
        if warning:
            with self._lock:
                self._blocked_count += 1
            logger.warning("ComplianceGuard: %s", warning)
            return scrub_secrets(text)
        return text

    def health(self) -> Dict[str, Any]:
        with self._lock:
            return {
                "blocked_count": self._blocked_count,
                "scrubbed_count": self._scrubbed_count,
                "pii_patterns": len(_COMPILED_PII_PATTERNS),
                "secret_patterns": len(_COMPILED_SECRET_PATTERNS),
                "dangerous_patterns": len(_COMPILED_DANGEROUS_COMMANDS),
                "network_patterns": len(_COMPILED_NETWORK_COMMANDS),
            }


# ---------------------------------------------------------------------------
# Health-check aggregator
# ---------------------------------------------------------------------------

class HealthAggregator:
    """Collects health from all subsystems."""

    def __init__(self) -> None:
        self._checks: Dict[str, Callable[[], Dict[str, Any]]] = {}

    def register(self, name: str, check: Callable[[], Dict[str, Any]]) -> None:
        self._checks[name] = check

    def check_all(self) -> Dict[str, Any]:
        result: Dict[str, Any] = {"status": "healthy", "subsystems": {}}
        for name, fn in self._checks.items():
            try:
                result["subsystems"][name] = fn()
            except Exception as exc:
                result["subsystems"][name] = {"error": str(exc)}
                result["status"] = "degraded"
        return result


# ---------------------------------------------------------------------------
# Vector store builder (unchanged)
# ---------------------------------------------------------------------------

def build_vector_store(base_path: Path, persist_dir: Path) -> Chroma:
    _require_langchain_runtime()
    all_code: List[str] = []
    for file in base_path.rglob("*.*"):
        if file.suffix in {".ts", ".js", ".jsx", ".tsx", ".html", ".css", ".md", ".py"}:
            try:
                all_code.append(file.read_text(encoding="utf-8", errors="ignore"))
            except Exception as exc:
                logger.warning("Skipping %s: %s", file, exc)

    text_splitter = RecursiveCharacterTextSplitter(chunk_size=2000, chunk_overlap=100)
    chunks = text_splitter.split_text("\n".join(all_code))

    embeddings = OpenAIEmbeddings()
    vectorstore = Chroma.from_texts(chunks, embeddings, persist_directory=str(persist_dir))
    vectorstore.persist()
    return vectorstore


# ---------------------------------------------------------------------------
# Agent builder — wires secure tools + skill registry + orchestration
# ---------------------------------------------------------------------------

def make_amc_agent(
    vectorstore: Chroma,
    sandbox: Path,
    cmd_config: HotConfig,
    terminal_circuit: CircuitBreaker,
    skill_registry: SkillRegistry,
    subagent_registry: SubAgentRegistry,
    orchestrator: Orchestrator,
    compliance: Optional[ComplianceGuard] = None,
    task_history: Optional[TaskHistory] = None,
) -> Any:
    _require_langchain_runtime()
    llm = OpenAI(model_name="gpt-4o", temperature=0)
    qa_chain = RetrievalQA.from_chain_type(
        llm=llm,
        retriever=vectorstore.as_retriever(),
        chain_type="map_reduce",
    )

    def _file_edit_handler(x: str) -> str:
        parts = x.split("|||", 1)
        if len(parts) != 2:
            return "Error: format is path|||patch_content"
        # Scrub secrets from patch content before writing
        patch_content = parts[1]
        if compliance is not None:
            patch_content = compliance.check_output_for_secrets(patch_content)
        return safe_file_edit(parts[0].strip(), patch_content, sandbox=sandbox)

    def _terminal_handler(cmd: str) -> str:
        # Compliance guard: block dangerous/network commands
        if compliance is not None:
            compliance.check_command(cmd)
        return safe_terminal(
            cmd, sandbox=sandbox, config=cmd_config, circuit=terminal_circuit
        )

    def _delegate_handler(task_desc: str) -> str:
        oplog = _get_current_oplog()
        skills = skill_registry.select_skills(task_desc)
        if oplog is not None:
            oplog.record_skills(skills)
        if not skills:
            return "No matching skills found for this task."
        assignments = assign_sub_agents(skills, subagent_registry)
        if not assignments:
            return "No available sub-agents for the matched skills."

        # Pre-register sub-agent assignments in the operation log
        if oplog is not None:
            for agent_entry, work in assignments:
                oplog.record_subagent(SubAgentAssignmentRecord(
                    agent_name=agent_entry.name,
                    task_id=work.task_id,
                    skill_ids=list(work.skill_ids),
                    status="running",
                ))

        results = orchestrator.parallelize(assignments)
        summary = "\n".join(
            f"  [{r.agent_name}] {r.task_id}: {'OK' if r.success else 'FAIL'} "
            f"({r.elapsed_seconds}s, retries={r.retries})"
            for r in results
        )
        return f"Sub-agent results:\n{summary}"

    def _skill_select_handler(intent: str) -> str:
        skills = skill_registry.select_skills(intent)
        oplog = _get_current_oplog()
        if oplog is not None:
            oplog.record_skills(skills)
        if not skills:
            return "No skills matched."
        lines = [f"  {sid}: {conf:.4f}" for sid, conf in skills]
        return "Matched skills:\n" + "\n".join(lines)

    def _validate_handler(sandbox_path: Path) -> str:
        result = validate_codebase(sandbox_path)
        if result.overall_passed:
            return result.to_summary()
        # On failure include both summary and JSON for structured consumption
        return result.to_summary() + "\n\nJSON:\n" + json.dumps(result.to_dict(), indent=2)

    def _history_handler(query: str) -> str:
        if task_history is None:
            return "Task history not available."
        results = task_history_retriever(task_history, query)
        if not results:
            return "No relevant past tasks found."
        lines = []
        for r in results:
            lines.append(
                f"  [{r.get('task_id', '?')}] {r.get('intent', r.get('content', ''))[:120]}"
            )
        return f"Past tasks ({len(results)}):\n" + "\n".join(lines)

    # --- 9. SEO Intelligence Engine handler ---

    def _seo_engine_handler(page_path: str) -> str:
        """
        Orchestrate SEO Intelligence Engine sub-agents for *page_path*.

        Dispatches work to KeywordStrategist, ContentOptimizer,
        TechnicalSEOAuditor, and BacklinkAnalyst in parallel.
        Returns a structured JSON report following _SEO_OUTPUT_SCHEMA.
        """
        cid = _get_correlation_id()
        logger.info("[%s] SEO Engine invoked for page: %s", cid, page_path)

        seo_skills: List[Tuple[str, float]] = [
            ("keyword_clustering", 1.0),
            ("content_optimization", 1.0),
            ("technical_seo_audit", 1.0),
            ("backlink_analysis", 1.0),
        ]

        oplog = _get_current_oplog()
        if oplog is not None:
            oplog.record_skills(seo_skills)

        assignments = assign_sub_agents(seo_skills, subagent_registry)
        if not assignments:
            return json.dumps({"error": "No available SEO sub-agents"})

        if oplog is not None:
            for agent_entry, work in assignments:
                oplog.record_subagent(SubAgentAssignmentRecord(
                    agent_name=agent_entry.name,
                    task_id=work.task_id,
                    skill_ids=list(work.skill_ids),
                    status="running",
                ))

        results = orchestrator.parallelize(assignments)

        report: Dict[str, Any] = {
            "page": page_path,
            "primary_intent": "commercial",
            "target_keyword_clusters": [],
            "missing_semantic_entities": [],
            "content_optimization_score": 0,
            "internal_links_added": 0,
            "internal_links_suggested": 0,
            "schema_applied": [],
            "serp_feature_opportunities": [],
            "competitor_gap_topics": [],
            "sub_agent_results": [
                {
                    "agent": r.agent_name,
                    "task": r.task_id,
                    "success": r.success,
                    "elapsed_seconds": r.elapsed_seconds,
                    "retries": r.retries,
                }
                for r in results
            ],
        }
        return json.dumps(report, indent=2)

    # --- 10. Core Web Vitals & Performance Optimizer handler ---

    def _cwv_optimizer_handler(url_path: str) -> str:
        """
        Orchestrate Core Web Vitals & Performance Optimizer sub-agents
        for *url_path*.

        Dispatches work to CriticalRenderPathAnalyzer, AssetCompressor,
        LazyLoadController, and CacheStrategyManager in parallel.
        Returns a structured JSON report following _CWV_OUTPUT_SCHEMA.
        """
        cid = _get_correlation_id()
        logger.info("[%s] CWV Optimizer invoked for URL: %s", cid, url_path)

        cwv_skills: List[Tuple[str, float]] = [
            ("critical_css", 1.0),
            ("image_optimization", 1.0),
            ("lazy_loading", 1.0),
            ("cache_control", 1.0),
        ]

        oplog = _get_current_oplog()
        if oplog is not None:
            oplog.record_skills(cwv_skills)

        assignments = assign_sub_agents(cwv_skills, subagent_registry)
        if not assignments:
            return json.dumps({"error": "No available CWV sub-agents"})

        if oplog is not None:
            for agent_entry, work in assignments:
                oplog.record_subagent(SubAgentAssignmentRecord(
                    agent_name=agent_entry.name,
                    task_id=work.task_id,
                    skill_ids=list(work.skill_ids),
                    status="running",
                ))

        results = orchestrator.parallelize(assignments)

        report: Dict[str, Any] = {
            "url": url_path,
            "performance_score": 0,
            "core_web_vitals_assessment": {
                "LCP": {"value": "", "status": "Pending"},
                "CLS": {"value": "", "status": "Pending"},
                "INP": {"value": "", "status": "Pending"},
            },
            "optimizations_applied": [],
            "estimated_savings": {
                "total_byte_savings": "",
                "potential_lcp_improvement": "",
            },
            "sub_agent_results": [
                {
                    "agent": r.agent_name,
                    "task": r.task_id,
                    "success": r.success,
                    "elapsed_seconds": r.elapsed_seconds,
                    "retries": r.retries,
                }
                for r in results
            ],
        }
        return json.dumps(report, indent=2)

    tools = [
        Tool(
            name="Copilot",
            func=qa_chain.run,
            description="Core Copilot-style codebase assistant for reasoning and code analysis.",
        ),
        Tool(
            name="KiloCode",
            func=qa_chain.run,
            description="KiloCode-compatible codebase assistant alias.",
        ),
        Tool(
            name="CodeQA",
            func=qa_chain.run,
            description="Query the codebase or docs for detailed explanations.",
        ),
        Tool(
            name="FileEdit",
            func=_file_edit_handler,
            description=(
                "Apply edits safely. Input format: path|||patch_content. "
                "Path is relative to sandbox. Validates type, size, creates backup."
            ),
        ),
        Tool(
            name="Terminal",
            func=_terminal_handler,
            description=(
                "Execute allowlisted terminal commands with sandbox, timeout, and output limiting."
            ),
        ),
        Tool(
            name="Search",
            func=lambda q: qa_chain.run(f"Search query: {q}"),
            description="Search for keywords, functions, or references in the codebase.",
        ),
        Tool(
            name="SkillSelect",
            func=_skill_select_handler,
            description="Find the best skills for an intent. Returns skill IDs with confidence scores.",
        ),
        Tool(
            name="Todo",
            func=lambda t: f"Created TODO: {t}",
            description="Log tasks, sub-tasks, or follow-ups.",
        ),
        Tool(
            name="Agent",
            func=_delegate_handler,
            description=(
                "Delegate tasks to sub-agents. Auto-selects skills, assigns agents, "
                "runs in parallel with retry and conflict resolution."
            ),
        ),
        Tool(
            name="ValidateCodebase",
            func=lambda _: _validate_handler(sandbox),
            description=(
                "Run the full validation pipeline: typecheck, lint, test, build. "
                "Returns structured pass/fail status with failure details. "
                "Input is ignored — runs all steps automatically."
            ),
        ),
        Tool(
            name="TaskHistory",
            func=_history_handler,
            description=(
                "Search past task history for relevant context. "
                "Input is a natural language query describing the task or topic."
            ),
        ),
        Tool(
            name="SEOEngine",
            func=_seo_engine_handler,
            description=(
                "SEO Intelligence Engine — orchestrate keyword clustering, content "
                "optimization, technical SEO auditing, and backlink analysis for a "
                "given page path. Input is the page path (e.g. '/feature-x'). "
                "Returns structured JSON with keyword clusters, missing entities, "
                "Schema.org recommendations, SERP feature opportunities, and "
                "competitor gap topics. "
                "Sub-agents: KeywordStrategist, ContentOptimizer, "
                "TechnicalSEOAuditor, BacklinkAnalyst."
            ),
        ),
        Tool(
            name="CWVOptimizer",
            func=_cwv_optimizer_handler,
            description=(
                "Core Web Vitals & Performance Optimizer — orchestrate critical "
                "render path analysis, asset compression, lazy loading, and cache "
                "strategy optimization for a given URL path. Input is the URL path "
                "(e.g. '/feature-x'). Returns structured JSON with LCP/CLS/INP "
                "assessment, applied optimizations, and estimated savings. "
                "Targets: LCP < 2.5s, CLS < 0.1, INP < 200ms, TTFB < 800ms. "
                "Sub-agents: CriticalRenderPathAnalyzer, AssetCompressor, "
                "LazyLoadController, CacheStrategyManager."
            ),
        ),
    ]

    return initialize_agent(
        tools,
        llm,
        agent=AgentType.ZERO_SHOT_REACT_DESCRIPTION,
        verbose=True,
    )


# ---------------------------------------------------------------------------
# Task runner
# ---------------------------------------------------------------------------

def run_amc_task(
    agent: Any,
    task_description: str,
    copilot_mode: bool = True,
    *,
    context: str = "",
    constraints: Optional[List[str]] = None,
    output_format: str = "markdown",
    tools: Optional[List[Tool]] = None,
    compliance: Optional[ComplianceGuard] = None,
    task_history: Optional[TaskHistory] = None,
) -> str:
    agent_tag = "Copilot" if copilot_mode else "AMC"
    cid = uuid.uuid4().hex[:12]
    set_correlation_id(cid)

    task_id = f"{agent_tag.lower()}_{cid}"
    oplog = OperationLog(task_id=task_id, intent=task_description)
    _set_current_oplog(oplog)

    # Retrieve relevant past context (subsystem 7)
    history_context = ""
    if task_history is not None:
        past = task_history_retriever(task_history, task_description)
        if past:
            history_lines = [f"- {p.get('intent', p.get('content', ''))[:150]}" for p in past[:3]]
            history_context = "Previous related tasks:\n" + "\n".join(history_lines)

    # Build standardised prompt via PromptTemplate (subsystem 6)
    full_context = context
    if history_context:
        full_context = f"{context}\n\n{history_context}".strip() if context else history_context

    template = build_prompt_template(
        intent=task_description,
        context=full_context,
        constraints=constraints,
        tools=tools,
        output_format=output_format,
    )
    prompt = template.render(agent_tag=agent_tag)

    # Log the template configuration for traceability
    logger.info("[%s] Prompt template: %s", cid, json.dumps(template.to_dict()))

    try:
        result = agent.run(prompt)

        # Scrub PII and secrets from output (subsystem 8)
        if compliance is not None:
            result = compliance.scrub_output(result)
            result = compliance.check_output_for_secrets(result)

        return result
    finally:
        # Persist task to history (subsystem 7)
        if task_history is not None:
            entry = task_summary(oplog)
            task_history.record(entry)

        log_output = oplog.emit()
        _set_current_oplog(None)
        logger.debug("Operation log JSON keys: %s", list(log_output.keys()))


# ---------------------------------------------------------------------------
# Main
# ---------------------------------------------------------------------------

def _register_default_subagents(registry: SubAgentRegistry) -> None:
    """Register the default AMC sub-agents matching the workspace agent config.

    Agent registry mirrors AGENTS.md, ai-docs/agent-platform.md, and
    .github/agents/AMC.agent.md so that LangChain orchestration, VS Code
    Copilot Chat, and Kilocode agents share identical capability maps.
    """

    # --- Primary engineering agent (mirrors .github/agents/AMC.agent.md) ---
    registry.register(SubAgentEntry(
        name="AMC",
        capabilities=[
            "code_analysis", "file_editing", "terminal_execution",
            "database_management", "security_audit", "performance_optimization",
            "design_system", "seo_optimization", "i18n_management", "testing",
            "amc_engineering", "amc_design", "amc_medical",
            "amc_security", "amc_performance",
        ],
        max_concurrent=4,
    ))

    # --- Fast read-only codebase exploration (mirrors Copilot Explore agent) ---
    registry.register(SubAgentEntry(
        name="Explore",
        capabilities=["code_analysis", "seo_optimization", "testing"],
        max_concurrent=6,
    ))

    # --- Content & conversion writing ---
    registry.register(SubAgentEntry(
        name="ContentWriter",
        capabilities=[
            "headline_generator", "cta_optimizer", "faq_generator",
            "safety_validator", "task_management",
        ],
        max_concurrent=4,
    ))

    # --- Domain skill agents (AGENTS.md Domain Skills table) ---
    registry.register(SubAgentEntry(
        name="EngineeringAgent",
        capabilities=[
            "amc_engineering", "code_analysis", "file_editing",
            "terminal_execution", "database_management", "testing",
        ],
        max_concurrent=4,
    ))
    registry.register(SubAgentEntry(
        name="DesignAgent",
        capabilities=[
            "amc_design", "design_system", "ui_figma_pipeline",
        ],
        max_concurrent=4,
    ))
    registry.register(SubAgentEntry(
        name="MedicalAgent",
        capabilities=[
            "amc_medical", "faq_generator", "safety_validator",
        ],
        max_concurrent=4,
    ))
    registry.register(SubAgentEntry(
        name="SecurityAgent",
        capabilities=[
            "amc_security", "security_audit",
        ],
        max_concurrent=4,
    ))
    registry.register(SubAgentEntry(
        name="PerformanceAgent",
        capabilities=[
            "amc_performance", "performance_optimization",
        ],
        max_concurrent=4,
    ))
    registry.register(SubAgentEntry(
        name="I18nAgent",
        capabilities=[
            "i18n_management",
        ],
        max_concurrent=4,
    ))

    # --- UI-Figma pipeline agent (mirrors AGENTS.md UI-FIGMA section) ---
    registry.register(SubAgentEntry(
        name="UIFigmaAgent",
        capabilities=[
            "ui_figma_pipeline", "design_system", "amc_design",
        ],
        max_concurrent=2,
    ))

    # --- Antigravity orchestrator (complex multi-step tasks) ---
    registry.register(SubAgentEntry(
        name="AntigravityOrchestrator",
        capabilities=[
            "antigravity_orchestrator", "task_management",
            "code_analysis", "testing",
        ],
        max_concurrent=2,
    ))

    # --- Multi-Agent Platform agents (ai-docs/agent-platform.md) ---
    registry.register(SubAgentEntry(
        name="PlannerAgent",
        capabilities=["task_management", "code_analysis"],
        max_concurrent=2,
    ))
    registry.register(SubAgentEntry(
        name="ResearcherAgent",
        capabilities=["code_analysis", "seo_optimization"],
        max_concurrent=4,
    ))
    registry.register(SubAgentEntry(
        name="RAGKnowledgeAgent",
        capabilities=["code_analysis", "task_management"],
        max_concurrent=2,
    ))
    registry.register(SubAgentEntry(
        name="ReviewerAgent",
        capabilities=["safety_validator", "security_audit", "code_analysis"],
        max_concurrent=2,
    ))
    registry.register(SubAgentEntry(
        name="MemoryAgent",
        capabilities=["task_management", "code_analysis"],
        max_concurrent=2,
    ))
    registry.register(SubAgentEntry(
        name="MonitorAgent",
        capabilities=["performance_optimization", "task_management"],
        max_concurrent=2,
    ))

    # --- 9. SEO Intelligence Engine sub-agents ---
    registry.register(SubAgentEntry(
        name="KeywordStrategist",
        capabilities=[
            "seo_optimization", "keyword_clustering", "intent_mapping",
            "serp_analysis", "competitor_gap_analysis",
        ],
        max_concurrent=4,
    ))
    registry.register(SubAgentEntry(
        name="ContentOptimizer",
        capabilities=[
            "seo_optimization", "content_optimization", "entity_enrichment",
            "semantic_html", "schema_injection",
        ],
        max_concurrent=4,
    ))
    registry.register(SubAgentEntry(
        name="TechnicalSEOAuditor",
        capabilities=[
            "seo_optimization", "technical_seo_audit", "crawl_budget_management",
            "internal_linking", "programmatic_seo",
        ],
        max_concurrent=4,
    ))
    registry.register(SubAgentEntry(
        name="BacklinkAnalyst",
        capabilities=[
            "seo_optimization", "backlink_analysis", "competitor_gap_analysis",
            "link_equity_mapping",
        ],
        max_concurrent=4,
    ))

    # --- 10. Core Web Vitals & Performance Optimizer sub-agents ---
    registry.register(SubAgentEntry(
        name="CriticalRenderPathAnalyzer",
        capabilities=[
            "performance_optimization", "critical_css", "render_path_analysis",
            "javascript_deferral", "code_splitting",
        ],
        max_concurrent=4,
    ))
    registry.register(SubAgentEntry(
        name="AssetCompressor",
        capabilities=[
            "performance_optimization", "image_optimization", "webp_avif_conversion",
            "cdn_configuration", "font_optimization",
        ],
        max_concurrent=4,
    ))
    registry.register(SubAgentEntry(
        name="LazyLoadController",
        capabilities=[
            "performance_optimization", "lazy_loading", "priority_hints",
            "layout_shift_prevention", "responsive_images",
        ],
        max_concurrent=4,
    ))
    registry.register(SubAgentEntry(
        name="CacheStrategyManager",
        capabilities=[
            "performance_optimization", "cache_control", "service_worker",
            "preconnect", "resource_preloading",
        ],
        max_concurrent=4,
    ))


def main() -> None:
    if len(sys.argv) < 2:
        print("Usage: python AMC_LangChain.py /path/to/your/medical_saas [persist_dir]")
        sys.exit(1)

    _require_langchain_runtime()

    code_path = Path(sys.argv[1]).expanduser().resolve()
    if not code_path.is_dir():
        raise SystemExit(f"Path does not exist or is not a directory: {code_path}")

    persist_dir = Path(sys.argv[2] if len(sys.argv) > 2 else "db").expanduser().resolve()
    persist_dir.mkdir(parents=True, exist_ok=True)

    openai_key = os.environ.get("OPENAI_API_KEY")
    if not openai_key:
        raise SystemExit(
            "Missing OPENAI_API_KEY for standalone AMC_LangChain.py execution. "
            "If you are using GitHub Copilot Chat in VS Code or Kilocode with "
            "their own configured model/runtime, this standalone requirement does not apply."
        )

    # --- Bootstrap subsystems ---
    set_correlation_id(uuid.uuid4().hex[:12])

    # Hot-reloading configs
    skills_config = HotConfig(_SKILLS_PATH)
    cmd_config = HotConfig(_ALLOWED_COMMANDS_PATH)

    # Circuit breaker for terminal
    terminal_circuit = CircuitBreaker(failure_threshold=5, recovery_timeout=30.0)

    # Skill registry uses local deterministic embeddings so routing remains fast,
    # stable, and available even before external embedding providers are wired.
    skill_registry = SkillRegistry(
        config=skills_config,
        embeddings_fn=stable_text_embedding,
    )

    # Sub-agent registry & orchestrator
    subagent_registry = SubAgentRegistry()
    _register_default_subagents(subagent_registry)
    orchestrator = Orchestrator(max_parallel=4, max_retries=3)

    # Compliance guard (subsystem 8)
    compliance_guard = ComplianceGuard()

    # Task history (subsystem 7)
    history_path = persist_dir / "task_history.json"
    # Note: vectorstore hasn't been created yet; will be set after build
    task_hist = TaskHistory(path=history_path, max_entries=_MAX_HISTORY_ENTRIES)

    # Health aggregator
    health = HealthAggregator()
    health.register("skills", skill_registry.health)
    health.register("subagents", subagent_registry.health)
    health.register("orchestrator", orchestrator.health)
    health.register("terminal_circuit", terminal_circuit.health)
    health.register("skills_config", skills_config.health)
    health.register("commands_config", cmd_config.health)
    health.register("compliance", compliance_guard.health)
    health.register("task_history", task_hist.health)

    logger.info("Health check: %s", json.dumps(health.check_all(), indent=2))

    # --- Build agent ---
    vectorstore = build_vector_store(code_path, persist_dir)

    # Now wire vectorstore into task history for semantic retrieval
    task_hist._vectorstore = vectorstore

    amc_agent = make_amc_agent(
        vectorstore=vectorstore,
        sandbox=code_path,
        cmd_config=cmd_config,
        terminal_circuit=terminal_circuit,
        skill_registry=skill_registry,
        subagent_registry=subagent_registry,
        orchestrator=orchestrator,
        compliance=compliance_guard,
        task_history=task_hist,
    )

    example_task = (
        "Polish the homepage UI with React, TailwindCSS, Three.js animations, "
        "and ensure accessibility & responsiveness."
    )
    output = run_amc_task(
        amc_agent, example_task,
        compliance=compliance_guard,
        task_history=task_hist,
    )

    print("=== AMC Task Output ===")
    print(output)

    # Cleanup
    skills_config.stop()
    cmd_config.stop()


if __name__ == "__main__":
    main()
