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
  11. UX Polish & Microinteraction Engine — premium interaction polish, CTA rhythm, WCAG AAA refinement
    12. Conversion Rate Optimization System — private-consultation funnels, concierge CTAs, trust-led experiments
    13. Content Quality & E-E-A-T Engine — surgeon authority, recovery depth, trust continuity, medical credibility
    14. Structured Data & Rich Snippet Engine — medical JSON-LD, Schema.org, OpenGraph, Twitter Cards, speakable markup
    15. Internal Linking Graph Optimizer — procedure/physician/location clusters, PageRank equity, orphan detection
    16. Visual & Brand Consistency Engine — DESIGN.md token audit, gradients, motion, typography, WCAG AAA contrast
    17. Accessibility Enforcement Engine — strict WCAG AAA validation for contrast, keyboard, semantics, ARIA
    18. Analytics & Feedback Intelligence Layer — heatmaps, scroll depth, session replay, drop-off intelligence
    19. Deployment & Release Intelligence System — canary rollout, rollback, feature flags, regression alerts
    20. Reputation & Trust Signal Engine — testimonials, trust badges, social proof, review schema
    21. Final Polish Orchestrator — post-validation premium finish coordinating UX, SEO, CRO, and brand

Pipeline:
    Analyze -> Prune -> Upgrade -> Optimize -> Validate -> Polish -> Growth

Usage:
    python AMC_LangChain.py /path/to/your/medical_saas --task "Describe the task"
    python AMC_LangChain.py /path/to/your/medical_saas --task-file /path/to/task.txt
    cat task.txt | python AMC_LangChain.py /path/to/your/medical_saas --stdin

Notes:
    - This standalone Python launcher requires the LangChain-compatible runtime
        configured in this file.
    - The default standalone provider is local and deterministic. It does not
        call OpenAI unless AMC_STANDALONE_LLM_PROVIDER=openai is set.
    - GitHub Copilot Chat in VS Code and Kilocode do not use this standalone
        launcher path, and this Python runtime does not directly reuse their
        extension-managed model sessions.
    - Set AMC_QUIET_MODE=1 to reduce routine standalone runtime logging.
"""

# pyright: reportMissingImports=false

from __future__ import annotations

import hashlib
import json
import logging
import math
import os
import fnmatch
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

from cli.standalone import build_parser, resolve_task_text
from core.design_token_registry import load_design_token_registry
from core.engine_outputs import clone_schema, validate_engine_output
from infrastructure.compliance import ComplianceGuard as TieredComplianceGuard, allows_vectorstore_indexing
from infrastructure.safe_tools import SafeToolError as ExtractedSafeToolError, safe_file_edit as extracted_safe_file_edit
from infrastructure.vector_index import (
    build_vector_store as incremental_build_vector_store,
    query_vector_store as incremental_query_vector_store,
)

try:
    from langchain_core.tools import Tool
except Exception:  # pragma: no cover - environment compatibility guard
    Tool = Any  # type: ignore[assignment]

_LANGCHAIN_RUNTIME_PROFILE = "missing"
_LANGCHAIN_IMPORT_ERROR: Optional[Exception] = None

try:
    from langchain.agents import AgentType, initialize_agent
    from langchain.chat_models import ChatOpenAI as LegacyChatOpenAI
    from langchain.embeddings.openai import OpenAIEmbeddings
    from langchain.text_splitter import RecursiveCharacterTextSplitter
    from langchain.vectorstores import Chroma
    create_agent = None  # type: ignore[assignment]
    _LANGCHAIN_RUNTIME_PROFILE = "legacy"
except Exception as legacy_exc:  # pragma: no cover - environment compatibility guard
    AgentType = Any  # type: ignore[assignment]
    initialize_agent = None  # type: ignore[assignment]
    LegacyChatOpenAI = None  # type: ignore[assignment]
    OpenAIEmbeddings = None  # type: ignore[assignment]
    RecursiveCharacterTextSplitter = None  # type: ignore[assignment]
    Chroma = Any  # type: ignore[assignment]
    try:
        from langchain.agents import create_agent
        from langchain_chroma import Chroma
        from langchain_openai import OpenAIEmbeddings
        from langchain_text_splitters import RecursiveCharacterTextSplitter
        _LANGCHAIN_RUNTIME_PROFILE = "modern"
    except Exception as modern_exc:
        create_agent = None  # type: ignore[assignment]
        OpenAIEmbeddings = None  # type: ignore[assignment]
        RecursiveCharacterTextSplitter = None  # type: ignore[assignment]
        Chroma = Any  # type: ignore[assignment]
        _LANGCHAIN_IMPORT_ERROR = modern_exc
    else:
        _LANGCHAIN_IMPORT_ERROR = None
else:
    _LANGCHAIN_IMPORT_ERROR = None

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


def _is_quiet_mode() -> bool:
    value = os.environ.get("AMC_QUIET_MODE", "").strip().lower()
    return value in {"1", "true", "yes", "on"}


_handler = logging.StreamHandler()
_handler.setFormatter(
    logging.Formatter("[%(asctime)s %(levelname)s %(correlation_id)s] %(name)s: %(message)s")
)
_handler.addFilter(_CorrelationFilter())

logger = logging.getLogger("amc")
logger.setLevel(logging.WARNING if _is_quiet_mode() else logging.INFO)
logger.addHandler(_handler)

# ---------------------------------------------------------------------------
# Constants
# ---------------------------------------------------------------------------

_SKILLS_PATH = Path(__file__).parent / "skills" / "skills.json"
_ALLOWED_COMMANDS_PATH = Path(__file__).parent / "skills" / "allowed_commands.json"
_CLAUDE_SETTINGS_PATH = Path(__file__).parent / ".claude" / "settings.json"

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
_VECTORSTORE_EMBEDDING_DIMENSIONS = 256
_VECTORSTORE_COLLECTION_NAME = "amc-codebase-local"
_VECTORSTORE_PERSIST_SUBDIR = "vectorstore-local"
_VECTORSTORE_EXCLUDED_DIR_NAMES = {
    ".amc_backups",
    ".cache",
    ".git",
    ".hf-cli-venv",
    ".hg",
    ".idea",
    ".kilocode",
    ".next",
    ".pnpm-store",
    ".pytest_cache",
    ".ruff_cache",
    ".turbo",
    ".venv",
    ".venv-standalone-legacy",
    ".venv-standalone-modern",
    ".vercel",
    ".yarn",
    "__pycache__",
    "build",
    "coverage",
    "dist",
    "node_modules",
    "out",
    "tmp",
    "tmp_cache",
    "vendor",
    "vectorstore-local",
    "playwright-report",
    "test-results",
    "venv",
}
_VECTORSTORE_EXCLUDED_FILE_NAMES = {
    "task_history.json",
    "chroma.sqlite3",
}
_VECTORSTORE_INDEXABLE_SUFFIXES = {
    ".css",
    ".html",
    ".js",
    ".json",
    ".jsx",
    ".md",
    ".py",
    ".sql",
    ".toml",
    ".ts",
    ".tsx",
    ".yaml",
    ".yml",
}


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


def build_skill_inventory(
    raw_skills: Optional[Dict[str, Any]] = None,
    *,
    skills_path: Path = _SKILLS_PATH,
) -> Dict[str, Any]:
    """Return a lightweight inventory snapshot for the active skill registry."""
    raw = raw_skills
    if raw is None:
        raw = json.loads(skills_path.read_text(encoding="utf-8"))

    entries = {
        skill_id: blob
        for skill_id, blob in raw.items()
        if not skill_id.startswith("_") and isinstance(blob, dict)
    }
    return {
        "path": str(skills_path),
        "total_skills": len(entries),
        "skill_ids": sorted(entries.keys()),
        "embeddings_populated": sum(
            1 for blob in entries.values() if blob.get("embedding_vector")
        ),
    }


def inspect_eec_hook(
    settings_path: Path = _CLAUDE_SETTINGS_PATH,
) -> Dict[str, Any]:
    """Inspect the local Claude settings file for the deprecated EEC hook wiring."""
    if not settings_path.exists():
        return {
            "settings_path": str(settings_path),
            "settings_exists": False,
            "plugin_root": None,
            "hook_commands": [],
            "hook_count": 0,
            "eec_hook_removed": True,
        }

    raw = json.loads(settings_path.read_text(encoding="utf-8"))
    env = raw.get("env", {}) if isinstance(raw, dict) else {}
    hooks_root = raw.get("hooks", {}) if isinstance(raw, dict) else {}
    plugin_root = env.get("CLAUDE_PLUGIN_ROOT") if isinstance(env, dict) else None

    hook_commands: List[str] = []
    if isinstance(hooks_root, dict):
        for event_hooks in hooks_root.values():
            if not isinstance(event_hooks, list):
                continue
            for event_hook in event_hooks:
                if not isinstance(event_hook, dict):
                    continue
                for hook in event_hook.get("hooks", []):
                    if isinstance(hook, dict) and isinstance(hook.get("command"), str):
                        command = hook["command"]
                        if (
                            "${CLAUDE_PLUGIN_ROOT}" in command
                            or "everything-claude-code" in command
                            or "run-with-flags.js" in command
                        ):
                            hook_commands.append(command)

    return {
        "settings_path": str(settings_path),
        "settings_exists": True,
        "plugin_root": plugin_root,
        "hook_commands": hook_commands,
        "hook_count": len(hook_commands),
        "eec_hook_removed": plugin_root is None and not hook_commands,
    }


def discover_python_orchestrators(workspace_root: Path) -> Dict[str, Any]:
    """Classify Python orchestrator files so drift can be detected explicitly."""
    root = workspace_root.resolve()
    authoritative = [
        root / "main.py",
        root / "AMC_LangChain.py",
    ]
    supporting = [
        root / "scripts" / "orchestrator-smoke-test.py",
    ]
    subsystem_modules = [
        root / "core" / "tool_orchestrator.py",
    ]

    discovered = set(authoritative + supporting + subsystem_modules)
    discovered.update(root.rglob("*orchestrator*.py"))

    def _relative(paths: List[Path]) -> List[str]:
        return sorted(str(path.resolve().relative_to(root)) for path in paths if path.exists())

    unexpected = [
        path for path in discovered
        if path.exists()
        and path not in authoritative
        and path not in supporting
        and path not in subsystem_modules
    ]

    return {
        "workspace_root": str(root),
        "authoritative": _relative(authoritative),
        "supporting": _relative(supporting),
        "subsystem_modules": _relative(subsystem_modules),
        "unexpected": _relative(unexpected),
    }


class _DeterministicEmbeddings:
    """Local deterministic embeddings for standalone retrieval without OpenAI."""

    def __init__(self, dimensions: int = _VECTORSTORE_EMBEDDING_DIMENSIONS) -> None:
        self._dimensions = dimensions

    def embed_documents(self, texts: List[str]) -> List[List[float]]:
        return [stable_text_embedding(text, self._dimensions) for text in texts]

    def embed_query(self, text: str) -> List[float]:
        return stable_text_embedding(text, self._dimensions)


def _load_copilotignore_patterns(base_path: Path) -> List[str]:
    ignore_file = base_path / ".copilotignore"
    if not ignore_file.is_file():
        return []

    try:
        lines = ignore_file.read_text(encoding="utf-8", errors="ignore").splitlines()
    except OSError as exc:
        logger.warning("Unable to read %s: %s", ignore_file, exc)
        return []

    patterns: List[str] = []
    for raw_line in lines:
        line = raw_line.strip()
        if not line or line.startswith("#") or line.startswith("!"):
            continue
        patterns.append(line.lstrip("/"))
    return patterns


def _matches_ignore_pattern(relative_path: str, pattern: str) -> bool:
    normalized_path = relative_path.strip("/")
    normalized_pattern = pattern.strip().lstrip("/")
    if not normalized_pattern:
        return False

    if normalized_pattern.endswith("/"):
        prefix = normalized_pattern.rstrip("/")
        return normalized_path == prefix or normalized_path.startswith(f"{prefix}/")

    if "/" in normalized_pattern:
        return fnmatch.fnmatch(normalized_path, normalized_pattern)

    path_parts = normalized_path.split("/")
    return any(fnmatch.fnmatch(part, normalized_pattern) for part in path_parts)


def _should_skip_vector_path(relative_path: str, ignore_patterns: List[str]) -> bool:
    parts = [part for part in relative_path.split("/") if part and part != "."]
    if parts and parts[-1] in _VECTORSTORE_EXCLUDED_FILE_NAMES:
        return True
    if any(
        part in _VECTORSTORE_EXCLUDED_DIR_NAMES
        or part == "site-packages"
        or "venv" in part.lower()
        or part.endswith(".egg-info")
        for part in parts
    ):
        return True
    return any(_matches_ignore_pattern(relative_path, pattern) for pattern in ignore_patterns)


def _iter_indexable_files(base_path: Path) -> Tuple[List[Path], Dict[str, int]]:
    ignore_patterns = _load_copilotignore_patterns(base_path)
    stats = {
        "indexed": 0,
        "skipped_dirs": 0,
        "skipped_files": 0,
        "empty_files": 0,
    }
    files_to_index: List[Path] = []

    for root, dirs, files in os.walk(base_path, topdown=True):
        root_path = Path(root)
        kept_dirs: List[str] = []
        for dir_name in dirs:
            dir_path = root_path / dir_name
            relative_dir = dir_path.relative_to(base_path).as_posix()
            if _should_skip_vector_path(relative_dir, ignore_patterns):
                stats["skipped_dirs"] += 1
                continue
            kept_dirs.append(dir_name)
        dirs[:] = kept_dirs

        for file_name in files:
            file_path = root_path / file_name
            relative_path = file_path.relative_to(base_path).as_posix()
            if _should_skip_vector_path(relative_path, ignore_patterns):
                stats["skipped_files"] += 1
                continue
            if file_path.suffix.lower() not in _VECTORSTORE_INDEXABLE_SUFFIXES:
                stats["skipped_files"] += 1
                continue
            try:
                if file_path.stat().st_size > _MAX_FILE_SIZE_BYTES:
                    stats["skipped_files"] += 1
                    continue
            except OSError:
                stats["skipped_files"] += 1
                continue
            files_to_index.append(file_path)

    stats["indexed"] = len(files_to_index)
    return files_to_index, stats


def _extract_prompt_intent(prompt: str) -> str:
    match = re.search(r"## Intent\s*(.+?)(?:\n##\s|\Z)", prompt, flags=re.DOTALL)
    if match:
        return match.group(1).strip()
    return prompt.strip()


def _resolve_standalone_runtime_provider() -> str:
    provider = os.environ.get("AMC_STANDALONE_LLM_PROVIDER", "local").strip().lower()
    if provider in {"", "auto", "local"}:
        return "local"
    if provider == "openai":
        return "openai"
    raise ValueError(
        "Unsupported AMC_STANDALONE_LLM_PROVIDER. Expected 'local' or 'openai'."
    )


def _require_langchain_runtime() -> None:
    if _LANGCHAIN_IMPORT_ERROR is None:
        return
    raise RuntimeError(
        "LangChain runtime imports are unavailable in this environment. "
        "Routing utilities can still run, but standalone AMC_LangChain.py "
        "agent/vector-store execution requires either the pinned modern profile "
        "from requirements-standalone-modern.txt or the legacy profile from "
        "requirements-standalone-legacy.txt. "
        "This does not apply to Copilot VS Code or Kilocode extension usage "
        "when those tools are using their own managed LLM/runtime."
    ) from _LANGCHAIN_IMPORT_ERROR


_DESIGN_TOKEN_REGISTRY = load_design_token_registry()
_DESIGN_TOKEN_SOURCE = "DESIGN.md#canonical-token-registry"
_AMC_BRAND_COLOURS: Dict[str, str] = _DESIGN_TOKEN_REGISTRY["AMC_BRAND_COLOURS"]
_HERO_TYPOGRAPHY: Dict[str, Any] = _DESIGN_TOKEN_REGISTRY["HERO_TYPOGRAPHY"]
_GRADIENT_DEFINITIONS: Dict[str, str] = _DESIGN_TOKEN_REGISTRY["GRADIENT_DEFINITIONS"]
_ANIMATION_TOKENS: Dict[str, Any] = _DESIGN_TOKEN_REGISTRY["ANIMATION_TOKENS"]
_LAYOUT_TOKENS: Dict[str, Any] = _DESIGN_TOKEN_REGISTRY["LAYOUT_TOKENS"]
_REFERENCE_COMPONENTS: List[str] = _DESIGN_TOKEN_REGISTRY["REFERENCE_COMPONENTS"]
_RUNTIME_COMPONENT_ALIASES: Dict[str, str] = _DESIGN_TOKEN_REGISTRY["RUNTIME_COMPONENT_ALIASES"]

# ---------------------------------------------------------------------------
# 9. SEO Intelligence Engine (CRITICAL)
# ---------------------------------------------------------------------------

_SEO_ENGINE_DESCRIPTION = """\
Transform AMC into a search-dominating luxury medical authority through
procedure-led, physician-led, and location-aware optimization.

Capabilities:
    - Advanced keyword clustering by search intent (informational, commercial,
        consultation-intent, and local intent) for procedures, surgeons, and
        destination-care journeys.
    - Programmatic SEO guidance for procedure-location pages, doctor profiles,
        international patient pages, and recovery / safety education content.
    - Intelligent internal linking that strengthens procedure, physician,
        pricing, recovery, and consultation pathways while identifying orphaned
        pages.
    - Strict semantic HTML enforcement for improved accessibility and crawler
        comprehension.
    - Dynamic Schema.org planning for MedicalClinic, Physician,
        MedicalProcedure, FAQPage, BreadcrumbList, LocalBusiness, and speakable
        markup.
    - SERP feature targeting for local pack, featured snippets, PAA, and
        medically safe rich-result opportunities.
    - Competitor content and backlink gap analysis with E-E-A-T emphasis on
        surgeon authority, recovery transparency, and patient-travel support.
"""

_SEO_OUTPUT_SCHEMA: Dict[str, Any] = {
        "page": "/zabiegi/rhinoplasty/szczecin",
        "primary_intent": "commercial_local",
    "target_keyword_clusters": [
        {
                        "head_term": "rhinoplasty szczecin",
                        "related_terms": [
                                "nose surgery szczecin",
                                "private rhinoplasty consultation poland",
                        ],
                        "search_volume": 1900,
        },
        {
                        "head_term": "rhinoplasty poland consultation",
                        "related_terms": [
                                "rhinoplasty recovery poland",
                                "surgeon rhinoplasty consultation europe",
                        ],
                        "search_volume": 880,
        },
    ],
    "missing_semantic_entities": [
                "surgeon credentials",
                "consultation timeline",
                "recovery expectations",
    ],
        "content_optimization_score": 91,
    "internal_links_added": 12,
    "internal_links_suggested": 5,
        "schema_applied": [
                "MedicalProcedure",
                "Physician",
                "MedicalClinic",
                "FAQPage",
                "BreadcrumbList",
                "SpeakableSpecification",
        ],
    "serp_feature_opportunities": [
                "Featured Snippet for 'how long is rhinoplasty recovery'",
                "Local Pack for 'chirurg plastyczny szczecin'",
    ],
    "competitor_gap_topics": [
                "Surgeon credential detail",
                "International patient travel planning",
    ],
        "medical_authority_gaps": [
                "Missing visible surgeon accreditation near consultation CTA",
                "Limited discussion of recovery variability and follow-up care",
        ],
        "local_seo_actions": [
                "Strengthen procedure-to-location internal links for Szczecin and Germany corridors",
                "Add physician and clinic schema to consultation-focused landing pages",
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
  - LCP (Largest Contentful Paint): Target < 1.8s (luxury medical standard)
  - CLS (Cumulative Layout Shift): Target < 0.1
  - INP (Interaction to Next Paint): Target < 200ms
  - TTFB (Time to First Byte): Target < 800ms

Actions & Optimizations:
  - Inline and defer critical CSS; remove unused CSS.
    - Defer non-critical JavaScript and stage Three.js / glass effects after the
        primary trust and consultation content is visible.
    - Optimize hero and intro glass surfaces so blur, shimmer, and border layers
        preserve premium feel without breaking mobile performance budgets.
    - Use next-gen image conversion (WebP/AVIF) with responsive srcset and sizes.
    - Apply luxury-safe font loading: preload, subset, and fallback tuning for
        editorial headings and calm body copy.
    - Preconnect only required origins and preload key hero resources.
    - Implement efficient cache-control headers and asset caching.
    - Prevent layout shift with explicit media dimensions, stable CTA containers,
        and reserved glass-panel geometry.
"""

_CWV_OUTPUT_SCHEMA: Dict[str, Any] = {
        "url": "/",
        "performance_score": 96,
    "core_web_vitals_assessment": {
        "LCP": {"value": "1.8s", "status": "Good"},
        "CLS": {"value": "0.02", "status": "Good"},
        "INP": {"value": "120ms", "status": "Good"},
                "TTFB": {"value": "620ms", "status": "Good"},
    },
    "optimizations_applied": [
        "Critical CSS inlined (14KB)",
                "Three.js and post-idle glass effects deferred until trust content is visible",
        "12 images converted to WebP (saving 65% bandwidth)",
        "Fonts preloaded with `font-display: swap`",
                "Hero glass panel blur budget capped to preserve mobile frame stability",
    ],
    "estimated_savings": {
        "total_byte_savings": "1.2MB",
        "potential_lcp_improvement": "0.7s",
    },
        "experience_guardrails": {
            "hero_glass_panel_filter": _LAYOUT_TOKENS["panel-backdrop-filter"],
            "section_panel_filter": _LAYOUT_TOKENS["section-backdrop-filter"],
                "motion_fallback": "remove shimmer and staged reveals when reduced motion is requested",
        },
}

_CWV_SUB_AGENTS = [
    "CriticalRenderPathAnalyzer",  # Critical Render Path Analyzer & Optimizer
    "AssetCompressor",             # Asset Compressor & Delivery Network Configurator
    "LazyLoadController",          # Lazy Load & Priority Hints Controller
    "CacheStrategyManager",        # Cache Strategy & Service Worker Manager
]

# ---------------------------------------------------------------------------
# 11. UX Polish & Microinteraction Engine
# ---------------------------------------------------------------------------

_UX_POLISH_ENGINE_DESCRIPTION = """\
Refine interaction quality to a premium standard through microinteractions,
visual rhythm, CTA clarity, and accessibility polish.

Focus Areas:
  - Hover, focus, pressed, and loading-state refinement.
  - Spacing, typography, and color consistency checks across AMC glass surfaces.
  - CTA prominence, hierarchy, privacy-led consultation wording, and click
    confidence.
  - Accessibility polishing for WCAG AAA-aligned interaction detail.
  - Detection of uncanny UI gaps, rhythm breaks, weak affordances, or motion
    that undermines a calm luxury-clinic experience.
    - Token alignment with the canonical registry in DESIGN.md, using the hero
        and intro glass components as implementation references.
"""

_UX_POLISH_OUTPUT_SCHEMA: Dict[str, Any] = {
    "surface": "/feature-x",
    "visual_rhythm_score": 94,
    "cta_clarity_score": 92,
    "microinteraction_issues": [
        "Secondary CTA hover state needs a clearer plum-to-champagne refinement cue",
        "Section reveal cadence should match hero-ease timing for calmer continuity",
    ],
    "spacing_fixes": [
        "Normalized vertical spacing to 8px rhythm",
        "Aligned section paddings to shared scale",
        "Preserved 2rem glass-panel geometry between hero and intro panels",
    ],
    "cta_language_adjustments": [
        "Prefer private consultation wording over transactional booking language",
        "Keep reassurance focused on expertise, discretion, and next-step clarity",
    ],
    "accessibility_adjustments": [
        "Improved focus ring contrast",
        "Reduced motion fallback added for entrance sequence",
    ],
    "token_alignment": {
        "design_source": _DESIGN_TOKEN_SOURCE,
        "reference_components": _REFERENCE_COMPONENTS,
        "runtime_component_aliases": _RUNTIME_COMPONENT_ALIASES,
        "panel_radius": _LAYOUT_TOKENS["panel-border-radius"],
        "hero_surface": _GRADIENT_DEFINITIONS["panel-background"],
        "decorative_line": _GRADIENT_DEFINITIONS["decorative-line"],
    },
    "motion_guardrails": [
        f"Use hero-ease {_ANIMATION_TOKENS['hero-ease']} for premium reveal timing",
        f"Keep glass shimmer at {_ANIMATION_TOKENS['glass-shimmer-duration']} and remove it under reduced motion",
    ],
    "sub_agent_results": [],
}

_UX_POLISH_SUB_AGENTS = [
    "MicrointeractionOptimizer",
    "VisualRhythmAuditor",
    "CTAInteractionDesigner",
    "AccessibilityPolisher",
]

# ---------------------------------------------------------------------------
# 12. Conversion Rate Optimization System — Luxury Medical Adaptation
# ---------------------------------------------------------------------------

_CRO_ENGINE_DESCRIPTION = """\
Enhance high-value patient conversion by refining confidence pathways,
minimizing friction, and reinforcing exclusivity and discretion across
the consultation journey.

Focus Areas:
    - Confidence drop-off diagnosis across procedure, physician, pricing,
        and consultation surfaces.
    - Primary private-consultation pathway clarity with concierge-style CTAs
        and privacy-led reassurance.
    - Emotional assurance, surgeon-led authority cues, and expectation-safe
        outcome framing.
    - Subtle, trust-led experimentation for premium medical decision journeys,
        never aggressive consumer CRO patterns.
    - Alignment with affluent domestic and international patient expectations,
        including discretion and travel-planning confidence.
"""

_CRO_OUTPUT_SCHEMA: Dict[str, Any] = {
    "surface": "/zabiegi/rhinoplasty/szczecin",
    "primary_goal": "private_consultation_request",
    "funnel_findings": [
        "Confidence drops between the hero promise and visible surgeon-proof content",
        "The primary CTA feels book-now transactional instead of private-consultation led",
        "Competing actions dilute the discreet, premium decision pathway",
    ],
    "cta_recommendations": [
        "Replace generic CTAs with 'Request a Private Consultation'",
        "Introduce concierge-style microcopy reinforcing discretion and expert guidance",
        "Limit above-the-fold actions to a single high-confidence consultation pathway",
    ],
    "copy_experiments": [
        "Test surgeon-led reassurance messaging in the hero before pricing cues",
        "Test recovery-clarity phrasing versus procedure-only framing",
        "Test discreet private-consultation language versus generic booking language",
    ],
    "experiment_hypotheses": [
        "Introducing a named surgeon in the hero increases consultation intent",
        "Soft, privacy-led CTA language improves high-value lead quality",
        "Reducing visible friction while preserving trust signals increases completion rates",
    ],
    "luxury_positioning_checks": [
        "Avoid price-first messaging above the fold",
        "Keep consultation actions framed around discretion and expertise",
        "Present travel support as reassurance, not discount-driven urgency",
    ],
    "sub_agent_results": [],
}

_CRO_SUB_AGENTS = [
    "BehaviorAnalyst",
    "LuxuryCopyStrategist",
    "PatientJourneyArchitect",
    "ConversionExperimentDesigner",
]

# ---------------------------------------------------------------------------
# 13. Content Quality & E-E-A-T Engine — Luxury Medical Adaptation
# ---------------------------------------------------------------------------

_EEAT_ENGINE_DESCRIPTION = """\
Strengthen perceived medical authority, discretion, and elite positioning
through surgeon-led credibility signals and high-trust content structures.

Focus Areas:
    - Surgeon authority prominence with credentials, experience, recognition,
        clinic standards, and visible medical review ownership.
    - Evidence-backed outcomes, medically safe claims, and procedural
        transparency without guarantees.
    - Depth of recovery, safety, aftercare, and expectation-setting content,
        especially for premium and international patients.
    - Removal of generic, commoditized, or SEO-obvious content patterns that
        undermine trust.
    - Reinforcement of exclusivity, privacy, follow-up care, and patient
        support standards expected from a luxury clinic.
"""

_EEAT_OUTPUT_SCHEMA: Dict[str, Any] = {
    "content_scope": "/zabiegi/rhinoplasty/szczecin",
    "eeat_score": 93,
    "author_signal_findings": [
        "Surgeon credentials are introduced once but not reinforced near key decision points",
        "Medical review ownership and accreditation signals remain too implicit",
    ],
    "topical_gaps": [
        "Recovery guidance lacks lifestyle, travel, and aftercare detail expected by premium patients",
        "Personalized treatment-planning depth is weaker than the clinic's luxury positioning",
    ],
    "trust_signal_recommendations": [
        "Integrate surgeon credentials inline with key decision points",
        "Add discreet patient outcome narratives (case-based, not testimonial-heavy)",
        "Highlight clinic standards, certifications, and surgical environment quality",
        "Introduce a 'what to expect' journey with clarity, variability, and reassurance",
    ],
    "content_pruning_flags": [
        "Generic FAQ sections dilute premium positioning",
        "Overly SEO-driven sections reduce perceived authority",
    ],
    "medical_safety_checks": [
        "Avoid absolute outcome language and guarantees",
        "Acknowledge variability in recovery and suitability",
        "Direct treatment decisions toward consultation with the surgeon",
    ],
    "sub_agent_results": [],
}

_EEAT_SUB_AGENTS = [
    "SurgeonAuthorityValidator",
    "PatientExperienceAuditor",
    "MedicalAuthorityMapper",
    "TrustSignalContinuityChecker",
]

# ---------------------------------------------------------------------------
# 14. Structured Data & Rich Snippet Engine
# ---------------------------------------------------------------------------

_STRUCTURED_DATA_ENGINE_DESCRIPTION = """\
Dominate SERP real estate through automated, validated structured data
injection that maximises rich result eligibility.

Capabilities:
    - Automatic JSON-LD generation for MedicalClinic, Physician,
        MedicalProcedure, FAQPage, BreadcrumbList, Review, AggregateRating,
        MedicalWebPage, LocalBusiness, and SpeakableSpecification.
    - OpenGraph and Twitter Card meta-tag generation for premium medical
        social sharing surfaces.
    - Content entity and relationship parsing to dynamically construct the
        most appropriate schema.org markup per procedure, physician, location,
        and patient-education page.
  - Google Rich Results Test compliance validation.
  - Fallback system that emits basic OpenGraph tags when structured
    data parsing fails or no entity type is detected.
    - Speakable property injection for voice-search eligibility on FAQ and
        consultation-intent surfaces.
"""

_STRUCTURED_DATA_OUTPUT_SCHEMA: Dict[str, Any] = {
    "page": "/zabiegi/rhinoplasty/szczecin",
    "schemas_generated": [
        {"type": "MedicalProcedure", "valid": True},
        {"type": "Physician", "valid": True},
        {"type": "MedicalClinic", "valid": True},
        {"type": "FAQPage", "question_count": 6, "valid": True},
        {"type": "BreadcrumbList", "items": 3, "valid": True},
    ],
    "opengraph": {
        "og:title": "Rhinoplasty in Szczecin | AMC",
        "og:type": "website",
        "og:image": "/images/og-rhinoplasty-szczecin.jpg",
        "og:description": "Explore surgeon-led rhinoplasty consultations in Szczecin with premium planning, safety, and aftercare guidance.",
        "og:url": "https://example.com/zabiegi/rhinoplasty/szczecin",
    },
    "twitter_card": {
        "twitter:card": "summary_large_image",
        "twitter:title": "Rhinoplasty in Szczecin | AMC",
        "twitter:description": "Private rhinoplasty consultation pathways, surgeon expertise, and recovery clarity.",
        "twitter:image": "/images/og-rhinoplasty-szczecin.jpg",
    },
    "speakable_sections": ["hero-summary", "faq-summary", "consultation-guidance"],
    "validation_errors": [],
    "fallback_used": False,
    "sub_agent_results": [],
}

_STRUCTURED_DATA_SUB_AGENTS = [
    "StructuredDataGenerator",   # Generates JSON-LD markup
    "SchemaValidator",           # Validates against Google Rich Results rules
    "OpenGraphBuilder",          # OG & Twitter Card meta generation
    "EntityExtractor",           # Content entity/relationship parsing
]

# ---------------------------------------------------------------------------
# 15. Internal Linking Graph Optimizer
# ---------------------------------------------------------------------------

_INTERNAL_LINKING_ENGINE_DESCRIPTION = """\
Strategically distribute SEO authority across the site through an
intelligent internal linking graph.

Capabilities:
    - Dynamic topic cluster modeling across procedures, physicians,
        locations, recovery guides, pricing, and consultation pathways.
    - PageRank-inspired link equity flow tuned for local-intent and
        surgeon-authority pages.
    - Optimal internal link suggestions with semantically relevant,
        medically safe, and conversion-supportive anchor text.
    - Hub-and-spoke reporting for procedure clusters, physician hubs,
        and international patient journeys.
    - Orphaned page detection and crawl-path strengthening.
    - Automatic contextual internal link insertion during content
        generation or revision with preference for deep trust surfaces.
    - Prioritisation of deep links over homepage links.
"""

_INTERNAL_LINKING_OUTPUT_SCHEMA: Dict[str, Any] = {
    "scope": "site-wide",
    "total_pages": 45,
    "pillar_pages": ["/zabiegi", "/zespol", "/cennik", "/dla-pacjenta"],
    "orphaned_pages": ["/zabiegi/stary-zabieg"],
    "link_equity_distribution": {
        "/zabiegi": 0.18,
        "/zespol": 0.15,
        "/cennik": 0.14,
        "/dla-pacjenta": 0.11,
    },
    "suggested_links": [
        {
            "from": "/zabiegi/rhinoplasty/szczecin",
            "to": "/zespol/dr-kowalski",
            "anchor_text": "poznaj chirurga prowadzącego konsultację rhinoplastyki",
            "relevance_score": 0.92,
        },
    ],
    "hub_spoke_report": {
        "hubs": 4,
        "spokes_per_hub_avg": 8.3,
    },
    "consultation_pathways": [
        "procedure -> surgeon profile -> consultation CTA",
        "procedure -> recovery guide -> consultation CTA",
        "location page -> physician page -> pricing context",
    ],
    "sub_agent_results": [],
}

_INTERNAL_LINKING_SUB_AGENTS = [
    "TopicClusterModeler",     # Identifies pillar/spoke relationships
    "LinkEquityCalculator",    # PageRank-inspired equity flow
    "AnchorTextGenerator",     # Semantic anchor text generation
    "OrphanPageDetector",      # Finds pages with no inbound links
]

# ---------------------------------------------------------------------------
# 16. Visual & Brand Consistency Engine
# ---------------------------------------------------------------------------

_BRAND_CONSISTENCY_ENGINE_DESCRIPTION = """\
Enforce cohesive user experience by auditing all managed assets against
the AMC design system token library.

Capabilities:
  - Colour token compliance: detect hard-coded hex values outside the
    brand palette and suggest the closest token replacement.
        The canonical registry lives in DESIGN.md; hero and intro components are
        implementation references kept in sync through the registry aliases.
    - WCAG AAA contrast ratio validation for text-on-background pairs.
  - Typographic hierarchy adherence: verify scale usage and heading
    order (no h1→h3 skips).
  - Spacing system compliance (4px/8px grid).
  - Border-radius token compliance (2rem panels, rounded-full CTAs).
  - Icon library consistency: flag mixed icon library imports.
  - GlassPanel layer-model integrity (L0–L5).
  - Microinteraction presence (transition / duration classes).
        - Gradient compliance: verify decorative-line, border-stroke,
                panel background, fallback panel background, and glass-shimmer gradients
                use the canonical DESIGN.md token registry.
        - Animation compliance: hero-ease, glass-shimmer, and staged reveal timing
                use the canonical DESIGN.md token registry.
  - Auto-correction preset suggestions.
"""

_BRAND_CONSISTENCY_OUTPUT_SCHEMA: Dict[str, Any] = {
    "scope": "site-wide",
    "passed": False,
    "total_violations": 12,
    "categories": {
        "spacing": 3,
        "colour": 4,
        "contrast": 1,
        "typography": 2,
        "border_radius": 1,
        "icon_consistency": 1,
        "missing_transitions": 2,
        "glass_layer": 0,
        "gradient_compliance": 0,
        "animation_compliance": 0,
    },
    "design_tokens": {
        "source": _DESIGN_TOKEN_SOURCE,
        "colours": dict(_AMC_BRAND_COLOURS),
        "runtime_component_aliases": dict(_RUNTIME_COMPONENT_ALIASES),
        "typography": dict(_HERO_TYPOGRAPHY),
        "gradients": dict(_GRADIENT_DEFINITIONS),
        "layout": dict(_LAYOUT_TOKENS),
        "animation": dict(_ANIMATION_TOKENS),
        "reference_components": list(_REFERENCE_COMPONENTS),
    },
    "corrections_applied": [
        "Replaced bg-[#c0a060] with bg-brand-gold",
    ],
    "checked_files": 48,
    "sub_agent_results": [],
}

_BRAND_CONSISTENCY_SUB_AGENTS = [
    "ColourTokenAuditor",       # Colour compliance & contrast checking
    "TypographyAuditor",        # Type scale & hierarchy verification
    "SpacingGridAuditor",       # 4px/8px grid compliance
    "IconStyleAuditor",         # Icon library & style consistency
    "GradientComplianceAuditor", # Gradient token compliance
    "AnimationComplianceAuditor", # Animation/easing token compliance
]

# ---------------------------------------------------------------------------
# 17. Accessibility Enforcement Engine (WCAG AAA)
# ---------------------------------------------------------------------------

_ACCESSIBILITY_ENFORCEMENT_ENGINE_DESCRIPTION = """\
Strictly validate accessibility quality against WCAG AAA expectations for
contrast, keyboard navigation, semantic structure, and ARIA correctness.

Capabilities:
  - Automated text, icon, and UI-state contrast checks against AAA targets.
  - Keyboard-only navigation validation, including focus order, traps,
    skip-links, and non-pointer reachability.
  - Screen-reader semantics auditing for landmarks, headings, names,
    descriptions, and announcement quality.
  - ARIA role/state/property validation with duplicate-ID and naming checks.
  - Premium fallback guidance for reduced motion and assistive-tech parity.
    - Luxury-clinic pathway review for consultation forms, consent surfaces,
        trust badges, physician credentials, and pricing disclosures.
    - Safety-first remediation that preserves calm premium presentation without
        weakening usable focus states, names, or medical expectation-setting.
"""

_ACCESSIBILITY_ENFORCEMENT_OUTPUT_SCHEMA: Dict[str, Any] = {
    "scope": "/feature-x",
    "wcag_target": "AAA",
        "luxury_clinic_surface_checks": [
                "private consultation form",
                "trust and accreditation panel",
                "pricing disclosure section",
        ],
    "overall_status": "attention_required",
    "contrast_findings": [
        {
            "component": "PrimaryButton",
            "ratio": 6.2,
            "required_ratio": 7.0,
            "status": "fail",
        },
    ],
    "keyboard_navigation_findings": [
        "Missing visible focus ring on tertiary action",
    ],
    "screen_reader_findings": [
        "Hero landmark lacks an accessible name",
    ],
    "aria_findings": [
        "aria-expanded present without controlled region id",
    ],
    "medical_content_accessibility_notes": [
        "Keep surgeon credential labels explicit for screen readers",
        "Preserve variability and consultation guidance in error and helper text",
    ],
    "remediation_priority": "high",
    "sub_agent_results": [],
}

_ACCESSIBILITY_ENFORCEMENT_SUB_AGENTS = [
    "ContrastRatioAuditor",
    "KeyboardNavigationAuditor",
    "ScreenReaderSemanticAnalyzer",
    "AriaComplianceChecker",
]

# ---------------------------------------------------------------------------
# 18. Analytics & Feedback Intelligence Layer
# ---------------------------------------------------------------------------

_ANALYTICS_FEEDBACK_INTELLIGENCE_DESCRIPTION = """\
Create a continuous improvement loop from behavioral evidence by integrating
heatmaps, scroll depth, session replay, drop-off detection, and synthesized
growth insights.

Capabilities:
    - Consent-aware heatmap-informed interaction density analysis.
    - Scroll-depth and section-attention mapping across consultation, pricing,
        physician, and trust pathways.
    - Session replay triage for hesitation, rage clicks, and friction patterns.
    - Funnel and form drop-off detection with prioritized intervention zones.
  - Insight Generator synthesis that converts signals into ranked product,
    UX, CRO, and content recommendations.
    - Privacy-safe instrumentation guidance for first-party analytics,
        dashboard reporting, and premium patient-journey evidence.
"""

_ANALYTICS_FEEDBACK_OUTPUT_SCHEMA: Dict[str, Any] = {
    "scope": "/feature-x",
    "insight_cycle": "continuous",
        "consent_profile": "analytics_storage=granted_only",
        "data_sources": [
                "first_party_visit_tracking",
                "dashboard_analytics_aggregates",
                "consented_replay_or_heatmap_provider",
        ],
    "heatmap_hotspots": [
        "Hero media attracts attention but underperforms CTA engagement",
    ],
    "scroll_tracking": {
        "median_scroll_depth": 0.58,
        "drop_zone": "pricing_section",
    },
    "session_replay_findings": [
        "Repeated field corrections before consultation form submission",
    ],
    "dropoff_findings": [
        "Mobile users abandon between treatment overview and trust block",
    ],
    "generated_insights": [
        "Move trust evidence higher to support consultation intent",
    ],
    "privacy_guardrails": [
        "Do not ingest raw medical free-text or protected identifiers",
        "Aggregate insights before routing them into optimization recommendations",
    ],
    "sub_agent_results": [],
}

_ANALYTICS_FEEDBACK_SUB_AGENTS = [
    "HeatmapAnalyst",
    "ScrollBehaviorTracker",
    "SessionReplayAnalyst",
    "DropoffDetector",
    "InsightGenerator",
]

# ---------------------------------------------------------------------------
# 19. Deployment & Release Intelligence System
# ---------------------------------------------------------------------------

_DEPLOYMENT_RELEASE_INTELLIGENCE_DESCRIPTION = """\
Ship safely with progressive release controls, rollback readiness, feature
flag governance, and automated performance regression awareness.

Capabilities:
  - Canary release planning with blast-radius control.
  - Automated rollback strategy definition and trigger conditions.
  - Feature-flag lifecycle orchestration for guarded launches.
  - Performance regression alerting against agreed budgets and SLOs.
  - Premium-release readiness reporting before production promotion.
  - Safety gates for consultation, authentication, analytics-consent, and
    physician-trust surfaces before widening rollout.
  - Release tie-break rules that prioritize accessibility, medical-safe copy,
    and platform stability ahead of aggressive experimentation.
"""

_DEPLOYMENT_RELEASE_OUTPUT_SCHEMA: Dict[str, Any] = {
    "release_scope": "homepage-refresh",
    "canary_plan": {
        "enabled": True,
        "traffic_percent": 10,
        "segments": ["internal", "staff", "low_risk_locales"],
    },
    "rollback_plan": {
        "automated": True,
        "trigger_conditions": [
            "error_rate_spike",
            "lcp_budget_breach",
            "accessibility_regression",
            "consultation_funnel_failure",
        ],
    },
    "feature_flags": [
        {"flag": "homepage_refresh", "status": "gated"},
    ],
    "performance_alerts": [
        "Alert if LCP regresses by more than 150ms",
    ],
    "release_guardrails": [
        "Require accessibility and medical-copy review before expanding rollout",
        "Keep trust, pricing, and consultation experiments behind reversible flags",
        "Do not widen rollout when consent instrumentation or analytics are degraded",
    ],
    "release_readiness": "guarded",
    "sub_agent_results": [],
}

_DEPLOYMENT_RELEASE_SUB_AGENTS = [
    "CanaryReleaseManager",
    "RollbackDirector",
    "FeatureFlagOrchestrator",
    "PerformanceRegressionSentinel",
]

# ---------------------------------------------------------------------------
# 20. Reputation & Trust Signal Engine
# ---------------------------------------------------------------------------

_REPUTATION_TRUST_SIGNAL_ENGINE_DESCRIPTION = """\
Increase credibility and conversion confidence by optimizing testimonials,
trust badges, social proof placement, and review schema markup.

Capabilities:
    - Testimonial formatting and hierarchy tuning for readability and trust.
    - Trust badge placement strategy without cluttering premium layouts.
    - Social proof optimization across hero, proof, and conversion surfaces.
  - Review and testimonial schema markup planning for rich-result support.
  - Medical-safe reputation framing that avoids overclaiming.
    - Verification guidance so surgeon credentials, certifications, and patient
        proof remain authentic, discreet, and consultation-supportive.
"""

_REPUTATION_TRUST_SIGNAL_OUTPUT_SCHEMA: Dict[str, Any] = {
    "scope": "/feature-x",
    "testimonial_formatting_actions": [
        "Shorten quote excerpts above the fold and defer full stories below",
    ],
    "trust_badge_placements": [
        "Place certification badges near surgeon credentials, not primary CTA",
    ],
    "social_proof_optimizations": [
        "Pair ratings summary with procedure-specific proof block",
    ],
    "review_schema_markup": {
        "enabled": True,
        "types": ["Review", "AggregateRating"],
    },
    "medical_safety_review": [
        "Remove guarantee-like phrasing from patient proof",
        "Require verifiable credential evidence before adding trust badges",
        "Keep outcome framing variability-aware and consultation-led",
    ],
    "trust_readiness_score": 91,
    "sub_agent_results": [],
}

_REPUTATION_TRUST_SIGNAL_SUB_AGENTS = [
    "TestimonialFormatter",
    "TrustBadgeStrategist",
    "SocialProofOptimizer",
    "ReviewSchemaManager",
]

# ---------------------------------------------------------------------------
# 21. Final Polish Orchestrator
# ---------------------------------------------------------------------------

_FINAL_POLISH_ORCHESTRATOR_DESCRIPTION = """\
Run the post-validation premium finish pass that coordinates UX Polish,
SEO, CRO, and Brand Consistency so the final output feels intentional,
high-trust, and premium.

Capabilities:
  - Orchestrate UX Polish Engine, SEO Engine, CRO System, and Brand
    Consistency Engine as a single coordinated pass.
    - Fold Accessibility Enforcement, Reputation & Trust Signals, and
        consultation-safe medical framing into the same premium-finish layer.
    - Detect cross-engine conflicts such as conversion gains that weaken brand,
        SEO changes that compromise layout rhythm, or trust additions that erode
        clarity and accessibility.
  - Produce a premium-finish readiness score and prioritized final actions.
  - Serve as the dedicated phase-6 meta-layer in the seven-phase pipeline.
    - Resolve conflicts with a fixed luxury-medical order of precedence:
        safety and accessibility first, trust and clarity second, conversion and
        aesthetic flourish third.
"""

_FINAL_POLISH_OUTPUT_SCHEMA: Dict[str, Any] = {
    "scope": "/feature-x",
    "premium_finish_score": 94,
    "coordinated_engines": [
        "UXPolishEngine",
        "SEOEngine",
        "CROSystem",
        "BrandConsistencyEngine",
                "AccessibilityEnforcementEngine",
                "ReputationTrustSignalEngine",
    ],
        "cross_engine_conflicts": [
                {
                        "type": "cta_vs_trust_density",
                        "resolution": "preserve consultation clarity and verified proof over additional promotional emphasis",
                },
        ],
        "tie_breaker_policy": [
                "Accessibility and medical-safe clarity override decorative motion or density preferences",
                "Verified trust signals override unverified social proof expansion",
                "Premium restraint overrides keyword or CTA inflation when they conflict",
        ],
    "priority_fixes": [
        "Unify CTA emphasis with trust evidence hierarchy",
    ],
    "engine_reports": {},
    "sub_agent_results": [],
}

_FINAL_POLISH_SUB_AGENTS = [
    "PremiumPolishConductor",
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

    def __init__(self, task_id: str, intent: str = "", *, actor: str = "agent", compliance_class: str = "standard"):
        self.task_id = task_id
        self.correlation_id = _get_correlation_id()
        self.intent = intent
        self.actor = actor
        self.compliance_class = compliance_class  # standard | hipaa | gdpr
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
                "schema_version": "1.1",
                "task_id": self.task_id,
                "correlation_id": self.correlation_id,
                "intent": self.intent,
                "actor": self.actor,
                "compliance_class": self.compliance_class,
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
    """Redact potentially sensitive values from logged parameters.

    Covers generic secrets and medical-specific PII fields required for
    HIPAA/GDPR audit trail compliance in a luxury medical platform.
    """
    sensitive_keys = {
        "password", "secret", "token", "api_key", "apikey", "key",
        # Medical PII – HIPAA / GDPR
        "patient_id", "pesel", "diagnosis", "nip", "medical_record",
        "ssn", "insurance_id", "health_id", "date_of_birth", "dob",
        "credit_card", "card_number", "bank_account",
    }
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


class PipelinePhase(Enum):
    ANALYZE = "analyze"
    PRUNE = "prune"
    UPGRADE = "upgrade"
    OPTIMIZE = "optimize"
    VALIDATE = "validate"
    POLISH = "polish"
    GROWTH = "growth"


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

class SafeToolError(ExtractedSafeToolError):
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

    try:
        result = extracted_safe_file_edit(
            path,
            patch,
            sandbox=sandbox,
            allowed_extensions=_ALLOWED_FILE_EXTENSIONS,
            max_file_size_bytes=_MAX_FILE_SIZE_BYTES,
            backup_dir_name=_BACKUP_DIR_NAME,
            logger=logger,
        )
    except SafeToolError as exc:
        _record_tool_call_if_active(
            oplog,
            "FileEdit",
            {"path": path},
            success=False,
            error=str(exc),
            duration_ms=time.monotonic() * 1000 - start_ms,
        )
        raise

    elapsed_ms = time.monotonic() * 1000 - start_ms
    _record_tool_call_if_active(
        oplog,
        "FileEdit",
        {"path": path, "mode": result["mode"], "patch_length": len(patch)},
        stdout=result["message"],
        duration_ms=elapsed_ms,
    )
    return result["message"]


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

    logger.info("[%s] Guarded delegation prepared for %s", cid, sub_agent)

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

    def risk_map(self) -> Dict[str, RiskLevel]:
        """Return a {skill_id: RiskLevel} mapping for propagation to assign_sub_agents."""
        return {sid: entry.risk_level for sid, entry in self._entries().items()}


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
    _lock: threading.Lock = field(default_factory=threading.Lock, repr=False, compare=False)

    def try_acquire_slot(self) -> bool:
        with self._lock:
            if self.active_tasks >= self.max_concurrent:
                return False
            self.active_tasks += 1
            return True

    def release_slot(self) -> None:
        with self._lock:
            self.active_tasks = max(0, self.active_tasks - 1)

    def health(self) -> Dict[str, Any]:
        with self._lock:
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
    *,
    skill_risk_map: Optional[Dict[str, RiskLevel]] = None,
) -> List[Tuple[SubAgentEntry, WorkItem]]:
    """
    Match skills to capable agents, validate availability, assign priority
    based on skill risk levels read from ``skill_risk_map``.

    Returns ordered list of (agent, work_item) tuples sorted by risk priority
    (high risk first).
    """
    cid = _get_correlation_id()
    assignments: List[Tuple[SubAgentEntry, WorkItem, int]] = []
    risk_lookup = skill_risk_map or {}

    for skill_id, confidence in skill_list:
        candidates = registry.find_for_skill(skill_id)
        available = [c for c in candidates if c.active_tasks < c.max_concurrent]

        if not available:
            logger.warning("[%s] No available agent for skill '%s'", cid, skill_id)
            continue

        # Pick agent with fewest active tasks
        agent = min(available, key=lambda a: a.active_tasks)

        # Read risk_level from skill metadata propagated by the caller
        skill_risk = risk_lookup.get(skill_id, RiskLevel.LOW)

        work = WorkItem(
            task_id=f"{skill_id}_{uuid.uuid4().hex[:8]}",
            description=f"Execute skill '{skill_id}' (confidence={confidence})",
            skill_ids=[skill_id],
            risk_level=skill_risk,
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
    try:
        while retries <= max_retries:
            start = time.monotonic()
            try:
                if agent.handler is not None:
                    output = agent.handler(work)
                else:
                    output = f"[dry-run] {agent.name} handled {work.task_id}: {work.description}"

                elapsed = time.monotonic() - start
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
                delay = 2 ** (retries - 1)
                logger.warning(
                    "[%s] Agent %s retry %d/%d for %s (backoff=%.1fs): %s",
                    cid, agent.name, retries, max_retries, work.task_id, delay, exc,
                )
                time.sleep(delay)

        return SubAgentResult(
            agent_name=agent.name,
            task_id=work.task_id,
            success=False,
            output="Max retries exceeded",
            elapsed_seconds=0,
            retries=retries,
        )
    finally:
        agent.release_slot()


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
                if not agent.try_acquire_slot():
                    results.append(
                        SubAgentResult(
                            agent_name=agent.name,
                            task_id=work.task_id,
                            success=False,
                            output=(
                                f"Agent '{agent.name}' at capacity "
                                f"({agent.max_concurrent} tasks)"
                            ),
                            elapsed_seconds=0,
                        )
                    )
                    with self._lock:
                        self._progress[work.task_id] = "rejected"
                    continue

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
    ("npm test", "test"),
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


@dataclass
class PipelinePhaseResult:
    """Structured result for a single maxed-out pipeline phase."""
    phase: str
    status: str
    systems: List[str]
    details: Dict[str, Any]
    elapsed_seconds: float

    def to_dict(self) -> Dict[str, Any]:
        return {
            "phase": self.phase,
            "status": self.status,
            "systems": list(self.systems),
            "details": self.details,
            "elapsed_seconds": round(self.elapsed_seconds, 3),
        }


@dataclass
class MaxedOutPipelineResult:
    """Aggregate result for the AMC seven-phase premium pipeline."""
    target: str
    overall_status: str
    phases: List[PipelinePhaseResult]
    total_elapsed_seconds: float

    def to_dict(self) -> Dict[str, Any]:
        return {
            "target": self.target,
            "overall_status": self.overall_status,
            "phase_order": [phase.value for phase in PipelinePhase],
            "phases": [phase.to_dict() for phase in self.phases],
            "total_elapsed_seconds": round(self.total_elapsed_seconds, 3),
        }

    def to_summary(self) -> str:
        lines = [
            f"AMC Maxed-Out Pipeline: {self.overall_status.upper()} ({self.total_elapsed_seconds:.1f}s)",
            f"Target: {self.target}",
        ]
        for phase in self.phases:
            lines.append(
                f"  [{phase.status.upper()}] {phase.phase} -> {', '.join(phase.systems)} ({phase.elapsed_seconds:.1f}s)"
            )
        return "\n".join(lines)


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
    brand_profile: str = (
        "AMC luxury medical clinic: calm, discreet, clinically credible, and "
        "premium without hype"
    )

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

        sections.append("\n## Brand & Care Profile")
        sections.append(self.brand_profile)
        sections.append("  - Protect privacy and discretion in every response.")
        sections.append("  - Never guarantee outcomes or diagnose patients.")
        sections.append("  - Acknowledge variability and direct treatment decisions toward consultation.")
        sections.append("  - Preserve premium restraint over aggressive sales language.")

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
            "brand_profile": self.brand_profile,
        }


def build_prompt_template(
    intent: str,
    *,
    context: str = "",
    constraints: Optional[List[str]] = None,
    tools: Optional[List[Any]] = None,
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
    subagents_used: List[str]
    context_tags: List[str]
    constraints_applied: List[str]
    tool_calls_count: int
    success: bool
    timestamp: str
    duration_seconds: float
    correlation_id: str = ""
    compliance_class: str = "standard"

    def to_dict(self) -> Dict[str, Any]:
        return {
            "task_id": self.task_id,
            "intent": self.intent,
            "summary": self.summary,
            "skills_used": self.skills_used,
            "subagents_used": self.subagents_used,
            "context_tags": self.context_tags,
            "constraints_applied": self.constraints_applied,
            "tool_calls_count": self.tool_calls_count,
            "success": self.success,
            "timestamp": self.timestamp,
            "duration_seconds": round(self.duration_seconds, 3),
            "correlation_id": self.correlation_id,
            "compliance_class": self.compliance_class,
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
        vectorstore: Optional[Any] = None,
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
                    subagents_used=item.get("subagents_used", []),
                    context_tags=item.get("context_tags", []),
                    constraints_applied=item.get("constraints_applied", []),
                    tool_calls_count=item.get("tool_calls_count", 0),
                    success=item.get("success", False),
                    timestamp=item.get("timestamp", ""),
                    duration_seconds=item.get("duration_seconds", 0),
                    correlation_id=item.get("correlation_id", ""),
                    compliance_class=item.get("compliance_class", "standard"),
                ))
            logger.info("Loaded %d task history entries", len(self._entries))
        except (json.JSONDecodeError, OSError) as exc:
            logger.warning("Failed to load task history: %s", exc)

    def _save(self) -> None:
        """Persist history to disk (already under lock)."""
        self._path.parent.mkdir(parents=True, exist_ok=True)
        data = {
            "schema_version": "1.1",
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
        if self._vectorstore is not None and allows_vectorstore_indexing(entry.compliance_class):
            try:
                doc_text = (
                    f"Task: {entry.intent}\n"
                    f"Summary: {entry.summary}\n"
                    f"Skills: {', '.join(entry.skills_used)}\n"
                    f"Sub-agents: {', '.join(entry.subagents_used)}\n"
                    f"Tags: {', '.join(entry.context_tags)}\n"
                    f"Constraints: {', '.join(entry.constraints_applied)}\n"
                    f"Compliance: {entry.compliance_class}\n"
                    f"Success: {entry.success}"
                )
                self._vectorstore.add_texts(
                    [doc_text],
                    metadatas=[{"task_id": entry.task_id, "type": "task_history"}],
                )
                logger.info("[%s] Indexed task %s in vector store", cid, entry.task_id)
            except Exception as exc:
                logger.warning("[%s] Vector store indexing failed: %s", cid, exc)
        elif self._vectorstore is not None:
            logger.info("[%s] Skipped vector indexing for %s compliance tier", cid, entry.compliance_class)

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
                text = (
                    f"{entry.intent} {entry.summary} "
                    f"{' '.join(entry.skills_used)} {' '.join(entry.subagents_used)} "
                    f"{' '.join(entry.context_tags)} {' '.join(entry.constraints_applied)} "
                    f"{entry.compliance_class}"
                ).lower()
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
    vectorstore: Optional[Any] = None,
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
    subagent_names = [sa.get("agent_name", "") for sa in subagents if sa.get("agent_name")]
    if subagents:
        completed = sum(1 for sa in subagents if sa.get("status") == "completed")
        summary_parts.append(f"{completed}/{len(subagents)} subagent tasks completed")

    skills = j.get("skills_used", [])
    skill_ids = [s.get("skill_id", "") for s in skills if s.get("skill_id")]
    combined_text = " ".join(
        part for part in [j.get("intent", ""), *skill_ids, *subagent_names] if part
    ).lower()
    context_tags: List[str] = []
    if re.search(r"seo|schema|local|serp|keyword", combined_text):
        context_tags.append("seo")
    if re.search(r"performance|lcp|inp|cls|ttfb|cache", combined_text):
        context_tags.append("performance")
    if re.search(r"ux|design|glass|cta|accessibility|motion", combined_text):
        context_tags.append("ux")
    if re.search(r"medical|patient|consultation|surgeon|clinic|privacy", combined_text):
        context_tags.append("luxury_medical")

    constraints_applied = [
        "no outcome guarantees",
        "no diagnosis",
        "privacy-first",
    ]

    return TaskHistoryEntry(
        task_id=j.get("task_id", ""),
        intent=_truncate(j.get("intent", ""), 300),
        summary="; ".join(summary_parts),
        skills_used=skill_ids,
        subagents_used=subagent_names,
        context_tags=context_tags,
        constraints_applied=constraints_applied,
        tool_calls_count=len(tool_calls),
        success=fail == 0,
        timestamp=j.get("finished_at", _iso_now()),
        duration_seconds=j.get("duration_seconds", 0),
        correlation_id=j.get("correlation_id", ""),
        compliance_class=j.get("compliance_class", "standard"),
    )


# ---------------------------------------------------------------------------
# 8. Security & Compliance Enforcement
# ---------------------------------------------------------------------------

# --- PII Scrubbing ---

# Patterns for common PII types (emails, phone numbers, SSN-like, credit cards,
# and medical-context identifiers used in clinic workflows)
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
    # Date of birth labels
    (r"(?i)\b(?:dob|date of birth)\s*[:=]?\s*(?:\d{4}-\d{2}-\d{2}|\d{2}[/-]\d{2}[/-]\d{4})\b", "[DOB_REDACTED]"),
    # Medical record / insurance / diagnosis labels
    (r"(?i)\b(?:medical record(?: number)?|mrn|insurance(?:[_\s-]?(?:id|number))|policy(?: number)?|member id|diagnosis)\s*[:=]\s*[^\n;,]{3,}", "[MEDICAL_CONTEXT_REDACTED]"),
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


ComplianceGuard = TieredComplianceGuard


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
# Vector store builder
# ---------------------------------------------------------------------------

def build_vector_store(base_path: Path, persist_dir: Path) -> Any:
    _require_langchain_runtime()
    return incremental_build_vector_store(
        base_path=base_path,
        persist_dir=persist_dir,
        chroma_cls=Chroma,
        text_splitter_cls=RecursiveCharacterTextSplitter,
        logger=logger,
    )


def _query_vector_store(vectorstore: Any, query: str, *, limit: int = 4) -> str:
    """Return relevant codebase snippets for a natural-language query."""
    return incremental_query_vector_store(vectorstore, query, limit=limit)


class _ModernAgentAdapter:
    """Provide the legacy agent.run(prompt) contract on top of create_agent()."""

    def __init__(self, graph: Any) -> None:
        self._graph = graph

    def run(self, prompt: str) -> str:
        result = self._graph.invoke({"messages": [{"role": "user", "content": prompt}]})
        if isinstance(result, dict):
            messages = result.get("messages")
            if isinstance(messages, list) and messages:
                last_message = messages[-1]
                content = getattr(last_message, "content", None)
                if isinstance(content, str):
                    return content
                if isinstance(content, list):
                    parts = [
                        item.get("text", "")
                        for item in content
                        if isinstance(item, dict) and item.get("type") == "text"
                    ]
                    if parts:
                        return "\n".join(part for part in parts if part)
            output = result.get("output")
            if isinstance(output, str):
                return output
        return str(result)


class _LocalOrchestratorAgent:
    """Standalone fallback that keeps orchestration local and deterministic."""

    def __init__(
        self,
        *,
        knowledge_base_query: Callable[[str], str],
        delegate_handler: Callable[[str], str],
        skill_select_handler: Callable[[str], str],
        history_handler: Callable[[str], str],
        validate_handler: Callable[[Path], str],
        sandbox: Path,
    ) -> None:
        self._knowledge_base_query = knowledge_base_query
        self._delegate_handler = delegate_handler
        self._skill_select_handler = skill_select_handler
        self._history_handler = history_handler
        self._validate_handler = validate_handler
        self._sandbox = sandbox

    def run(self, prompt: str) -> str:
        intent = _extract_prompt_intent(prompt)
        lowered_intent = intent.lower()
        sections = [
            "## Runtime",
            (
                "AMC standalone orchestration is running in local deterministic mode. "
                "This path does not call OpenAI and does not directly reuse the VS Code "
                "Copilot or KiloCode extension sessions; it preserves local routing, "
                "delegation, retrieval, and compliance behavior inside Python."
            ),
            "",
            "## Intent",
            intent,
            "",
            "## Skill Routing",
            self._skill_select_handler(intent),
            "",
            "## Sub-Agent Delegation",
            self._delegate_handler(intent),
            "",
            "## Codebase Context",
            self._knowledge_base_query(intent),
        ]

        history_report = self._history_handler(intent)
        if history_report != "No relevant past tasks found.":
            sections.extend(["", "## Related History", history_report])

        if any(keyword in lowered_intent for keyword in ("validate", "typecheck", "lint", "build", "test")):
            sections.extend(["", "## Validation", self._validate_handler(self._sandbox)])

        return "\n".join(sections)


# ---------------------------------------------------------------------------
# Agent builder — wires secure tools + skill registry + orchestration
# ---------------------------------------------------------------------------

def make_amc_agent(
    vectorstore: Any,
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
    runtime_provider = _resolve_standalone_runtime_provider()

    def knowledge_base_query(query: str) -> str:
        return _query_vector_store(vectorstore, query)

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
        assignments = assign_sub_agents(
            skills, subagent_registry,
            skill_risk_map=skill_registry.risk_map(),
        )
        if not assignments:
            return "No available sub-agents for the matched skills."

        for agent_entry, work in assignments:
            safe_delegate(agent_entry.name, work, registry=subagent_registry)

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

    def _deserialize_tool_report(raw_report: str) -> Dict[str, Any]:
        try:
            parsed = json.loads(raw_report)
        except json.JSONDecodeError:
            return {"raw_output": raw_report}
        if isinstance(parsed, dict):
            return parsed
        return {"value": parsed}

    def _run_engine_stack(
        engine_calls: List[Tuple[str, Callable[[str], str]]],
        target: str,
    ) -> Dict[str, Any]:
        reports: Dict[str, Any] = {}
        for engine_name, handler in engine_calls:
            started = time.monotonic()
            parsed = _deserialize_tool_report(handler(target))
            parsed["elapsed_seconds"] = round(time.monotonic() - started, 3)
            reports[engine_name] = parsed
        return reports

    def _build_phase_result(
        phase: PipelinePhase,
        systems: List[str],
        details: Dict[str, Any],
        elapsed_seconds: float,
        *,
        status: str = "completed",
    ) -> PipelinePhaseResult:
        return PipelinePhaseResult(
            phase=phase.value,
            status=status,
            systems=systems,
            details=details,
            elapsed_seconds=round(elapsed_seconds, 3),
        )

    def _run_specialized_engine(
        *,
        engine_name: str,
        target: str,
        skills: List[Tuple[str, float]],
        base_report: Dict[str, Any],
        schema_example: Dict[str, Any],
        unavailable_message: str,
    ) -> str:
        cid = _get_correlation_id()
        logger.info("[%s] %s invoked for target: %s", cid, engine_name, target)

        oplog = _get_current_oplog()
        if oplog is not None:
            oplog.record_skills(skills)

        assignments = assign_sub_agents(skills, subagent_registry)
        if not assignments:
            return json.dumps({"error": unavailable_message}, indent=2)

        for agent_entry, work in assignments:
            safe_delegate(agent_entry.name, work, registry=subagent_registry)

        results = orchestrator.parallelize(assignments)
        report = dict(base_report)
        report["sub_agent_results"] = [
            {
                "agent": r.agent_name,
                "task": r.task_id,
                "success": r.success,
                "elapsed_seconds": r.elapsed_seconds,
                "retries": r.retries,
            }
            for r in results
        ]
        validated = validate_engine_output(engine_name, clone_schema(schema_example), report)
        return json.dumps(validated, indent=2)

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

        for agent_entry, work in assignments:
            safe_delegate(agent_entry.name, work, registry=subagent_registry)

        results = orchestrator.parallelize(assignments)

        report: Dict[str, Any] = {
            "page": page_path,
            "primary_intent": "commercial_local",
            "target_keyword_clusters": [],
            "missing_semantic_entities": [],
            "content_optimization_score": 0,
            "internal_links_added": 0,
            "internal_links_suggested": 0,
            "schema_applied": [],
            "serp_feature_opportunities": [],
            "competitor_gap_topics": [],
            "medical_authority_gaps": [],
            "local_seo_actions": [],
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
        validated = validate_engine_output("SEOEngine", clone_schema(_SEO_OUTPUT_SCHEMA), report)
        return json.dumps(validated, indent=2)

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

        for agent_entry, work in assignments:
            safe_delegate(agent_entry.name, work, registry=subagent_registry)

        results = orchestrator.parallelize(assignments)

        report: Dict[str, Any] = {
            "url": url_path,
            "performance_score": 0,
            "core_web_vitals_assessment": {
                "LCP": {"value": "", "status": "Pending"},
                "CLS": {"value": "", "status": "Pending"},
                "INP": {"value": "", "status": "Pending"},
                "TTFB": {"value": "", "status": "Pending"},
            },
            "optimizations_applied": [],
            "estimated_savings": {
                "total_byte_savings": "",
                "potential_lcp_improvement": "",
            },
            "experience_guardrails": {
                "hero_glass_panel_filter": "",
                "intro_panel_filter": "",
                "motion_fallback": "",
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
        validated = validate_engine_output("CWVOptimizer", clone_schema(_CWV_OUTPUT_SCHEMA), report)
        return json.dumps(validated, indent=2)

    # --- 11. UX Polish & Microinteraction Engine handler ---

    def _ux_polish_engine_handler(surface_path: str) -> str:
        ux_skills: List[Tuple[str, float]] = [
            ("microinteraction_refinement", 1.0),
            ("visual_rhythm_audit", 1.0),
            ("cta_clarity_optimization", 1.0),
            ("accessibility_polish", 1.0),
        ]
        report = dict(_UX_POLISH_OUTPUT_SCHEMA)
        report["surface"] = surface_path
        return _run_specialized_engine(
            engine_name="UX Polish Engine",
            target=surface_path,
            skills=ux_skills,
            base_report=report,
            schema_example=_UX_POLISH_OUTPUT_SCHEMA,
            unavailable_message="No available UX polish sub-agents",
        )

    # --- 12. Conversion Rate Optimization System handler ---

    def _cro_system_handler(surface_path: str) -> str:
        cro_skills: List[Tuple[str, float]] = [
            ("behavior_analysis", 1.0),
            ("conversion_copy_optimization", 1.0),
            ("funnel_architecture", 1.0),
            ("experiment_design", 1.0),
        ]
        report = dict(_CRO_OUTPUT_SCHEMA)
        report["surface"] = surface_path
        return _run_specialized_engine(
            engine_name="CRO System",
            target=surface_path,
            skills=cro_skills,
            base_report=report,
            schema_example=_CRO_OUTPUT_SCHEMA,
            unavailable_message="No available CRO sub-agents",
        )

    # --- 13. Content Quality & E-E-A-T Engine handler ---

    def _eeat_engine_handler(content_scope: str) -> str:
        eeat_skills: List[Tuple[str, float]] = [
            ("author_credibility_audit", 1.0),
            ("topical_authority_analysis", 1.0),
            ("content_depth_analysis", 1.0),
            ("trust_signal_review", 1.0),
        ]
        report = dict(_EEAT_OUTPUT_SCHEMA)
        report["content_scope"] = content_scope
        return _run_specialized_engine(
            engine_name="Content Quality & E-E-A-T Engine",
            target=content_scope,
            skills=eeat_skills,
            base_report=report,
            schema_example=_EEAT_OUTPUT_SCHEMA,
            unavailable_message="No available E-E-A-T sub-agents",
        )

    # --- 14. Structured Data & Rich Snippet Engine handler ---

    def _structured_data_engine_handler(page_path: str) -> str:
        """
        Orchestrate Structured Data & Rich Snippet Engine sub-agents
        for *page_path*.

        Dispatches work to StructuredDataGenerator, SchemaValidator,
        OpenGraphBuilder, and EntityExtractor in parallel.
        Returns a structured JSON report following _STRUCTURED_DATA_OUTPUT_SCHEMA.
        """
        structured_data_skills: List[Tuple[str, float]] = [
            ("json_ld_generation", 1.0),
            ("schema_validation", 1.0),
            ("opengraph_generation", 1.0),
            ("entity_extraction", 1.0),
        ]
        report = dict(_STRUCTURED_DATA_OUTPUT_SCHEMA)
        report["page"] = page_path
        return _run_specialized_engine(
            engine_name="Structured Data & Rich Snippet Engine",
            target=page_path,
            skills=structured_data_skills,
            base_report=report,
            schema_example=_STRUCTURED_DATA_OUTPUT_SCHEMA,
            unavailable_message="No available Structured Data sub-agents",
        )

    # --- 15. Internal Linking Graph Optimizer handler ---

    def _internal_linking_handler(scope: str) -> str:
        """
        Orchestrate Internal Linking Graph Optimizer sub-agents
        for *scope* (site-wide or a specific section).

        Dispatches work to TopicClusterModeler, LinkEquityCalculator,
        AnchorTextGenerator, and OrphanPageDetector in parallel.
        Returns a structured JSON report following _INTERNAL_LINKING_OUTPUT_SCHEMA.
        """
        linking_skills: List[Tuple[str, float]] = [
            ("topic_cluster_modeling", 1.0),
            ("link_equity_calculation", 1.0),
            ("anchor_text_generation", 1.0),
            ("orphan_page_detection", 1.0),
        ]
        report = dict(_INTERNAL_LINKING_OUTPUT_SCHEMA)
        report["scope"] = scope
        return _run_specialized_engine(
            engine_name="Internal Linking Graph Optimizer",
            target=scope,
            skills=linking_skills,
            base_report=report,
            schema_example=_INTERNAL_LINKING_OUTPUT_SCHEMA,
            unavailable_message="No available Internal Linking sub-agents",
        )

    # --- 16. Visual & Brand Consistency Engine handler ---

    def _brand_consistency_handler(scope: str) -> str:
        """
        Orchestrate Visual & Brand Consistency Engine sub-agents
        for *scope* (a component, page, or site-wide).

        Dispatches work to ColourTokenAuditor, TypographyAuditor,
        SpacingGridAuditor, IconStyleAuditor, GradientComplianceAuditor,
        and AnimationComplianceAuditor in parallel.
        Returns a structured JSON report following _BRAND_CONSISTENCY_OUTPUT_SCHEMA.
        """
        brand_skills: List[Tuple[str, float]] = [
            ("colour_token_audit", 1.0),
            ("typography_hierarchy_audit", 1.0),
            ("spacing_grid_audit", 1.0),
            ("icon_style_audit", 1.0),
            ("gradient_token_audit", 1.0),
            ("animation_token_audit", 1.0),
        ]
        report = dict(_BRAND_CONSISTENCY_OUTPUT_SCHEMA)
        report["scope"] = scope
        return _run_specialized_engine(
            engine_name="Visual & Brand Consistency Engine",
            target=scope,
            skills=brand_skills,
            base_report=report,
            schema_example=_BRAND_CONSISTENCY_OUTPUT_SCHEMA,
            unavailable_message="No available Brand Consistency sub-agents",
        )

    # --- 17. Accessibility Enforcement Engine handler ---

    def _accessibility_enforcement_handler(scope: str) -> str:
        accessibility_skills: List[Tuple[str, float]] = [
            ("contrast_ratio_validation", 1.0),
            ("keyboard_navigation_audit", 1.0),
            ("screen_reader_semantics", 1.0),
            ("aria_correctness_validation", 1.0),
        ]
        report = dict(_ACCESSIBILITY_ENFORCEMENT_OUTPUT_SCHEMA)
        report["scope"] = scope
        return _run_specialized_engine(
            engine_name="Accessibility Enforcement Engine",
            target=scope,
            skills=accessibility_skills,
            base_report=report,
            schema_example=_ACCESSIBILITY_ENFORCEMENT_OUTPUT_SCHEMA,
            unavailable_message="No available accessibility enforcement sub-agents",
        )

    # --- 18. Analytics & Feedback Intelligence Layer handler ---

    def _analytics_feedback_intelligence_handler(scope: str) -> str:
        analytics_skills: List[Tuple[str, float]] = [
            ("heatmap_analysis", 1.0),
            ("scroll_tracking_analysis", 1.0),
            ("session_replay_analysis", 1.0),
            ("dropoff_detection", 1.0),
            ("insight_generation", 1.0),
        ]
        report = dict(_ANALYTICS_FEEDBACK_OUTPUT_SCHEMA)
        report["scope"] = scope
        return _run_specialized_engine(
            engine_name="Analytics & Feedback Intelligence Layer",
            target=scope,
            skills=analytics_skills,
            base_report=report,
            schema_example=_ANALYTICS_FEEDBACK_OUTPUT_SCHEMA,
            unavailable_message="No available analytics intelligence sub-agents",
        )

    # --- 19. Deployment & Release Intelligence System handler ---

    def _deployment_release_intelligence_handler(release_scope: str) -> str:
        deployment_skills: List[Tuple[str, float]] = [
            ("canary_release_management", 1.0),
            ("rollback_automation", 1.0),
            ("feature_flag_orchestration", 1.0),
            ("performance_regression_alerting", 1.0),
        ]
        report = dict(_DEPLOYMENT_RELEASE_OUTPUT_SCHEMA)
        report["release_scope"] = release_scope
        return _run_specialized_engine(
            engine_name="Deployment & Release Intelligence System",
            target=release_scope,
            skills=deployment_skills,
            base_report=report,
            schema_example=_DEPLOYMENT_RELEASE_OUTPUT_SCHEMA,
            unavailable_message="No available deployment intelligence sub-agents",
        )

    # --- 20. Reputation & Trust Signal Engine handler ---

    def _reputation_trust_signal_handler(scope: str) -> str:
        trust_skills: List[Tuple[str, float]] = [
            ("testimonial_formatting", 1.0),
            ("trust_badge_placement", 1.0),
            ("social_proof_optimization", 1.0),
            ("review_schema_markup", 1.0),
        ]
        report = dict(_REPUTATION_TRUST_SIGNAL_OUTPUT_SCHEMA)
        report["scope"] = scope
        return _run_specialized_engine(
            engine_name="Reputation & Trust Signal Engine",
            target=scope,
            skills=trust_skills,
            base_report=report,
            schema_example=_REPUTATION_TRUST_SIGNAL_OUTPUT_SCHEMA,
            unavailable_message="No available reputation and trust sub-agents",
        )

    # --- 21. Final Polish Orchestrator handler ---

    def _final_polish_orchestrator_handler(scope: str) -> str:
        conductor_skills: List[Tuple[str, float]] = [
            ("final_polish_orchestration", 1.0),
        ]
        report = dict(_FINAL_POLISH_OUTPUT_SCHEMA)
        report["scope"] = scope
        coordinator_report = _deserialize_tool_report(
            _run_specialized_engine(
                engine_name="Final Polish Orchestrator",
                target=scope,
                skills=conductor_skills,
                base_report=report,
                schema_example=_FINAL_POLISH_OUTPUT_SCHEMA,
                unavailable_message="No available final polish orchestration sub-agents",
            )
        )

        engine_reports = _run_engine_stack(
            [
                ("UXPolishEngine", _ux_polish_engine_handler),
                ("SEOEngine", _seo_engine_handler),
                ("CROSystem", _cro_system_handler),
                ("BrandConsistencyEngine", _brand_consistency_handler),
            ],
            scope,
        )
        coordinator_report["coordinated_engines"] = list(engine_reports.keys())
        coordinator_report["engine_reports"] = engine_reports
        validated = validate_engine_output(
            "FinalPolishOrchestrator",
            clone_schema(_FINAL_POLISH_OUTPUT_SCHEMA),
            coordinator_report,
        )
        return json.dumps(validated, indent=2)

    def _maxed_out_pipeline_handler(target: str) -> str:
        pipeline_target = target.strip() or "site-wide"
        total_start = time.monotonic()
        phases: List[PipelinePhaseResult] = []

        analyze_start = time.monotonic()
        analyze_details = _run_engine_stack(
            [
                ("EEATEngine", _eeat_engine_handler),
                ("AccessibilityEnforcementEngine", _accessibility_enforcement_handler),
                ("AnalyticsFeedbackIntelligence", _analytics_feedback_intelligence_handler),
            ],
            pipeline_target,
        )
        phases.append(_build_phase_result(
            PipelinePhase.ANALYZE,
            ["EEATEngine", "AccessibilityEnforcementEngine", "AnalyticsFeedbackIntelligence"],
            analyze_details,
            time.monotonic() - analyze_start,
        ))

        prune_start = time.monotonic()
        prune_details = _run_engine_stack(
            [
                ("EEATEngine", _eeat_engine_handler),
                ("InternalLinkingOptimizer", _internal_linking_handler),
                ("ReputationTrustSignalEngine", _reputation_trust_signal_handler),
            ],
            pipeline_target,
        )
        phases.append(_build_phase_result(
            PipelinePhase.PRUNE,
            ["EEATEngine", "InternalLinkingOptimizer", "ReputationTrustSignalEngine"],
            prune_details,
            time.monotonic() - prune_start,
        ))

        upgrade_start = time.monotonic()
        upgrade_details = _run_engine_stack(
            [
                ("DeploymentReleaseIntelligence", _deployment_release_intelligence_handler),
                ("StructuredDataEngine", _structured_data_engine_handler),
                ("ReputationTrustSignalEngine", _reputation_trust_signal_handler),
            ],
            pipeline_target,
        )
        phases.append(_build_phase_result(
            PipelinePhase.UPGRADE,
            ["DeploymentReleaseIntelligence", "StructuredDataEngine", "ReputationTrustSignalEngine"],
            upgrade_details,
            time.monotonic() - upgrade_start,
        ))

        optimize_start = time.monotonic()
        optimize_details = _run_engine_stack(
            [
                ("CWVOptimizer", _cwv_optimizer_handler),
                ("CROSystem", _cro_system_handler),
                ("AnalyticsFeedbackIntelligence", _analytics_feedback_intelligence_handler),
            ],
            pipeline_target,
        )
        phases.append(_build_phase_result(
            PipelinePhase.OPTIMIZE,
            ["CWVOptimizer", "CROSystem", "AnalyticsFeedbackIntelligence"],
            optimize_details,
            time.monotonic() - optimize_start,
        ))

        validate_start = time.monotonic()
        validation_result = validate_codebase(sandbox)
        validate_details: Dict[str, Any] = {
            "ValidateCodebase": validation_result.to_dict(),
            "AccessibilityEnforcementEngine": _deserialize_tool_report(
                _accessibility_enforcement_handler(pipeline_target)
            ),
            "BrandConsistencyEngine": _deserialize_tool_report(
                _brand_consistency_handler(pipeline_target)
            ),
        }
        phases.append(_build_phase_result(
            PipelinePhase.VALIDATE,
            ["ValidateCodebase", "AccessibilityEnforcementEngine", "BrandConsistencyEngine"],
            validate_details,
            time.monotonic() - validate_start,
            status="passed" if validation_result.overall_passed else "failed",
        ))

        polish_start = time.monotonic()
        polish_details = {
            "FinalPolishOrchestrator": _deserialize_tool_report(
                _final_polish_orchestrator_handler(pipeline_target)
            ),
        }
        phases.append(_build_phase_result(
            PipelinePhase.POLISH,
            ["FinalPolishOrchestrator"],
            polish_details,
            time.monotonic() - polish_start,
        ))

        growth_start = time.monotonic()
        growth_details = _run_engine_stack(
            [
                ("SEOEngine", _seo_engine_handler),
                ("CROSystem", _cro_system_handler),
                ("AnalyticsFeedbackIntelligence", _analytics_feedback_intelligence_handler),
                ("StructuredDataEngine", _structured_data_engine_handler),
                ("InternalLinkingOptimizer", _internal_linking_handler),
                ("ReputationTrustSignalEngine", _reputation_trust_signal_handler),
            ],
            pipeline_target,
        )
        phases.append(_build_phase_result(
            PipelinePhase.GROWTH,
            [
                "SEOEngine",
                "CROSystem",
                "AnalyticsFeedbackIntelligence",
                "StructuredDataEngine",
                "InternalLinkingOptimizer",
                "ReputationTrustSignalEngine",
            ],
            growth_details,
            time.monotonic() - growth_start,
        ))

        pipeline_result = MaxedOutPipelineResult(
            target=pipeline_target,
            overall_status="passed" if validation_result.overall_passed else "attention_required",
            phases=phases,
            total_elapsed_seconds=round(time.monotonic() - total_start, 3),
        )
        return json.dumps(pipeline_result.to_dict(), indent=2)

    tools = [
        Tool(
            name="Copilot",
            func=knowledge_base_query,
            description="Core Copilot-style codebase assistant for reasoning and code analysis.",
        ),
        Tool(
            name="KiloCode",
            func=knowledge_base_query,
            description="KiloCode-compatible codebase assistant alias.",
        ),
        Tool(
            name="CodeQA",
            func=knowledge_base_query,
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
            func=knowledge_base_query,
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
                "given AMC page path. Input is the page path (e.g. '/zabiegi/rhinoplasty/szczecin'). "
                "Returns structured JSON with keyword clusters, medical authority gaps, "
                "local SEO actions, Schema.org recommendations, SERP feature opportunities, "
                "and competitor gap topics. "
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
                "Targets: LCP < 1.8s, CLS < 0.1, INP < 200ms, TTFB < 800ms, while preserving AMC DESIGN.md token fidelity. "
                "Sub-agents: CriticalRenderPathAnalyzer, AssetCompressor, "
                "LazyLoadController, CacheStrategyManager."
            ),
        ),
        Tool(
            name="UXPolishEngine",
            func=_ux_polish_engine_handler,
            description=(
                "UX Polish & Microinteraction Engine — refine premium interaction "
                "quality, spacing, typography, CTA clarity, and accessibility for "
                "a given page or surface path. Input is a route or component path. "
                "Returns structured JSON with rhythm issues, CTA refinements, token "
                "alignment against the DESIGN.md canonical token registry, with hero and intro components treated as implementation references, and accessibility polish actions. Sub-agents: MicrointeractionOptimizer, "
                "VisualRhythmAuditor, CTAInteractionDesigner, AccessibilityPolisher."
            ),
        ),
        Tool(
            name="CROSystem",
            func=_cro_system_handler,
            description=(
                "Conversion Rate Optimization System — analyze confidence drop-off, "
                "concierge-style consultation pathways, privacy-led CTA language, "
                "surgeon-trust positioning, and trust-led experiment hypotheses for a "
                "given page or flow path. Input is a route or flow label. Returns "
                "structured JSON with funnel findings, CTA recommendations, luxury "
                "positioning checks, and experiment ideas. Sub-agents: BehaviorAnalyst, "
                "LuxuryCopyStrategist, PatientJourneyArchitect, ConversionExperimentDesigner."
            ),
        ),
        Tool(
            name="EEATEngine",
            func=_eeat_engine_handler,
            description=(
                "Content Quality & E-E-A-T Engine — audit surgeon authority, patient "
                "experience depth, medical credibility, trust continuity, and premium "
                "content structure for a page, content type, or corpus scope. Returns "
                "structured JSON with author-signal findings, topical gaps, trust "
                "recommendations, medical-safety checks, and pruning flags. Sub-agents: SurgeonAuthorityValidator, "
                "PatientExperienceAuditor, MedicalAuthorityMapper, TrustSignalContinuityChecker."
            ),
        ),
        Tool(
            name="StructuredDataEngine",
            func=_structured_data_engine_handler,
            description=(
                "Structured Data & Rich Snippet Engine — automatically generate, "
                "validate, and inject JSON-LD markup for MedicalClinic, Physician, "
                "MedicalProcedure, FAQPage, BreadcrumbList, OpenGraph, Twitter Card, "
                "Review, and SpeakableSpecification surfaces. Parses content to identify "
                "entities and constructs medically appropriate schema.org markup. "
                "Includes OpenGraph fallback when structured data parsing fails. "
                "Input is a page path (e.g. '/zabiegi/liposukcja'). "
                "Sub-agents: StructuredDataGenerator, SchemaValidator, "
                "OpenGraphBuilder, EntityExtractor."
            ),
        ),
        Tool(
            name="InternalLinkingOptimizer",
            func=_internal_linking_handler,
            description=(
                "Internal Linking Graph Optimizer — constructs a dynamic topic cluster "
                "model, calculates PageRank-inspired link equity flow, suggests optimal "
                "internal links with varied anchor text, detects orphaned pages, and "
                "generates hub-and-spoke architecture reports for procedures, physicians, "
                "locations, pricing, and recovery surfaces. Prioritises deep links "
                "over homepage links. Input is a scope label (e.g. 'site-wide' or "
                "'/zabiegi'). Sub-agents: TopicClusterModeler, LinkEquityCalculator, "
                "AnchorTextGenerator, OrphanPageDetector."
            ),
        ),
        Tool(
            name="BrandConsistencyEngine",
            func=_brand_consistency_handler,
            description=(
                "Visual & Brand Consistency Engine — audits generated or managed assets "
                "against the AMC design system token library. Checks the canonical "
                "DESIGN.md token registry, using FuturisticHeroPanel and IntroGlassPanel as implementation references, "
                "WCAG AAA contrast, typographic hierarchy, 4px/8px spacing grid, "
                "border-radius tokens, icon library consistency, gradient fidelity, "
                "animation tokens, and GlassPanel layer integrity. Flags deviations and "
                "suggests corrections or auto-applies brand presets. "
                "Input is a scope identifier (e.g. 'site-wide' or '/components/hero'). "
                "Sub-agents: ColourTokenAuditor, TypographyAuditor, SpacingGridAuditor, "
                "IconStyleAuditor, GradientComplianceAuditor, AnimationComplianceAuditor."
            ),
        ),
        Tool(
            name="AccessibilityEnforcementEngine",
            func=_accessibility_enforcement_handler,
            description=(
                "Accessibility Enforcement Engine — strictly validate WCAG AAA readiness "
                "for contrast ratios, keyboard navigation, screen-reader semantics, and "
                "ARIA correctness across consultation, trust, consent, and pricing "
                "surfaces. Input is a route, component path, or scope label. Returns "
                "structured JSON with remediation priorities and accessibility findings. "
                "Sub-agents: ContrastRatioAuditor, KeyboardNavigationAuditor, "
                "ScreenReaderSemanticAnalyzer, AriaComplianceChecker."
            ),
        ),
        Tool(
            name="AnalyticsFeedbackIntelligence",
            func=_analytics_feedback_intelligence_handler,
            description=(
                "Analytics & Feedback Intelligence Layer — synthesize heatmaps, scroll "
                "tracking, session replay, and drop-off detection into prioritized, "
                "privacy-safe insights for consultation, trust, and content journeys. "
                "Input is a route, funnel, or scope label. Sub-agents: HeatmapAnalyst, "
                "ScrollBehaviorTracker, SessionReplayAnalyst, DropoffDetector, "
                "InsightGenerator."
            ),
        ),
        Tool(
            name="DeploymentReleaseIntelligence",
            func=_deployment_release_intelligence_handler,
            description=(
                "Deployment & Release Intelligence System — plan canary releases, rollback "
                "automation, feature flag guardrails, and performance regression alerts for "
                "a release scope while protecting consultation, accessibility, and trust "
                "surfaces. Input is a release label or target surface. Sub-agents: "
                "CanaryReleaseManager, RollbackDirector, FeatureFlagOrchestrator, "
                "PerformanceRegressionSentinel."
            ),
        ),
        Tool(
            name="ReputationTrustSignalEngine",
            func=_reputation_trust_signal_handler,
            description=(
                "Reputation & Trust Signal Engine — optimize testimonials formatting, trust "
                "badge placement, social proof hierarchy, and review schema markup for a "
                "given surface while preserving verified, medically safe credibility. "
                "Input is a route, component path, or scope label. Sub-agents: "
                "TestimonialFormatter, TrustBadgeStrategist, SocialProofOptimizer, "
                "ReviewSchemaManager."
            ),
        ),
        Tool(
            name="FinalPolishOrchestrator",
            func=_final_polish_orchestrator_handler,
            description=(
                "Final Polish Orchestrator — run the post-validation premium finish layer "
                "that coordinates UXPolishEngine, SEOEngine, CROSystem, "
                "BrandConsistencyEngine, AccessibilityEnforcementEngine, and "
                "ReputationTrustSignalEngine into one structured report with safety-first "
                "tie-breaking. Input is a route, component, or scope label."
            ),
        ),
        Tool(
            name="MaxedOutPipeline",
            func=_maxed_out_pipeline_handler,
            description=(
                "Run the AMC seven-phase maxed-out pipeline in strict order: Analyze, "
                "Prune, Upgrade, Optimize, Validate, Polish, Growth. Input is a scope "
                "label such as 'site-wide' or '/homepage'. Returns structured JSON with "
                "per-phase system outputs and overall validation status."
            ),
        ),
    ]

    if runtime_provider == "local":
        return _LocalOrchestratorAgent(
            knowledge_base_query=knowledge_base_query,
            delegate_handler=_delegate_handler,
            skill_select_handler=_skill_select_handler,
            history_handler=_history_handler,
            validate_handler=_validate_handler,
            sandbox=sandbox,
        )

    openai_key = os.environ.get("OPENAI_API_KEY")
    if not openai_key:
        raise RuntimeError(
            "AMC_STANDALONE_LLM_PROVIDER=openai requires OPENAI_API_KEY. "
            "Use the default local provider to run the standalone orchestrator "
            "without external model credentials."
        )

    if _LANGCHAIN_RUNTIME_PROFILE == "modern":
        graph = create_agent(
            model="openai:gpt-4o",
            tools=tools,
            system_prompt=(
                "You are the AMC standalone orchestrator. Use available tools when they "
                "improve accuracy, preserve medical-safety constraints, and keep outputs "
                "structured and concise."
            ),
            debug=not _is_quiet_mode(),
            name="AMCStandaloneRuntime",
        )
        return _ModernAgentAdapter(graph)

    llm = LegacyChatOpenAI(model_name="gpt-4o", temperature=0)
    return initialize_agent(
        tools,
        llm,
        agent=AgentType.ZERO_SHOT_REACT_DESCRIPTION,
        verbose=not _is_quiet_mode(),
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
    tools: Optional[List[Any]] = None,
    compliance: Optional[ComplianceGuard] = None,
    task_history: Optional[TaskHistory] = None,
    compliance_class: str = "standard",
) -> str:
    agent_tag = "Copilot" if copilot_mode else "AMC"
    cid = uuid.uuid4().hex[:12]
    set_correlation_id(cid)

    task_id = f"{agent_tag.lower()}_{cid}"
    resolved_compliance_class = (
        compliance.compliance_class if compliance is not None else compliance_class
    )
    oplog = OperationLog(
        task_id=task_id,
        intent=task_description,
        compliance_class=resolved_compliance_class,
    )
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
            "amc_security", "amc_performance", "ux_polish",
            "cro_system", "eeat_engine",
            "structured_data", "internal_linking", "brand_consistency",
            "accessibility_enforcement", "analytics_feedback_intelligence",
            "deployment_release_intelligence", "reputation_trust_signal",
            "final_polish_orchestration",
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
            "safety_validator", "task_management", "cro_system",
            "eeat_engine", "reputation_trust_signal",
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
            "amc_design", "design_system", "ui_figma_pipeline", "ux_polish",
            "brand_consistency", "accessibility_enforcement",
            "reputation_trust_signal", "final_polish_orchestration",
        ],
        max_concurrent=4,
    ))
    registry.register(SubAgentEntry(
        name="MedicalAgent",
        capabilities=[
            "amc_medical", "faq_generator", "safety_validator", "eeat_engine",
            "reputation_trust_signal",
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
            "analytics_feedback_intelligence", "deployment_release_intelligence",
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
        capabilities=[
            "code_analysis", "seo_optimization", "eeat_engine",
            "reputation_trust_signal",
        ],
        max_concurrent=4,
    ))
    registry.register(SubAgentEntry(
        name="RAGKnowledgeAgent",
        capabilities=["code_analysis", "task_management"],
        max_concurrent=2,
    ))
    registry.register(SubAgentEntry(
        name="ReviewerAgent",
        capabilities=[
            "safety_validator", "security_audit", "code_analysis",
            "accessibility_enforcement", "reputation_trust_signal",
            "final_polish_orchestration",
        ],
        max_concurrent=2,
    ))
    registry.register(SubAgentEntry(
        name="MemoryAgent",
        capabilities=["task_management", "code_analysis"],
        max_concurrent=2,
    ))
    registry.register(SubAgentEntry(
        name="MonitorAgent",
        capabilities=[
            "performance_optimization", "task_management",
            "analytics_feedback_intelligence", "deployment_release_intelligence",
        ],
        max_concurrent=2,
    ))

    # --- 9. SEO Intelligence Engine sub-agents ---
    registry.register(SubAgentEntry(
        name="KeywordStrategist",
        capabilities=[
            "seo_optimization", "keyword_clustering", "intent_mapping",
            "serp_analysis", "competitor_gap_analysis", "medical_local_seo",
            "procedure_location_seo",
        ],
        max_concurrent=4,
    ))
    registry.register(SubAgentEntry(
        name="ContentOptimizer",
        capabilities=[
            "seo_optimization", "content_optimization", "entity_enrichment",
            "semantic_html", "schema_injection", "structured_data",
            "physician_schema", "medical_eeat_alignment",
        ],
        max_concurrent=4,
    ))
    registry.register(SubAgentEntry(
        name="TechnicalSEOAuditor",
        capabilities=[
            "seo_optimization", "technical_seo_audit", "crawl_budget_management",
            "internal_linking", "programmatic_seo", "speakable_markup",
            "medical_serp_compliance",
        ],
        max_concurrent=4,
    ))
    registry.register(SubAgentEntry(
        name="BacklinkAnalyst",
        capabilities=[
            "seo_optimization", "backlink_analysis", "competitor_gap_analysis",
            "link_equity_mapping", "authority_gap_analysis",
        ],
        max_concurrent=4,
    ))

    # --- 10. Core Web Vitals & Performance Optimizer sub-agents ---
    registry.register(SubAgentEntry(
        name="CriticalRenderPathAnalyzer",
        capabilities=[
            "performance_optimization", "critical_css", "render_path_analysis",
            "javascript_deferral", "code_splitting", "hero_glass_budgeting",
            "threejs_deferral",
        ],
        max_concurrent=4,
    ))
    registry.register(SubAgentEntry(
        name="AssetCompressor",
        capabilities=[
            "performance_optimization", "image_optimization", "webp_avif_conversion",
            "cdn_configuration", "font_optimization", "editorial_font_preload",
        ],
        max_concurrent=4,
    ))
    registry.register(SubAgentEntry(
        name="LazyLoadController",
        capabilities=[
            "performance_optimization", "lazy_loading", "priority_hints",
            "layout_shift_prevention", "responsive_images", "cta_container_stability",
        ],
        max_concurrent=4,
    ))
    registry.register(SubAgentEntry(
        name="CacheStrategyManager",
        capabilities=[
            "performance_optimization", "cache_control", "service_worker",
            "preconnect", "resource_preloading", "trust_surface_caching",
        ],
        max_concurrent=4,
    ))

    # --- 11. UX Polish & Microinteraction Engine sub-agents ---
    registry.register(SubAgentEntry(
        name="MicrointeractionOptimizer",
        capabilities=[
            "ux_polish", "microinteraction_refinement", "transition_tuning",
            "loading_sequence_polish", "glass_panel_polish",
        ],
        max_concurrent=4,
    ))
    registry.register(SubAgentEntry(
        name="VisualRhythmAuditor",
        capabilities=[
            "ux_polish", "visual_rhythm_audit", "spacing_consistency",
            "hierarchy_refinement", "luxury_spacing_rhythm",
        ],
        max_concurrent=4,
    ))
    registry.register(SubAgentEntry(
        name="CTAInteractionDesigner",
        capabilities=[
            "ux_polish", "cta_clarity_optimization", "cta_prominence",
            "interaction_affordance", "privacy_led_cta",
        ],
        max_concurrent=4,
    ))
    registry.register(SubAgentEntry(
        name="AccessibilityPolisher",
        capabilities=[
            "ux_polish", "accessibility_polish", "wcag_aaa_refinement",
            "focus_state_tuning", "reduced_motion_parity",
        ],
        max_concurrent=4,
    ))

    # --- 12. Conversion Rate Optimization System sub-agents ---
    registry.register(SubAgentEntry(
        name="BehaviorAnalyst",
        capabilities=[
            "cro_system", "behavior_analysis", "dropoff_analysis",
            "engagement_signal_review",
        ],
        max_concurrent=4,
    ))
    registry.register(SubAgentEntry(
        name="LuxuryCopyStrategist",
        capabilities=[
            "cro_system", "luxury_medical_copy", "concierge_cta_strategy",
            "privacy_led_messaging",
        ],
        max_concurrent=4,
    ))
    registry.register(SubAgentEntry(
        name="PatientJourneyArchitect",
        capabilities=[
            "cro_system", "patient_journey_design", "consultation_pathway_clarity",
            "friction_reduction",
        ],
        max_concurrent=4,
    ))
    registry.register(SubAgentEntry(
        name="ConversionExperimentDesigner",
        capabilities=[
            "cro_system", "trust_led_experiment_design", "cro_hypothesis_design",
            "message_variant_testing",
        ],
        max_concurrent=4,
    ))

    # --- 13. Content Quality & E-E-A-T Engine sub-agents ---
    registry.register(SubAgentEntry(
        name="SurgeonAuthorityValidator",
        capabilities=[
            "eeat_engine", "surgeon_credential_audit", "authority_signals",
            "medical_recognition_review",
        ],
        max_concurrent=4,
    ))
    registry.register(SubAgentEntry(
        name="PatientExperienceAuditor",
        capabilities=[
            "eeat_engine", "patient_experience_depth", "recovery_expectation_review",
            "content_quality_audit",
        ],
        max_concurrent=4,
    ))
    registry.register(SubAgentEntry(
        name="MedicalAuthorityMapper",
        capabilities=[
            "eeat_engine", "medical_authority_analysis", "evidence_gap_analysis",
            "authority_mapping",
        ],
        max_concurrent=4,
    ))
    registry.register(SubAgentEntry(
        name="TrustSignalContinuityChecker",
        capabilities=[
            "eeat_engine", "trust_signal_continuity", "commoditized_content_detection",
            "premium_signal_integrity",
        ],
        max_concurrent=4,
    ))

    # --- 14. Structured Data & Rich Snippet Engine sub-agents ---
    registry.register(SubAgentEntry(
        name="StructuredDataGenerator",
        capabilities=[
            "structured_data", "json_ld_generation", "schema_org",
            "faq_schema", "breadcrumb_schema", "product_schema",
            "review_schema", "medical_web_page_schema",
        ],
        max_concurrent=4,
    ))
    registry.register(SubAgentEntry(
        name="SchemaValidator",
        capabilities=[
            "structured_data", "schema_validation", "rich_results_test",
            "json_ld_validation",
        ],
        max_concurrent=4,
    ))
    registry.register(SubAgentEntry(
        name="OpenGraphBuilder",
        capabilities=[
            "structured_data", "opengraph_generation", "twitter_card_generation",
            "social_meta_tags",
        ],
        max_concurrent=4,
    ))
    registry.register(SubAgentEntry(
        name="EntityExtractor",
        capabilities=[
            "structured_data", "entity_extraction", "content_parsing",
            "relationship_detection",
        ],
        max_concurrent=4,
    ))

    # --- 15. Internal Linking Graph Optimizer sub-agents ---
    registry.register(SubAgentEntry(
        name="TopicClusterModeler",
        capabilities=[
            "internal_linking", "topic_cluster_modeling", "pillar_page_identification",
            "hub_spoke_architecture",
        ],
        max_concurrent=4,
    ))
    registry.register(SubAgentEntry(
        name="LinkEquityCalculator",
        capabilities=[
            "internal_linking", "link_equity_calculation", "pagerank_analysis",
            "authority_distribution",
        ],
        max_concurrent=4,
    ))
    registry.register(SubAgentEntry(
        name="AnchorTextGenerator",
        capabilities=[
            "internal_linking", "anchor_text_generation", "semantic_linking",
            "contextual_link_insertion",
        ],
        max_concurrent=4,
    ))
    registry.register(SubAgentEntry(
        name="OrphanPageDetector",
        capabilities=[
            "internal_linking", "orphan_page_detection", "link_graph_analysis",
            "crawl_path_optimization",
        ],
        max_concurrent=4,
    ))

    # --- 16. Visual & Brand Consistency Engine sub-agents ---
    registry.register(SubAgentEntry(
        name="ColourTokenAuditor",
        capabilities=[
            "brand_consistency", "colour_token_audit", "contrast_validation",
            "wcag_aaa_contrast", "palette_compliance", "hero_intro_token_alignment",
        ],
        max_concurrent=4,
    ))
    registry.register(SubAgentEntry(
        name="TypographyAuditor",
        capabilities=[
            "brand_consistency", "typography_hierarchy_audit", "font_scale_check",
            "heading_order_validation",
        ],
        max_concurrent=4,
    ))
    registry.register(SubAgentEntry(
        name="SpacingGridAuditor",
        capabilities=[
            "brand_consistency", "spacing_grid_audit", "4px_8px_grid",
            "spacing_token_compliance",
        ],
        max_concurrent=4,
    ))
    registry.register(SubAgentEntry(
        name="IconStyleAuditor",
        capabilities=[
            "brand_consistency", "icon_style_audit", "icon_library_consistency",
            "line_weight_check",
        ],
        max_concurrent=4,
    ))
    registry.register(SubAgentEntry(
        name="GradientComplianceAuditor",
        capabilities=[
            "brand_consistency", "gradient_token_audit", "decorative_line_validation",
            "glass_gradient_compliance",
        ],
        max_concurrent=4,
    ))
    registry.register(SubAgentEntry(
        name="AnimationComplianceAuditor",
        capabilities=[
            "brand_consistency", "animation_token_audit", "hero_ease_validation",
            "glass_shimmer_timing_review",
        ],
        max_concurrent=4,
    ))

    # --- 17. Accessibility Enforcement Engine sub-agents ---
    registry.register(SubAgentEntry(
        name="ContrastRatioAuditor",
        capabilities=[
            "accessibility_enforcement", "contrast_ratio_validation",
            "wcag_aaa_contrast", "contrast_token_audit",
            "luxury_surface_state_contrast", "trust_signal_contrast_review",
        ],
        max_concurrent=4,
    ))
    registry.register(SubAgentEntry(
        name="KeyboardNavigationAuditor",
        capabilities=[
            "accessibility_enforcement", "keyboard_navigation_audit",
            "focus_order_validation", "tab_sequence_review",
            "consultation_funnel_keyboard_flow", "consent_modal_navigation",
        ],
        max_concurrent=4,
    ))
    registry.register(SubAgentEntry(
        name="ScreenReaderSemanticAnalyzer",
        capabilities=[
            "accessibility_enforcement", "screen_reader_semantics",
            "semantic_landmark_analysis", "screen_reader_announcement_review",
            "trust_landmark_review", "medical_content_name_review",
        ],
        max_concurrent=4,
    ))
    registry.register(SubAgentEntry(
        name="AriaComplianceChecker",
        capabilities=[
            "accessibility_enforcement", "aria_correctness_validation",
            "aria_pattern_audit", "accessible_name_validation",
            "accordion_disclosure_validation", "form_status_announcement_review",
        ],
        max_concurrent=4,
    ))

    # --- 18. Analytics & Feedback Intelligence Layer sub-agents ---
    registry.register(SubAgentEntry(
        name="HeatmapAnalyst",
        capabilities=[
            "analytics_feedback_intelligence", "heatmap_analysis",
            "attention_mapping", "interaction_density_analysis",
            "consent_aware_behavior_analysis", "consultation_surface_attention_mapping",
        ],
        max_concurrent=4,
    ))
    registry.register(SubAgentEntry(
        name="ScrollBehaviorTracker",
        capabilities=[
            "analytics_feedback_intelligence", "scroll_tracking_analysis",
            "scroll_depth_analysis", "engagement_curve_analysis",
            "trust_block_engagement_analysis", "consultation_journey_scroll_mapping",
        ],
        max_concurrent=4,
    ))
    registry.register(SubAgentEntry(
        name="SessionReplayAnalyst",
        capabilities=[
            "analytics_feedback_intelligence", "session_replay_analysis",
            "friction_replay_review", "rage_click_detection",
            "consent_safe_replay_triage", "high_intent_form_friction_review",
        ],
        max_concurrent=4,
    ))
    registry.register(SubAgentEntry(
        name="DropoffDetector",
        capabilities=[
            "analytics_feedback_intelligence", "dropoff_detection",
            "journey_abandonment_analysis", "form_exit_detection",
            "consultation_pathway_dropout_analysis", "pricing_section_exit_detection",
        ],
        max_concurrent=4,
    ))
    registry.register(SubAgentEntry(
        name="InsightGenerator",
        capabilities=[
            "analytics_feedback_intelligence", "insight_generation",
            "continuous_improvement_loop", "prioritized_growth_recommendations",
            "privacy_safe_signal_synthesis", "luxury_patient_journey_recommendations",
        ],
        max_concurrent=4,
    ))

    # --- 19. Deployment & Release Intelligence System sub-agents ---
    registry.register(SubAgentEntry(
        name="CanaryReleaseManager",
        capabilities=[
            "deployment_release_intelligence", "canary_release_management",
            "progressive_rollout", "release_segmentation",
            "consultation_flow_release_guardrails", "localized_market_rollout_planning",
        ],
        max_concurrent=4,
    ))
    registry.register(SubAgentEntry(
        name="RollbackDirector",
        capabilities=[
            "deployment_release_intelligence", "rollback_automation",
            "blast_radius_control", "release_recovery",
            "accessibility_release_gate", "trust_surface_failure_recovery",
        ],
        max_concurrent=4,
    ))
    registry.register(SubAgentEntry(
        name="FeatureFlagOrchestrator",
        capabilities=[
            "deployment_release_intelligence", "feature_flag_orchestration",
            "release_guardrails", "flag_lifecycle_management",
            "feature_flag_risk_segmentation", "experiment_reversibility_planning",
        ],
        max_concurrent=4,
    ))
    registry.register(SubAgentEntry(
        name="PerformanceRegressionSentinel",
        capabilities=[
            "deployment_release_intelligence", "performance_regression_alerting",
            "lighthouse_regression_monitoring", "slo_breach_detection",
            "consultation_funnel_regression_monitoring", "release_budget_enforcement",
        ],
        max_concurrent=4,
    ))

    # --- 20. Reputation & Trust Signal Engine sub-agents ---
    registry.register(SubAgentEntry(
        name="TestimonialFormatter",
        capabilities=[
            "reputation_trust_signal", "testimonial_formatting",
            "proof_excerpt_structuring", "medical_testimonial_safety",
            "outcome_claim_softening", "discreet_patient_proof_structuring",
        ],
        max_concurrent=4,
    ))
    registry.register(SubAgentEntry(
        name="TrustBadgeStrategist",
        capabilities=[
            "reputation_trust_signal", "trust_badge_placement",
            "credential_signal_placement", "assurance_hierarchy_design",
            "credential_badge_validation", "luxury_surface_trust_placement",
        ],
        max_concurrent=4,
    ))
    registry.register(SubAgentEntry(
        name="SocialProofOptimizer",
        capabilities=[
            "reputation_trust_signal", "social_proof_optimization",
            "review_highlight_selection", "credibility_signal_balancing",
            "medical_social_proof_safety", "discretion_preserving_proof_hierarchy",
        ],
        max_concurrent=4,
    ))
    registry.register(SubAgentEntry(
        name="ReviewSchemaManager",
        capabilities=[
            "reputation_trust_signal", "review_schema_markup",
            "aggregate_rating_schema", "testimonial_schema_governance",
            "medical_review_schema_governance", "credential_evidence_schema_alignment",
        ],
        max_concurrent=4,
    ))

    # --- 21. Final Polish Orchestrator sub-agents ---
    registry.register(SubAgentEntry(
        name="PremiumPolishConductor",
        capabilities=[
            "final_polish_orchestration", "polish_phase_coordination",
            "premium_finish_scoring", "cross_engine_refinement",
            "cross_system_tie_breaking", "luxury_medical_premium_finish",
        ],
        max_concurrent=2,
    ))


def main() -> None:
    parser = build_parser()
    args = parser.parse_args()

    _require_langchain_runtime()

    code_path = Path(args.workspace).expanduser().resolve()
    if not code_path.is_dir():
        raise SystemExit(f"Path does not exist or is not a directory: {code_path}")

    persist_dir = Path(args.persist_dir).expanduser().resolve()
    persist_dir.mkdir(parents=True, exist_ok=True)

    task_text = resolve_task_text(
        explicit_task=args.task,
        task_file=args.task_file,
        use_stdin=args.stdin,
    )

    runtime_provider = _resolve_standalone_runtime_provider()
    logger.info("Standalone runtime provider: %s", runtime_provider)
    if runtime_provider == "openai" and not os.environ.get("OPENAI_API_KEY"):
        raise SystemExit(
            "AMC_STANDALONE_LLM_PROVIDER=openai requires OPENAI_API_KEY. "
            "Omit the variable or set AMC_STANDALONE_LLM_PROVIDER=local to run "
            "the standalone orchestrator without external model credentials."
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
    skill_inventory = build_skill_inventory(skills_config.data)

    # Sub-agent registry & orchestrator
    subagent_registry = SubAgentRegistry()
    _register_default_subagents(subagent_registry)
    orchestrator = Orchestrator(max_parallel=4, max_retries=3)
    hook_status = inspect_eec_hook()
    orchestrator_inventory = discover_python_orchestrators(Path(__file__).parent)
    logger.info(
        "AMC mesh boot inventory: skills=%d embeddings=%d subagents=%d eec_hook_removed=%s hook_count=%d unexpected_orchestrators=%d",
        skill_inventory["total_skills"],
        skill_inventory["embeddings_populated"],
        subagent_registry.health()["total"],
        hook_status["eec_hook_removed"],
        hook_status["hook_count"],
        len(orchestrator_inventory["unexpected"]),
    )

    # Compliance guard (subsystem 8)
    compliance_guard = ComplianceGuard(args.compliance_class, logger=logger)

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
    health.register("runtime_inventory", lambda: {
        "skills": build_skill_inventory(skills_config.data),
        "eec_hook": inspect_eec_hook(),
        "orchestrators": discover_python_orchestrators(Path(__file__).parent),
    })

    logger.info("Health check: %s", json.dumps(health.check_all(), indent=2))

    try:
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

        output = run_amc_task(
            amc_agent, task_text,
            compliance=compliance_guard,
            task_history=task_hist,
            compliance_class=args.compliance_class,
        )

        print("=== AMC Task Output ===")
        print(output)
    finally:
        skills_config.stop()
        cmd_config.stop()


if __name__ == "__main__":
    main()
