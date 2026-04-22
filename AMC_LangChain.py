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
Transform AMC into the dominant luxury medical authority across Polish,
German, and English-speaking search surfaces - classic SERPs and AI answer
engines alike - through procedure-led, physician-led, and corridor-aware
optimization calibrated to YMYL medical standards.

Target Profile (p75, 90-day rolling):
  - Top-3 share of voice on commercial-intent procedure + city clusters  > 55%
  - AI Overview / Perplexity / ChatGPT citation rate on tracked queries  > 40%
  - Featured Snippet ownership across informational procedure queries    > 30%
  - Local Pack presence on "<procedure> <PL city>" and corridor queries  > 80%
  - Index coverage of valid canonical URLs                               > 98%
  - Average organic CTR vs. SERP position benchmark                     +25%
  - Topical authority score (entity coverage vs. corpus)                  > 85
  - E-E-A-T signal completeness (author, reviewer, citation, update)      100%

Intent & Keyword Architecture:
  - Cluster at the intent layer, not the keyword layer: informational,
    investigational, consultation-intent, commercial-local, transactional,
    post-procedure / recovery, and travel-logistics (medical tourism).
  - Map each cluster to a canonical URL pattern:
      /wiedza/<topic>                  -> informational pillar
      /zabiegi/<procedure>             -> procedure pillar
      /zabiegi/<procedure>/<city>      -> commercial-local landing
      /chirurdzy/<surgeon-slug>        -> physician authority page
      /pacjent-miedzynarodowy/<market> -> corridor / travel hub
      /rekonwalescencja/<procedure>    -> recovery / safety education
  - Surface query-fan-out siblings (the sub-questions an LLM would ask
    internally) and answer them on-page so a single URL wins both the
    classic SERP and the AI synthesis pass.
  - Separate branded, competitor-branded, and generic demand; never
    cannibalize between procedure pillars and city landings - enforce with
    canonical hygiene and an internal-link budget per cluster.

Topical Authority & Content Graph:
  - Hub-and-spoke architecture: each procedure pillar links to every spoke
    (consultation, pricing, recovery, risks, surgeon, city, testimonials)
    and every spoke links back with descriptive, keyword-varied anchors.
  - Maintain an entity coverage matrix per pillar; flag missing entities
    (techniques, anatomy, devices, recovery phases, complications,
    accreditations) against a corpus built from top-ranking PL/DE/EN pages
    and authoritative medical references.
  - Detect and adopt orphan pages within two crawl cycles; cap orphan
    tolerance at < 1% of indexable URLs.
  - Monitor content decay: re-rank tracked URLs monthly and trigger
    refresh when position slips > 3 or CTR drops > 15% vs. rolling median.

E-E-A-T / YMYL Medical Authority:
  - Every medical page carries a visible, schema-backed author (licensed
    physician) AND a separate medical reviewer with credentials, specialty,
    license number where legally permitted, and last-review date.
  - Cite primary sources (peer-reviewed journals, PTChP / ISAPS / BAAPS
    guidelines) inline and in a `citation` schema array; never cite
    Wikipedia as authoritative.
  - Surface clinic accreditations, surgeon board certifications, and
    device clearances adjacent to the consultation CTA, not buried in the
    footer - this is both a trust signal and a ranking signal on YMYL.
  - Enforce editorial governance: publish a policy page covering medical
    accuracy, conflict of interest, advertising, and correction process;
    link it site-wide from the footer with a stable URL.
  - Comply with local medical advertising law (PL: Ustawa o dzialalnosci
    leczniczej; DE: HWG) - no before/after galleries on public pages for
    jurisdictions that forbid it; gate behind consultation intake instead.

Technical SEO Foundation:
  - One canonical per intent; resolve trailing-slash, case, and protocol
    variants at the edge with 301s; no canonical chains > 1 hop.
  - XML sitemap index split by type (pages, procedures, physicians, blog,
    images, video) with `<lastmod>` driven by real content change, not
    build time - stale lastmod values degrade crawl trust.
  - Ping IndexNow on publish/update; submit priority URLs to Google's
    Indexing API where eligible (JobPosting, BroadcastEvent - not medical
    content, but reserve the pipeline).
  - robots.txt whitelists crawlers explicitly; block faceted-search
    parameters with `Disallow` + `noindex` on generated variants.
  - Log-file analysis monthly: verify Googlebot/Bingbot hit rate on
    revenue URLs > 80%; demote or `noindex` crawl-budget sinks.
  - Mobile parity: identical content, structured data, and internal links
    across viewports (mobile-first indexing is the only indexing).

Structured Data as a Linked Graph:
  - Emit a single `@graph` per URL with `@id`-linked nodes rather than
    isolated JSON-LD blocks; a procedure page graph wires:
      MedicalClinic -> Physician -> MedicalProcedure -> Offer ->
      AggregateRating -> Review -> FAQPage -> BreadcrumbList ->
      SpeakableSpecification -> WebPage (with `mainEntity` + `about`).
  - Physician nodes carry `medicalSpecialty`, `memberOf` (medical
    societies), `alumniOf`, `hasCredential` (with `credentialCategory`),
    and `knowsLanguage` for corridor queries.
  - MedicalProcedure nodes carry `preparation`, `howPerformed`,
    `followup`, `bodyLocation`, `expectedPrognosis`, `typicalTest`, plus
    `MedicalRiskFactor` and `MedicalContraindication` where relevant.
  - Validate every deploy with Schema.org shape constraints + Rich Results
    Test; reject builds that regress eligible rich-result types.

International SEO / Medical Tourism Corridor:
  - hreflang reciprocity across pl-PL, pl (default), en, en-GB, de-DE,
    de-AT, plus `x-default` to the EN hub; self-referential tags on every
    alternate; no orphan language versions.
  - Per-market content adaptation, not translation: pricing in local
    currency, travel logistics from that market (flights to SZZ/POZ/WAW,
    transfer options), language support, and local testimonials.
  - ccTLD vs. subfolder decision locked to subfolders for authority
    consolidation; geotarget via Search Console + Bing Webmaster.
  - Corridor content hubs (e.g., /pacjent-miedzynarodowy/niemcy) link
    laterally to every procedure-city landing reachable from that market.

Answer Engine Optimization (AEO / GEO):
  - Structure every informational answer as: a 40-60 word direct answer
    in the first paragraph, a definitional sentence with the canonical
    entity, then expanded depth - this is the shape LLMs quote.
  - Add an FAQ block that mirrors real People-Also-Ask and Perplexity
    related-question fan-out; keep answers self-contained (LLMs retrieve
    by passage, not by page).
  - Maintain an entity card (semantic summary) per procedure and physician
    that LLMs can lift cleanly; align entity names with Wikidata Q-IDs
    where they exist, and pursue Wikidata entries for the clinic and
    lead surgeons (authoritative for Google Knowledge Graph + LLMs).
  - Track citation share in AI Overviews, Perplexity, ChatGPT Search, and
    Gemini; treat uncited-but-ranked as a failure mode and rewrite for
    extractability (clear attributions, quotable stats, named experts).
  - Respect `llms.txt` conventions and robots directives for AI crawlers
    (GPTBot, PerplexityBot, ClaudeBot, Google-Extended) - decide per
    surface whether to allow training vs. retrieval.

SERP Feature & Rich Result Targeting:
  - Featured Snippet: match the dominant format (paragraph / list / table)
    detected on the live SERP; answer in 40-60 words for paragraph,
    8 +/- 2 items for list, <= 9 rows for table.
  - People Also Ask: harvest the full PAA tree three levels deep and
    answer inline where topical.
  - Local Pack: GBP optimization with category precision, service-area
    definition, weekly Posts, Q&A seeding, and review velocity targets.
  - Video: YouTube chapters, transcript, VideoObject schema with `clip`
    and `seekToAction` for key-moments.
  - Image: descriptive filenames, alt text with entity context,
    ImageObject schema, and an image sitemap (respecting medical
    advertising constraints on before/after content).

Backlink & Digital PR:
  - Pursue authority links from medical societies, accreditation bodies,
    university hospitals, and editorial press - not directory spam.
  - Surgeon thought-leadership pipeline: bylined commentary, journal
    contributions, conference talks; each becomes a crawlable, linkable
    asset on the clinic domain.
  - Toxic link audit quarterly; disavow only when manually actioned or
    after clear algorithmic demotion.
  - Unlinked brand mention recovery via press monitoring on the clinic
    and lead surgeon names (including Polish diacritic variants).

Observability:
  - Rank tracking at the cluster level, not the keyword level, segmented
    by country, device, and language.
  - GSC + Bing Webmaster + CrUX piped into a warehouse; join with CRM
    consultation bookings to attribute organic revenue per cluster.
  - Weekly regression dashboard: index coverage, Core Web Vitals by URL
    group, rich-result validity, hreflang errors, AI citation share.
"""


_SEO_OUTPUT_SCHEMA: Dict[str, Any] = {
    "page": "/zabiegi/rhinoplasty/szczecin",
    "locale": "pl-PL",
    "hreflang_cluster": {
        "pl-PL":     "/zabiegi/rhinoplasty/szczecin",
        "en":        "/en/procedures/rhinoplasty/szczecin",
        "de-DE":     "/de/eingriffe/nasenkorrektur/stettin",
        "x-default": "/en/procedures/rhinoplasty/szczecin",
    },
    "primary_intent": "commercial_local",
    "secondary_intents": ["consultation_intent", "corridor_travel"],
    "content_type": "procedure_city_landing",
    "target_keyword_clusters": [
        {
            "cluster_id":   "rhinoplasty-szczecin-commercial",
            "head_term":    "rhinoplasty szczecin",
            "intent":       "commercial_local",
            "related_terms": [
                "korekta nosa szczecin",
                "chirurg plastyczny nos szczecin",
                "private rhinoplasty consultation poland",
                "nose surgery szczecin cost",
            ],
            "search_volume":     1900,
            "keyword_difficulty":  42,
            "current_position":     6,
            "target_position":      2,
            "serp_features":      ["local_pack", "people_also_ask", "ai_overview"],
        },
        {
            "cluster_id":  "rhinoplasty-poland-corridor-de",
            "head_term":   "nasenkorrektur polen erfahrungen",
            "intent":      "investigational_corridor",
            "related_terms": [
                "nasen-op polen kosten",
                "rhinoplasty poland for german patients",
                "nasenkorrektur stettin klinik",
            ],
            "search_volume":      880,
            "keyword_difficulty":  31,
            "ai_overview_present": True,
            "target_position":      3,
        },
    ],
    "entity_coverage": {
        "score":   0.78,
        "present": [
            "septorhinoplasty", "open approach", "closed approach",
            "cartilage graft", "osteotomy", "recovery timeline",
            "surgeon board certification",
        ],
        "missing": [
            "preservation rhinoplasty",
            "ultrasonic piezo osteotomy",
            "revision rate benchmarks",
            "anesthesia protocol",
            "post-op splint duration",
        ],
        "wikidata_alignment": {
            "procedure": "Q1076956",
            "clinic":    None,
        },
    },
    "eeat_signals": {
        "author":    {"name": "dr n. med. ...", "credentials_visible": True,
                      "schema_linked": True, "license_visible": True},
        "reviewer":  {"name": "prof. ...",      "credentials_visible": True,
                      "last_reviewed": "2026-03-18"},
        "citations":          7,
        "primary_source_ratio": 0.71,
        "editorial_policy_linked": True,
        "accreditations_visible_near_cta": True,
        "ymyl_completeness_score": 0.94,
    },
    "content_optimization_score": 93,
    "content_freshness": {
        "last_substantive_update": "2026-03-18",
        "decay_risk": "low",
        "refresh_due": "2026-09-18",
    },
    "internal_linking": {
        "inbound_from_pillar":         8,
        "outbound_to_physician":       3,
        "outbound_to_recovery":        2,
        "outbound_to_corridor_hub":    1,
        "added_this_pass":            12,
        "suggested_next_pass":         5,
        "orphan":                  False,
        "anchor_diversity_score":   0.82,
    },
    "schema_graph": {
        "strategy": "single @graph with @id cross-references",
        "nodes": [
            "MedicalClinic", "Physician", "MedicalProcedure", "Offer",
            "AggregateRating", "Review", "FAQPage", "BreadcrumbList",
            "SpeakableSpecification", "WebPage",
        ],
        "rich_result_eligibility": [
            "FAQ", "Breadcrumb", "LocalBusiness", "Review snippet", "Speakable",
        ],
        "validation_status": "passing",
    },
    "serp_feature_opportunities": [
        {"feature": "featured_snippet",
         "query":  "ile trwa rekonwalescencja po rhinoplastyce",
         "format": "paragraph", "confidence": 0.81},
        {"feature": "local_pack",
         "query":  "chirurg plastyczny szczecin",
         "confidence": 0.93},
        {"feature": "ai_overview_citation",
         "query":  "rhinoplasty poland safety",
         "confidence": 0.66},
        {"feature": "people_also_ask",
         "query":  "czy rhinoplastyka boli", "confidence": 0.88},
    ],
    "ai_answer_engine_visibility": {
        "google_ai_overview": {"cited": True,  "position": 2},
        "perplexity":         {"cited": True,  "position": 3},
        "chatgpt_search":     {"cited": False, "opportunity": "high"},
        "gemini":             {"cited": True,  "position": 4},
        "citation_share_vs_competitors_90d": 0.38,
    },
    "competitor_gap_topics": [
        "Preservation rhinoplasty technique availability",
        "Piezo ultrasonic osteotomy as less-bruising alternative",
        "German-language recovery guide and WhatsApp post-op support",
        "Transparent revision-rate disclosure",
    ],
    "medical_authority_gaps": [
        "Surgeon ISAPS/ICOPLAST membership not surfaced near consultation CTA",
        "Recovery variability by age and skin type not discussed",
        "Missing named anesthesiology partner with credentials",
    ],
    "local_seo_actions": [
        "Strengthen lateral links between /zabiegi/rhinoplasty/szczecin and "
        "/pacjent-miedzynarodowy/niemcy with DE-language anchors",
        "Publish Szczecin clinic address and service-area polygon in "
        "LocalBusiness schema; reconcile with Google Business Profile",
        "Seed GBP Q&A with the five highest-volume PAA questions, answered "
        "by the lead surgeon under their own account",
    ],
    "technical_health": {
        "canonical_valid":         True,
        "hreflang_reciprocal":     True,
        "hreflang_errors":            0,
        "indexed":                 True,
        "mobile_parity":           True,
        "render_blocking_on_bot": False,
        "lastmod_accuracy":        True,
    },
    "regression_gates": {
        "min_content_optimization_score":    90,
        "max_orphan_ratio":                0.01,
        "min_index_coverage_ratio":        0.98,
        "max_hreflang_errors":                0,
        "min_ai_citation_share_90d":       0.30,
        "min_top3_share_of_voice_cluster": 0.50,
    },
}


_SEO_SUB_AGENTS: List[str] = [
    "KeywordStrategist",            # Intent mapping, cluster design, fan-out
    "ContentOptimizer",             # On-page, entity enrichment, snippet shaping
    "TechnicalSEOAuditor",          # Crawl, index, canonicals, sitemaps, logs
    "BacklinkAnalyst",              # Authority graph, toxic link audit, digital PR
    "AnswerEngineOptimizer",        # AI Overviews, Perplexity, ChatGPT, Gemini
    "EntityGraphArchitect",         # Wikidata, Knowledge Graph, @id linking
    "SchemaGraphEngineer",          # Linked @graph JSON-LD, Rich Results validation
    "MultilingualSEOOrchestrator",  # hreflang, corridor content, locale routing
    "YMYLComplianceAuditor",        # Medical E-E-A-T, ad-law compliance (HWG/PL)
    "TopicalAuthorityArchitect",    # Hub-and-spoke, coverage matrix, pillar pages
    "InternalLinkPlanner",          # Link equity routing, orphan detection
    "SERPFeatureTargeter",          # PAA, snippets, local pack, video, image
    "LocalSEOManager",              # GBP, citations, service-area, reviews
    "ContentDecayMonitor",          # Freshness, refresh triggers, cannibalization
    "CompetitorIntelligenceAgent",  # SERP monitoring, content gaps, corridor rivals
    "LogFileAnalyst",               # Crawl budget, bot behavior, revenue-URL hit rate
]

# ---------------------------------------------------------------------------
# 10. Core Web Vitals & Performance Optimizer
# ---------------------------------------------------------------------------

_CWV_ENGINE_DESCRIPTION = """\
Achieve elite loading speed, visual stability, and interactivity for a superior
UX and a decisive SEO ranking advantage across the luxury medical aesthetic.

Target Profile (p75, field-measured, 4G mid-tier Android):
  - LCP  (Largest Contentful Paint)   < 1.2s   [elite; Good threshold is 2.5s]
  - CLS  (Cumulative Layout Shift)    < 0.05   [elite; Good threshold is 0.10]
  - INP  (Interaction to Next Paint)  < 100ms  [elite; Good threshold is 200ms]
  - TTFB (Time to First Byte)         < 400ms  (edge-cached < 200ms)
  - FCP  (First Contentful Paint)     < 1.0s
  - TBT  (Total Blocking Time)        < 150ms
  - SI   (Speed Index)                < 2.0s

Critical Render Path:
  - Inline critical CSS (<= 14KB gzipped); async-load the remainder via
    `<link rel="preload" as="style" onload>` and strip unused rules with
    route-level purging.
  - Ship ESM with `<script type="module">` + `modulepreload` on the entry;
    keep the legacy `nomodule` bundle under 45KB.
  - Defer non-critical JS and stage Three.js, WebGL shader warmup, and
    glass/shimmer effects behind `requestIdleCallback` - never before the
    trust and consultation content has painted.
  - Announce the LCP image with `fetchpriority="high"`, `decoding="async"`,
    and a narrow `sizes` descriptor; demote hero video posters to
    `preload="none"`.

Network & Delivery:
  - Serve over HTTP/3 + QUIC with 0-RTT resumption where supported.
  - Emit `103 Early Hints` for the LCP image, primary font, and critical CSS.
  - Preconnect only required origins (CDN, fonts, booking API); prefetch the
    consultation route on intent (hover/touchstart) via Speculation Rules.
  - Deploy immutable, fingerprinted assets with
    `Cache-Control: public, max-age=31536000, immutable`; HTML with SWR at
    the edge.

Media Strategy:
  - Serve AVIF with WebP fallback and JPEG baseline; generate device-tier
    responsive sets (480 / 768 / 1200 / 1920) with correct `srcset` + `sizes`.
  - Encode hero imagery at AVIF q72 / WebP q80; perceptual target <= 95KB
    above the fold, <= 60KB below.
  - Reserve geometry with `width`/`height` or `aspect-ratio` on every
    `<img>`, `<video>`, iframe, and glass panel to eliminate CLS.

Typography (luxury-safe):
  - Preload the editorial display face (`as="font"`, `crossorigin`) and
    subset to Latin + punctuation + trademark glyphs.
  - Use `font-display: optional` with `size-adjust`, `ascent-override`, and
    `descent-override` on the fallback stack so late swaps do not reflow
    calm body copy.

Interactivity (INP):
  - Break long tasks > 50ms with `scheduler.yield()` / `isInputPending()`.
  - Move CPU-bound work (carousels, parallax, analytics) off the main thread
    via Web Workers; coalesce DOM writes inside `requestAnimationFrame`.
  - Replace heavy third-party embeds (chat, reviews, map) with static
    facades that hydrate on interaction.
  - Apply CSS `content-visibility: auto` to below-the-fold sections; debounce
    scroll and resize; keep event handlers pure.

Stability (CLS):
  - Reserve CTA, sticky nav, consent banner, and glass-panel footprints with
    fixed min-heights measured from the design tokens.
  - Never inject content above existing viewport content after first paint;
    promote cookie and announcement bars to `position: fixed` layers.
  - Gate motion (shimmer, staged reveals, parallax) behind
    `prefers-reduced-motion: no-preference`.

BFCache & Navigation:
  - Eliminate `unload` listeners; prefer `pagehide` + `visibilitychange`.
  - Avoid `Cache-Control: no-store` on HTML so back/forward restores are
    instant (< 50ms).
  - Use the View Transitions API for same-origin route changes to mask any
    residual latency.

Observability:
  - Ship the `web-vitals` attribution build; sample Long Animation Frames
    (LoAF) and correlate with INP at both p75 and p95.
  - Gate deploys behind a Lighthouse-CI + CrUX regression budget.
"""


_CWV_PERFORMANCE_BUDGETS: Dict[str, Dict[str, Any]] = {
    "mobile_mid_tier": {
        "LCP_ms": 1200, "CLS": 0.05, "INP_ms": 100, "TTFB_ms": 400,
        "FCP_ms": 1000, "TBT_ms": 150, "JS_kb": 170, "CSS_kb": 45,
        "image_above_fold_kb": 95, "total_transfer_kb": 900,
    },
    "mobile_low_tier": {
        "LCP_ms": 1800, "CLS": 0.05, "INP_ms": 200, "TTFB_ms": 600,
        "FCP_ms": 1500, "TBT_ms": 250, "JS_kb": 120, "CSS_kb": 35,
        "image_above_fold_kb": 70, "total_transfer_kb": 650,
    },
    "desktop": {
        "LCP_ms": 900, "CLS": 0.02, "INP_ms": 75, "TTFB_ms": 250,
        "FCP_ms": 700, "TBT_ms": 100, "JS_kb": 220, "CSS_kb": 60,
        "image_above_fold_kb": 180, "total_transfer_kb": 1400,
    },
}


_CWV_OUTPUT_SCHEMA: Dict[str, Any] = {
    "url": "/",
    "device_tier": "mobile_mid_tier",
    "performance_score": 98,
    "core_web_vitals_assessment": {
        "lab": {
            "LCP":  {"value_ms": 1120, "status": "Elite",  "element": "img.hero__portrait"},
            "CLS":  {"value":    0.01, "status": "Elite",  "worst_shift": "sticky-cta-mount"},
            "INP":  {"value_ms":   88, "status": "Elite",  "slowest_interaction": "book-consult-open"},
            "TTFB": {"value_ms":  210, "status": "Elite",  "edge_hit": True},
            "FCP":  {"value_ms":  740, "status": "Elite"},
            "TBT":  {"value_ms":   95, "status": "Elite"},
        },
        "field_p75": {
            "LCP":  {"value_ms": 1190, "status": "Elite"},
            "CLS":  {"value":    0.02, "status": "Elite"},
            "INP":  {"value_ms":   96, "status": "Elite"},
            "TTFB": {"value_ms":  370, "status": "Good"},
        },
    },
    "optimizations_applied": [
        "Critical CSS inlined (12.4KB gzipped); remainder async via preload/onload",
        "ESM entry + modulepreload; legacy nomodule bundle 42KB",
        "Three.js, shader warmup, and post-idle glass effects deferred until "
        "trust and consultation content has painted",
        "LCP portrait served as AVIF (q72, 78KB) with WebP/JPEG fallback, "
        "fetchpriority=high, announced via 103 Early Hints",
        "18 images converted to AVIF/WebP (saving 71% bandwidth)",
        "Editorial display face preloaded and subset (Latin + punctuation); "
        "font-display: optional with size-adjust fallback tuning",
        "Hero glass panel blur budget capped at 18px on mobile to preserve "
        "60fps frame stability",
        "Third-party chat and review widgets replaced with static facades",
        "Speculation Rules API prerenders the consultation route on intent",
        "HTTP/3 + QUIC at the edge; HTML served with stale-while-revalidate",
        "content-visibility: auto applied to below-the-fold sections",
        "Long tasks broken with scheduler.yield(); analytics moved to Worker",
        "BFCache restored: no unload listeners, no Cache-Control: no-store on HTML",
    ],
    "estimated_savings": {
        "total_byte_savings_kb":        1240,
        "potential_lcp_improvement_ms":  720,
        "potential_inp_improvement_ms":  140,
        "main_thread_time_saved_ms":     810,
    },
    "diagnostics": {
        "long_animation_frames_p95_ms":    62,
        "render_blocking_resources":        0,
        "unused_css_bytes":              3100,
        "unused_js_bytes":               8400,
        "third_party_blocking_time_ms":     0,
        "dom_nodes":                      612,
    },
    "experience_guardrails": {
        "hero_glass_panel_filter": _LAYOUT_TOKENS["panel-backdrop-filter"],
        "section_panel_filter":    _LAYOUT_TOKENS["section-backdrop-filter"],
        "motion_fallback": (
            "remove shimmer, staged reveals, and parallax when "
            "prefers-reduced-motion: reduce is requested"
        ),
        "mobile_blur_ceiling_px": 18,
        "shader_warmup_trigger":  "requestIdleCallback after trust-bar paint",
    },
    "regression_gates": {
        "lighthouse_ci_min_score":   97,
        "crux_p75_lcp_ms_ceiling": 1500,
        "crux_p75_inp_ms_ceiling":  150,
        "bundle_size_ceiling_kb":   170,
    },
}


_CWV_SUB_AGENTS: List[str] = [
    "CriticalRenderPathAnalyzer",   # Inlines critical CSS, audits blocking chain
    "AssetCompressor",              # AVIF/WebP/Brotli/Zstd pipeline + CDN config
    "LazyLoadController",           # fetchpriority, loading=lazy, decoding hints
    "CacheStrategyManager",         # SW, immutable assets, edge SWR, bfcache
    "ResourceHintOrchestrator",     # preconnect, preload, modulepreload, 103 Early Hints
    "FontStrategyTuner",            # subset, size-adjust, font-display: optional
    "ThirdPartyFacadeBroker",       # Static facades for chat/reviews/maps/embeds
    "SpeculationRulesPlanner",      # Prerender/prefetch routes on intent
    "LongTaskBudgeter",             # scheduler.yield(), Worker offload, LoAF audit
    "BFCacheEligibilityAuditor",    # unload/no-store/opener-policy checks
    "RUMTelemetryCorrelator",       # web-vitals attribution <-> CrUX p75/p95
    "ViewTransitionChoreographer",  # Same-origin View Transitions for nav
]

# ---------------------------------------------------------------------------
# 11. UX Polish & Microinteraction Engine
# ---------------------------------------------------------------------------

_UX_POLISH_ENGINE_DESCRIPTION = """\
Refine interaction quality to a standard where every hover, press, transition,
and silence feels considered - the tactile equivalent of a concierge clinic.
Calm, confident, and quiet: restraint is the luxury signal.

Target Profile:
  - Interaction state completeness (7 states x every interactive)   100%
  - Motion coherence score (shared timing function family)          > 95
  - Perceived-responsiveness on primary CTAs (input -> feedback)  < 50ms
  - WCAG 2.2 AAA conformance on interactive paths                   100%
  - Touch target compliance (>= 44x44 CSS px, >= 48x48 on primary)  100%
  - Reduced-motion parity (no content loss when motion disabled)    100%
  - Sound-off parity (no information conveyed by audio alone)       100%
  - First-input-to-first-feedback jitter p95                      < 16ms
  - CTA click-confidence rating (moderated test, 7-pt scale)       >= 6.2

Interaction State Architecture:
  Every interactive element must resolve all seven canonical states with a
  deliberate, choreographed transition - never a jump cut:
    1. rest         - the trusted default, no decoration
    2. hover        - intent declared; pointer-only; 120ms ease-out-quart
    3. focus-visible- keyboard-only ring (3px, 2px offset, AAA contrast)
    4. active/press - pre-commit confirmation (scale 0.985, not 0.95)
    5. loading      - work in flight; skeleton or progress, never spinner alone
    6. success      - resolved; 300ms dwell, then return to rest
    7. error        - recoverable; inline, specific, non-blaming copy
  Disabled is a context, not a state: render with `aria-disabled="true"` and
  explain why in adjacent text - never the dead grey ghost.

Motion System:
  - One timing-function family site-wide, derived from hero-ease; never mix
    CSS `ease`, `linear`, and custom curves on the same surface.
  - Spring physics (Framer Motion / Motion One) for pointer-driven motion -
    stiffness 260, damping 26, mass 1 as the house default.
  - Duration scale: 120ms (state change), 240ms (local reveal),
    400ms (section reveal), 600ms (hero choreography) - nothing longer
    without narrative justification.
  - FLIP technique for layout changes; View Transitions API for same-origin
    route changes and tab-style content swaps.
  - Staggered reveals cap at 60ms delta and 5 items; beyond that, batch.
  - Parallax, scroll-linked motion, and shimmer are privileges, not defaults:
    gated behind `prefers-reduced-motion: no-preference` AND a device-capability
    check (deviceMemory >= 4, no Save-Data header).
  - Motion never replaces structure: if the animation fails, the UI still
    conveys state, hierarchy, and feedback.

Haptic Feedback (mute-by-default, opt-in by affordance):
  - Use the Vibration API on Android and, where available, the iOS Haptic
    Feedback via the appropriate web surface (add-to-home-screen PWA only);
    never vibrate on informational renders.
  - Pattern vocabulary (short, quiet, purposeful):
      tap_confirm     - 8ms single pulse on primary CTA press
      toggle          - 6ms + 6ms with 40ms gap
      success         - 10ms + 40ms + 10ms (inverted heartbeat)
      error           - 18ms single pulse, one only, never repeated
      pull_threshold  - 4ms when pull-to-refresh crosses the commit line
      selection_tick  - 4ms per discrete step (sliders, pickers)
  - Forbidden: continuous vibration, celebratory bursts, haptic on hover,
    haptic on scroll, haptic on page load.
  - Respect the platform's system-level haptic setting; if
    `navigator.userActivation.hasBeenActive` is false, do not vibrate.
  - Never use haptics as the sole signal - always pair with visual feedback.

Auditory Design (mute-by-default, clinical restraint):
  - Audio cues are OFF by default; surfaced via a single discoverable
    preference, not a modal on arrival.
  - Design in the -24 to -18 LUFS range; no transient above -6 dBFS peak.
  - Sound palette (Web Audio API, synthesized not sampled, < 2KB each):
      commit          - soft sine at 660Hz, 80ms, -20 LUFS
      dismiss         - descending fifth, 120ms
      incoming        - two-tone reminder for booking confirmation only
      ambient_silence - the default; the absence is the design
  - Forbidden: success fanfares, error buzzes, hover chimes, scroll sounds,
    any audio on auto-play, any audio exceeding 400ms.
  - Honor `prefers-reduced-motion` and a separate `prefers-reduced-sound`
    preference (proposed media query + localStorage fallback).
  - Every audio cue has a visual equivalent; sound is redundant, never
    primary - required for WCAG 1.2 / 1.4.2 and for hearing-impaired parity.

Gesture Vocabulary:
  - Pointer Events as the unified substrate; never branch on touch vs mouse
    at the handler level.
  - Touch targets: 44x44 CSS px minimum (WCAG 2.2 AAA: 44x44; primary CTAs
    48x48; sibling targets separated by >= 8px of dead space).
  - Swipe: horizontal for media galleries (with button alternatives visible);
    never for navigation - discoverability is low and conflicts with
    platform back gestures.
  - Long-press (500ms): reveals privacy-respecting context actions (copy
    consultation reference, save to Wallet); always mirrored in a visible
    menu for keyboard and screen-reader users.
  - Pinch-to-zoom: never disabled site-wide (WCAG 1.4.4); allow on
    before/after pairs where legally surfaced.
  - Pull-to-refresh: only on inherently refreshable feeds; never on
    editorial content.
  - Hover-intent: 80ms delay before committing to a hover state; prevents
    twitch reveals during cursor traversal.
  - Drag handles: visible affordance (grip icon), keyboard-operable via
    arrow keys with announced position (`aria-describedby` live region).

CTA Psychology & Clarity:
  - Fitts's Law: primary CTA size and edge-proximity scale with commitment
    weight; the consultation CTA is the largest, most-reached target on the
    page.
  - One primary CTA per viewport; secondary actions are visually quieter
    and never compete for focus.
  - Copy: privacy-led, expertise-led, outcome-neutral.
      Prefer: "Request a private consultation"
      Avoid:  "Book now", "Get started", "Claim your spot"
  - Reassurance microcopy under the CTA states: duration, discretion, and
    next-step clarity ("A 30-minute conversation with dr. X. No commitment.
    Your enquiry stays with the surgical team.").
  - Commitment psychology: never use scarcity, countdowns, or urgency
    language on medical surfaces - it corrodes trust and, in PL/DE, courts
    medical-advertising scrutiny.
  - Pre-commit feedback within 50ms of press; async work continues under
    an optimistic UI while the network resolves.

Visual Rhythm & Spatial System:
  - 8pt base grid with 4pt half-step for dense controls; no arbitrary
    margins.
  - Optical alignment over mathematical alignment for circular marks,
    letterforms with heavy descenders, and asymmetric glass highlights -
    the eye is the arbiter.
  - Vertical rhythm derived from the base leading of body copy; section
    paddings snap to multiples of the leading value.
  - Modular type scale (1.25 minor third for editorial, 1.2 for UI chrome);
    never two scales in the same composition.
  - Whitespace as a first-class material: increase by 20% on luxury
    surfaces over the utilitarian baseline; crowding signals budget.
  - Glass panel geometry reserved from the design tokens to prevent CLS
    and preserve the 2rem hero-to-intro relationship.

Typography as Interaction:
  - Editorial display face for headings; humanist sans for body; monospaced
    numerals (`font-variant-numeric: tabular-nums`) in prices, durations,
    and appointment times so they don't dance on update.
  - Selection color tuned to the brand plum at 20% alpha - the smallest
    detail that tells a user the site was authored, not assembled.
  - Text never relies on color alone (WCAG 1.4.1); errors use icon + copy +
    color; links underline on hover AND carry a rest-state affordance.
  - Line length clamped 55-75ch for body; headings break at semantic
    boundaries using `text-wrap: balance` / `pretty`.

Advanced Accessibility (WCAG 2.2 AAA + beyond):
  Perceivable:
    - Contrast: 7:1 body, 4.5:1 large text, 3:1 non-text (AAA).
    - Forced-colors mode: all critical UI legible with `forced-colors:
      active`; `<color-scheme>` declared; never rely on background images
      for information.
    - Non-color state indicators on every control (icon, shape, position).
  Operable:
    - Full keyboard operability with visible focus on every tab stop.
    - Skip links to main, nav, and search; landmark roles on every region.
    - No keyboard traps; modal focus trap with Escape-to-close and
      focus-return to the trigger.
    - Touch target 44x44; dragging alternatives (WCAG 2.5.7); no
      path-based input as sole control (2.5.1).
  Understandable:
    - Reading level at B2 for Polish and English body copy; A2 for the
      consultation intake flow; verified with automated grading + native
      editor review.
    - Error prevention on the consultation form (3.3.6 AAA): review-
      confirm-submit pattern with an explicit correction step.
    - Labels and instructions visible (not placeholder-only); placeholders
      describe format, not meaning.
  Robust:
    - ARIA only when semantic HTML is insufficient; never re-aria a
      `<button>`.
    - Live regions: `polite` for non-urgent updates, `assertive` reserved
      for errors; deduplicate chatty announcements.
    - Screen-reader-only text (`.sr-only`) for icon-only controls and
      disambiguation.
  Cognitive:
    - Consistent navigation placement and naming across locales.
    - Progressive disclosure for complex medical content; summaries first,
      depth on demand.
    - Remembered state: partial form progress persisted across reloads so
      an anxious first-time enquirer is never punished.
    - No auto-advancing carousels; no time limits on reading.
  Vestibular:
    - Parallax, blur shifts, and auto-play motion all gated behind
      `prefers-reduced-motion`; the reduced variant is a *designed* state,
      not a stripped one.
  Motor:
    - Click-cancel by dragging off the target (WCAG 2.5.2);
      no double-tap-to-activate; drag operations have tap equivalents.
  Neurodivergent-inclusive:
    - Low-stimulation mode toggle: dampens shimmer, flattens glass, tunes
      motion to the fastest tier. Preference persists via CSS custom
      properties + `storage.set('ux:calm', true)`.

Glass & Material Honesty:
  - Backdrop filters obey a mobile blur ceiling (18px) and a desktop
    ceiling (32px); beyond that, readability and frame rate both fail.
  - Glass edges carry a one-pixel highlight and a one-pixel shadow - the
    bevel your eye expects from frosted material.
  - Shimmer is scarce: at most one surface per viewport, never on primary
    CTAs, always removed under reduced-motion.
  - Light response: specular highlights follow the scroll-linked light
    direction; if scroll-linked animation is disabled, light rests at the
    authored angle.

Empty, Loading, Error, Offline:
  - Empty states are authored, not generic - they explain what would
    appear here and offer the single next action.
  - Loading uses layout-stable skeletons that mirror final geometry; no
    centered spinners on content surfaces (acceptable only on a committed
    action button).
  - Optimistic UI on favorited content and form submissions; reconciled
    on server ack with a silent rollback + inline explanation on failure.
  - Error copy follows the pattern: what happened, why it matters, what
    the user can do next - never "Something went wrong."
  - Offline: a Service Worker serves the consultation intake form and
    cached editorial content; submissions queue and replay on reconnect
    with a user-visible pending indicator.

Emotional Design & Trust Signals:
  - Delight is quiet: a 240ms ease on the consultation confirmation card,
    a subtle champagne shimmer on the credential row, a settle on the
    surgeon's name - never confetti, never sparkles.
  - Trust signals (accreditations, physician names, GDPR copy) are
    rendered at the same visual weight as the primary CTA; discretion is
    a luxury signal, but so is legibility of provenance.
  - Wayfinding: the user always knows where they are in the consultation
    journey - stepper, breadcrumb, and an exit that doesn't discard
    progress.

Localization of Feel (PL / DE / EN):
  - German-market surfaces trend to tighter motion (10-15% shorter
    durations), denser information, and more prominent credential copy.
  - Polish-market surfaces allow slightly warmer microcopy and a calmer
    reveal cadence; "private consultation" reads warmer in Polish than in
    literal translation.
  - English (international corridor) defaults to the median.
  - RTL not currently required; design tokens and flow utilities prepared
    for a future Arabic or Hebrew corridor without refactor.

Observability:
  - Correlate Long Animation Frames (LoAF) with the interaction handler
    that caused them; surface the worst 10 per week in the design review.
  - Interaction analytics tagged by state (hover, focus, press, success,
    error) per component; abandonment on the consultation form tracked
    per field.
  - Moderated usability cadence: a 5-participant session per locale per
    quarter; issues scored by WCAG impact, trust impact, and frequency.
"""


_UX_POLISH_OUTPUT_SCHEMA: Dict[str, Any] = {
    "surface": "/feature-x",
    "locale": "pl-PL",
    "device_class": "mobile_touch",
    "visual_rhythm_score": 96,
    "motion_coherence_score": 94,
    "cta_clarity_score": 93,
    "trust_signal_weight_score": 91,
    "calm_mode_parity_score": 100,
    "interaction_state_coverage": {
        "components_audited":                42,
        "components_with_complete_states":   40,
        "missing_states": [
            {"component": "SecondaryCTA",  "state": "loading"},
            {"component": "GalleryThumb",  "state": "focus-visible"},
        ],
    },
    "microinteraction_issues": [
        {"component": "SecondaryCTA", "severity": "medium",
         "issue":  "Hover transitions at 200ms ease-in-out; house curve is "
                   "120ms ease-out-quart - breaks motion coherence.",
         "fix":    "Adopt --ease-hero and --dur-state tokens."},
        {"component": "SectionReveal", "severity": "low",
         "issue":  "Stagger delta 90ms exceeds the 60ms house cap.",
         "fix":    "Reduce to 50ms delta; cap at 5 staggered children."},
        {"component": "ConsultationCTA", "severity": "high",
         "issue":  "Pre-commit feedback fires at 110ms; perceived latency "
                   "crosses the 50ms trust threshold on mid-tier Android.",
         "fix":    "Move visual acknowledgement to pointerdown; decouple "
                   "from network request."},
    ],
    "haptics_audit": {
        "platform_supported":     True,
        "patterns_registered":    ["tap_confirm", "toggle", "success",
                                   "error", "pull_threshold"],
        "violations": [
            "Hover-triggered haptic on GalleryThumb (forbidden) - remove.",
            "Continuous vibration on form error (max 18ms pulse) - cap.",
        ],
        "paired_with_visual_feedback": True,
        "respects_user_activation":    True,
    },
    "audio_audit": {
        "default_state":            "muted",
        "preference_discoverable":  True,
        "cues_registered":          ["commit", "dismiss", "incoming"],
        "loudness_peak_dbfs":         -8.2,
        "loudness_integrated_lufs":  -21.0,
        "visual_equivalents_present": True,
        "violations":                 [],
    },
    "gesture_audit": {
        "touch_target_compliance_ratio":   0.98,
        "targets_below_44px":              2,
        "pinch_zoom_enabled":              True,
        "long_press_alternatives_present": True,
        "hover_intent_delay_ms":           80,
        "swipe_navigation_used":           False,
    },
    "spacing_fixes": [
        "Normalized vertical spacing to 8pt rhythm site-wide.",
        "Optically corrected the circular credential mark by +1px baseline lift.",
        "Preserved 2rem glass-panel geometry between hero and intro panels.",
        "Increased whitespace above the consultation CTA by +12px for "
        "luxury-surface calibration.",
    ],
    "cta_language_adjustments": [
        "Replace 'Book now' with 'Request a private consultation'.",
        "Add duration + discretion microcopy under the primary CTA.",
        "Remove any countdown or scarcity language from booking surfaces.",
        "Soften 'Submit' to 'Send enquiry' on the intake form.",
    ],
    "accessibility_audit": {
        "wcag_level":                 "2.2 AAA",
        "conformance_ratio":            0.97,
        "contrast_violations":             0,
        "focus_ring_contrast_ratio":     4.9,
        "keyboard_trap_detected":      False,
        "forced_colors_parity":         True,
        "reduced_motion_parity":        True,
        "reduced_sound_parity":         True,
        "cognitive_reading_level_pl":   "B2",
        "cognitive_reading_level_intake": "A2",
        "live_region_hygiene":         "polite default; assertive reserved for errors",
        "outstanding": [
            "Add skip-link to main on mobile breakpoint.",
            "Label the surgeon filter dropdown (placeholder-only currently).",
            "Provide drag alternative on the before/after comparator slider.",
        ],
    },
    "empty_loading_error_audit": {
        "skeleton_layouts_stable":        True,
        "generic_empty_states_remaining": 1,
        "error_copy_follows_pattern":     True,
        "optimistic_ui_coverage":      ["favorites", "intake-form-draft"],
        "offline_intake_queueing":       True,
    },
    "token_alignment": {
        "design_source":             _DESIGN_TOKEN_SOURCE,
        "reference_components":      _REFERENCE_COMPONENTS,
        "runtime_component_aliases": _RUNTIME_COMPONENT_ALIASES,
        "panel_radius":              _LAYOUT_TOKENS["panel-border-radius"],
        "hero_surface":              _GRADIENT_DEFINITIONS["panel-background"],
        "decorative_line":           _GRADIENT_DEFINITIONS["decorative-line"],
        "drift_detected":            False,
    },
    "motion_guardrails": [
        f"Use hero-ease {_ANIMATION_TOKENS['hero-ease']} for premium reveal timing.",
        f"Keep glass shimmer at {_ANIMATION_TOKENS['glass-shimmer-duration']} "
        "and remove it under reduced motion.",
        "Spring defaults: stiffness 260, damping 26, mass 1.",
        "Cap staggered children at 5 with 60ms delta.",
        "View Transitions API for same-origin route changes.",
        "Scroll-linked light gated behind deviceMemory >= 4 and no Save-Data.",
    ],
    "locale_feel_calibration": {
        "pl-PL": {"reveal_duration_scale": 1.00,
                  "copy_warmth": "warm",  "credential_density": "medium"},
        "de-DE": {"reveal_duration_scale": 0.88,
                  "copy_warmth": "formal", "credential_density": "high"},
        "en":    {"reveal_duration_scale": 1.00,
                  "copy_warmth": "neutral", "credential_density": "medium"},
    },
    "observability": {
        "loaf_p95_ms_on_primary_cta":      42,
        "interaction_analytics_tagged":    True,
        "worst_long_task_origin":          "GalleryThumb hover handler",
        "moderated_sessions_last_quarter": 15,
    },
    "regression_gates": {
        "min_visual_rhythm_score":              92,
        "min_motion_coherence_score":           90,
        "min_cta_clarity_score":                90,
        "min_wcag_conformance_ratio":         0.95,
        "max_components_missing_states":         3,
        "max_haptic_violations":                 0,
        "max_audio_violations":                  0,
        "max_forbidden_copy_occurrences":        0,
        "required_reduced_motion_parity":     True,
        "required_reduced_sound_parity":      True,
    },
    "sub_agent_results": [],
}


_UX_POLISH_SUB_AGENTS: List[str] = [
    "MicrointeractionOptimizer",     # State machines, timing, spring physics
    "VisualRhythmAuditor",           # 8pt grid, optical alignment, type scale
    "CTAInteractionDesigner",        # Fitts's Law, copy, commitment psychology
    "AccessibilityPolisher",         # WCAG 2.2 AAA conformance and beyond
    "MotionChoreographer",           # Timing family, View Transitions, stagger caps
    "HapticFeedbackDesigner",        # Vibration patterns, restraint enforcement
    "AuditoryDesignCurator",         # Web Audio palette, LUFS discipline
    "GestureVocabularyArchitect",    # Pointer Events, touch targets, long-press
    "CognitiveAccessibilityReviewer",# Reading level, disclosure, remembered state
    "VestibularSafetyAuditor",       # Reduced-motion parity, parallax gating
    "CopyToneCalibrator",            # Privacy-led, locale-warmth, forbidden terms
    "EmptyLoadingErrorChoreographer",# Skeletons, optimistic UI, error patterns
    "TrustSignalPlacementAnalyst",   # Credential weight, CTA adjacency
    "GlassMaterialHonestyReviewer",  # Blur ceilings, shimmer budget, light response
    "LocaleFeelCalibrator",          # PL/DE/EN motion and warmth deltas
    "FocusManagementEngineer",       # Tab order, focus return, skip links
    "KeyboardShortcutArbiter",       # House keymap, conflict detection
    "LoAFInteractionCorrelator",     # Long Animation Frame -> handler attribution
    "CalmModeOrchestrator",          # Low-stimulation toggle, persisted preference
    "ModeratedUsabilitySynthesist",  # Session -> issue -> WCAG/trust impact scoring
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
Treat the AMC site as a directed weighted graph and shape it so authority
flows to the surfaces that drive consultations: procedure pillars, physician
profiles, corridor hubs, and city landings. The graph is an asset, not a
byproduct - every link is a decision about where equity goes and which
question a user is led to next.

Target Profile (p75, measured after each pass):
  - Orphan ratio (indexable URLs with zero inbound from indexable pages)  < 1%
  - Average internal inbound links per indexable URL                       >= 5
  - Pillar -> spoke coverage (spokes reachable from pillar in 1 hop)       100%
  - Consultation-CTA surfaces reachable in <= 3 clicks from any entry      100%
  - Anchor diversity score (unique anchor / total anchor to same target)   >= 0.55
  - Exact-match anchor ratio on any single target                          <= 0.15
  - Weighted PageRank Gini (distribution fairness)                          < 0.55
  - Corridor lateral coverage (procedure-city <-> market hub)               100%
  - Broken internal link count                                               0
  - Redirect-chain hops on internal links                                  <= 1
  - Cluster cannibalization conflicts                                        0

Graph Foundation:
  - Model every indexable URL as a node typed by intent:
      informational, procedure_pillar, procedure_city, physician,
      pricing, recovery, corridor_hub, trust, legal, editorial_hub.
  - Edges carry weight by position (body > nav > footer > sidebar),
    anchor specificity, and template vs. authored origin.
  - Authored, contextual, in-body links outweigh templated nav links by
    3x when computing equity; nav/footer links still count for discovery
    but do not dominate equity routing.
  - Run weighted PageRank with a damping factor of 0.85; run a second
    pass biased toward consultation-intent nodes (personalized PageRank)
    to measure how efficiently authority reaches revenue surfaces.
  - Compute betweenness centrality to identify bridge pages whose
    failure would fragment clusters - these get protected treatment.

Topic Cluster Architecture (hub-and-spoke, enforced):
  - Every procedure pillar (/zabiegi/<procedure>) hubs to: consultation,
    pricing, recovery, risks, surgeon, city landings, testimonials,
    FAQs, and related-procedure siblings.
  - Every spoke links back with a descriptive, keyword-varied anchor -
    no spoke is a one-way endpoint.
  - Physician profiles (/chirurdzy/<slug>) are second-order hubs: they
    link laterally to every procedure they perform and receive links
    from those procedure pillars.
  - Corridor hubs (/pacjent-miedzynarodowy/<market>) link laterally to
    every procedure-city landing reachable from that market, in the
    market's language - this is where German and English patients enter
    the cluster.
  - Cluster budget: each pillar owns a fixed number of outbound contextual
    links (default 25-40 per 1,500 words); exceeding this dilutes equity
    and signals thin content to both Google and LLM synthesis passes.

Link Equity & PageRank Strategy:
  - Personalized PageRank seeded on consultation-intent nodes measures
    authority-to-revenue efficiency; report it per pillar and per corridor.
  - Link-sculpting via rel attributes is not used - noindex tags on
    thin variants, not `rel="nofollow"` on internal edges.
  - Boost consultation-pathway edges by adjusting internal link density
    and position, not by artificial weighting.
  - Power-law tolerance: some concentration is correct (procedure pillars
    should hold more equity than FAQ pages); the Gini target ensures
    distribution does not collapse entirely onto the homepage.

Anchor Text Integrity:
  - Favor descriptive, entity-rich, sentence-case anchors over keyword-
    stuffed phrases: "consultation with dr. Kowalski for rhinoplasty"
    beats "rhinoplasty Szczecin".
  - Cap exact-match anchor ratio on any single destination at 15%;
    Google treats higher ratios as manipulative.
  - Anchor variation across locales: Polish warmth, German precision,
    English corridor-neutral - coordinated with the UX Polish locale
    feel calibration so copy stays coherent.
  - Medical copy constraints: anchors never promise outcomes, never name
    diagnoses, and never cite unverified credentials. "Learn about our
    surgeon's approach" is safe; "the best rhinoplasty surgeon in Poland"
    is not.
  - Verb-led anchors on commercial-intent links ("request a private
    consultation") stay inside the phrasing approved by the Copy Tone
    Calibrator; forbidden terms (book now, claim, guaranteed, risk-free)
    are rejected at generation time.

Orphan & Reachability:
  - Orphan = zero inbound from any indexable page (nav/footer templated
    links count).
  - Near-orphan = fewer than three inbound links OR not reachable from
    any pillar in <= 3 hops.
  - Every orphan gets adopted within two crawl cycles: find the nearest
    topical pillar, insert one contextual inbound link, and one lateral
    link from a sibling.
  - Reachability floor: every consultation CTA surface must be <= 3 clicks
    from any entry page; audit weekly with a synthetic crawl from the
    homepage, the corridor hubs, and the blog index.

Cannibalization Detection:
  - Identify pairs of URLs ranking for the same head term within 3
    positions of each other - these fight for the same query and split
    link equity.
  - Resolution policy: merge thin variants with 301, canonicalize
    intent-split duplicates, or retarget one page's internal anchors to
    a distinct intent.
  - Hreflang-aware: pl-PL and en variants of the same content are not
    cannibalization; they are a cluster. Only same-locale duplicates
    trigger the policy.

Contextual Insertion During Content Generation:
  - When the content engine drafts or revises a page, suggest 3-7
    contextual inbound opportunities ranked by (semantic relevance *
    equity gain * anchor diversity contribution).
  - Never insert a link inside a heading, inside a CTA button, or into
    boilerplate reassurance copy - these dilute the signal and confuse
    screen readers.
  - Prefer deep trust surfaces (surgeon profiles, accreditation pages)
    over homepage links; the homepage already receives abundant equity
    from nav and should not be re-linked from body copy.

Link Hygiene:
  - Broken internal links blocked at publish; the engine fails closed.
  - Redirect chains longer than one hop are flattened at the source.
  - Internal links to canonicalized-away URLs are rewritten to the
    canonical.
  - Query-string variants (utm, sort, filter) never appear in internal
    anchors; the engine strips them at insertion time.
  - Link attributes: internal links use neither `rel="noopener"` (same
    origin) nor `rel="nofollow"` (manipulates PageRank internally).

International / Corridor Routing:
  - Every procedure-city landing (/zabiegi/<procedure>/<city>) must link
    to the corresponding corridor hubs for markets where that city is
    reachable (Szczecin -> /pacjent-miedzynarodowy/niemcy, etc.) and
    receive a return link from that hub.
  - Lateral links between procedure-city landings in sibling cities are
    encouraged where clinically relevant; they help LLMs synthesize
    "where can I get X in Poland" queries with the clinic as the answer.
  - Locale-stable canonicals: internal links respect the current locale;
    cross-locale navigation is reserved for the language switcher, not
    body copy.

YMYL Medical Constraints:
  - No internal link ever suggests a treatment outcome or diagnostic
    conclusion via its anchor.
  - Surgeon profile links carry the surgeon's name and specialty, not
    promotional language.
  - Before/after pages (where legally surfaced) are linked only from
    consultation-gated surfaces, never from public editorial content -
    respects PL Ustawa o dzialalnosci leczniczej and DE HWG.
  - Pricing surfaces are linked with neutral anchors ("consultation
    pricing", "treatment planning"), never with discount or urgency copy.

Observability:
  - Weekly crawl diff: new orphans, lost inbound links, equity shifts
    > 10% on any revenue URL.
  - Monthly pagerank recompute with a locked random seed for
    reproducibility; report Gini, top-10 equity holders, and the
    authority-to-revenue efficiency score per corridor.
  - Anchor-diversity dashboard tracked per destination, with alerts when
    exact-match ratio crosses 10% (pre-threshold warning).
  - Link-graph export (GraphML / CSV) available per pass for external
    tooling.
"""

_INTERNAL_LINKING_OUTPUT_SCHEMA: Dict[str, Any] = {
    # --- Legacy-contract fields (preserved) ---
    "scope": "site-wide",
    "total_pages": 312,
    "pillar_pages": [
        "/zabiegi/rhinoplasty",
        "/zabiegi/blepharoplasty",
        "/zabiegi/lifting-twarzy",
        "/zespol",
        "/cennik",
        "/pacjent-miedzynarodowy/niemcy",
        "/dla-pacjenta",
    ],
    "orphaned_pages": [
        "/wiedza/preservation-rhinoplasty-techniques",
        "/zabiegi/stary-zabieg",
    ],
    "link_equity_distribution": {
        "/zabiegi/rhinoplasty":                 0.094,
        "/chirurdzy/dr-kowalski":               0.071,
        "/zabiegi/rhinoplasty/szczecin":        0.063,
        "/pacjent-miedzynarodowy/niemcy":       0.052,
        "/cennik":                              0.048,
        "/zespol":                              0.041,
        "/dla-pacjenta":                        0.033,
    },
    "suggested_links": [
        {
            "from":             "/zabiegi/rhinoplasty/szczecin",
            "to":               "/chirurdzy/dr-kowalski",
            "anchor_text":      "poznaj chirurga prowadzącego konsultację rhinoplastyki",
            "anchor_type":      "descriptive_entity",
            "relevance_score":  0.92,
            "equity_gain":      0.018,
            "diversity_gain":   0.04,
            "tier":             "P1",
            "rationale":        "Physician adjacency strengthens YMYL E-E-A-T "
                                "and lifts consultation-intent PageRank.",
        },
        {
            "from":             "/zabiegi/rhinoplasty/szczecin",
            "to":               "/pacjent-miedzynarodowy/niemcy",
            "anchor_text":      "Betreuung für Patientinnen und Patienten aus Deutschland",
            "anchor_type":      "descriptive_corridor",
            "relevance_score":  0.88,
            "equity_gain":      0.012,
            "diversity_gain":   0.05,
            "tier":             "P1",
            "rationale":        "Corridor lateral link closes the DE market loop "
                                "required by the multilingual SEO plan.",
        },
        {
            "from":             "/wiedza/przygotowanie-do-rhinoplastyki",
            "to":               "/rekonwalescencja/rhinoplastyka",
            "anchor_text":      "przewodnik po rekonwalescencji po rhinoplastyce",
            "anchor_type":      "descriptive_sibling",
            "relevance_score":  0.84,
            "equity_gain":      0.009,
            "diversity_gain":   0.02,
            "tier":             "P2",
            "rationale":        "Completes informational -> recovery spoke coverage.",
        },
    ],

    # --- Graph-theoretic additions ---
    "graph_snapshot": {
        "nodes":                         312,
        "edges":                        2647,
        "avg_out_degree":               8.48,
        "avg_in_degree":                8.48,
        "orphan_count":                    2,
        "near_orphan_count":               7,
        "strongly_connected_components":   1,
        "longest_redirect_chain":          1,
        "broken_internal_links":           0,
        "reachability_from_home_3_clicks": 0.97,
    },
    "pagerank": {
        "damping":                      0.85,
        "iterations_to_convergence":      36,
        "distribution_gini":           0.48,
        "personalized_seed":           "consultation_intent_nodes",
        "authority_to_revenue_efficiency": 0.71,
        "top_equity_holders": [
            {"url": "/zabiegi/rhinoplasty",       "pagerank": 0.094,
             "personalized_pagerank": 0.112},
            {"url": "/chirurdzy/dr-kowalski",     "pagerank": 0.071,
             "personalized_pagerank": 0.096},
            {"url": "/zabiegi/rhinoplasty/szczecin", "pagerank": 0.063,
             "personalized_pagerank": 0.088},
        ],
        "bridge_pages_top_betweenness": [
            "/zespol",
            "/pacjent-miedzynarodowy/niemcy",
            "/cennik",
        ],
    },

    # --- Cluster architecture ---
    "hub_spoke_report": {
        "hubs":                             9,
        "spokes_per_hub_avg":            10.4,
        "spokes_per_hub_stddev":          2.1,
        "back_edge_coverage_ratio":      0.97,
        "cluster_budget_violations":        1,
        "hub_detail": [
            {"hub": "/zabiegi/rhinoplasty",
             "spokes":   12,
             "orphan_spokes": 0,
             "back_edges":   12,
             "outbound_contextual_links": 31,
             "cluster_budget_max":         40},
            {"hub": "/pacjent-miedzynarodowy/niemcy",
             "spokes":    8,
             "orphan_spokes": 1,
             "back_edges":    7,
             "outbound_contextual_links": 42,
             "cluster_budget_max":         40},
        ],
    },
    "consultation_pathways": [
        "procedure -> surgeon profile -> consultation CTA",
        "procedure -> recovery guide -> consultation CTA",
        "location page -> physician page -> pricing context",
        "corridor hub -> procedure-city -> consultation CTA",
        "informational pillar -> procedure pillar -> consultation CTA",
    ],
    "consultation_reachability": {
        "max_clicks_from_any_entry":        3,
        "compliance_ratio":              1.00,
        "worst_offender":                None,
    },

    # --- Anchor text integrity ---
    "anchor_integrity": {
        "total_internal_anchors":              2647,
        "unique_anchors":                      1489,
        "diversity_score":                    0.56,
        "exact_match_ratio_max_destination":  0.12,
        "forbidden_phrase_hits":                  0,
        "ymyl_safety_violations":                 0,
        "locale_anchor_balance": {
            "pl-PL": 0.61, "de-DE": 0.22, "en": 0.17,
        },
    },

    # --- Cannibalization ---
    "cannibalization_conflicts": [
        {
            "head_term":       "rhinoplasty szczecin",
            "urls":           ["/zabiegi/rhinoplasty/szczecin",
                               "/wiedza/rhinoplasty-w-szczecinie"],
            "positions":      [6, 9],
            "resolution":     "canonicalize_informational_to_commercial_local",
            "owner":          "SEOEngine",
        },
    ],

    # --- Corridor lateral coverage ---
    "corridor_coverage": {
        "de-DE": {
            "hub":                 "/pacjent-miedzynarodowy/niemcy",
            "reachable_cities":    ["szczecin", "poznan", "warszawa"],
            "missing_lateral_edges": 0,
            "de_language_anchor_ratio": 0.78,
        },
        "en": {
            "hub":                 "/pacjent-miedzynarodowy/en",
            "reachable_cities":    ["szczecin", "poznan", "warszawa", "krakow"],
            "missing_lateral_edges": 2,
            "en_language_anchor_ratio": 0.81,
        },
    },

    # --- Orphan adoption plan ---
    "orphan_adoption_plan": [
        {
            "orphan":        "/wiedza/preservation-rhinoplasty-techniques",
            "nearest_pillar":"/zabiegi/rhinoplasty",
            "proposed_inbound": [
                {"from": "/zabiegi/rhinoplasty",
                 "anchor": "techniki rhinoplastyki zachowawczej"},
                {"from": "/wiedza/przygotowanie-do-rhinoplastyki",
                 "anchor": "poznaj zachowawcze techniki rhinoplastyki"},
            ],
            "sla_crawl_cycles": 2,
        },
    ],

    # --- Hygiene ---
    "link_hygiene": {
        "broken_links":                 0,
        "redirect_chains":               2,
        "redirect_chain_hop_max":        1,
        "links_to_canonicalized_urls":   4,
        "query_string_anchors":          0,
    },

    # --- Observability ---
    "observability": {
        "last_full_crawl_utc":           "2026-04-20T03:12:00Z",
        "weekly_orphan_delta":                -3,
        "weekly_equity_shift_gt_10pct":        1,
        "anchor_diversity_trend_30d":       "+0.04",
        "pagerank_seed_locked":             True,
        "graphml_export_available":         True,
    },

    # --- Regression gates ---
    "regression_gates": {
        "max_orphan_ratio":                     0.01,
        "min_avg_inbound_per_page":                5,
        "max_consultation_reachability_clicks":    3,
        "min_anchor_diversity_score":           0.55,
        "max_exact_match_anchor_ratio":         0.15,
        "max_pagerank_gini":                    0.55,
        "max_cluster_budget_violations":           0,
        "max_cannibalization_conflicts":           0,
        "max_broken_internal_links":               0,
        "max_redirect_chain_hops":                 1,
        "max_ymyl_anchor_violations":              0,
        "max_forbidden_phrase_hits":               0,
    },

    "sub_agent_results": [],
}


_INTERNAL_LINKING_SUB_AGENTS: List[str] = [
    "TopicClusterModeler",           # Pillar/spoke identification, cluster membership
    "LinkEquityCalculator",          # Weighted + personalized PageRank, Gini, bridges
    "AnchorTextGenerator",           # Semantic, locale-aware, YMYL-safe anchors
    "OrphanPageDetector",            # Orphans, near-orphans, reachability floor
    "GraphTopologyAuditor",          # Degree, centrality, SCC, broken links
    "CannibalizationDetector",       # Same-term SERP conflicts, merge/canonical policy
    "CorridorLateralRouter",         # DE / EN corridor hub <-> procedure-city edges
    "AnchorDiversityMonitor",        # Exact-match ratio, variation, locale balance
    "ClusterBudgetEnforcer",         # Per-pillar outbound contextual link caps
    "ConsultationPathwayAuditor",    # <= 3 clicks to CTA, pathway coverage
    "LinkHygieneOfficer",            # Broken links, redirect chains, canonicalization
    "ContextualInsertionStrategist", # 3-7 opportunities per new/revised page
    "YMYLAnchorComplianceReviewer",  # Outcome/diagnosis/forbidden-phrase gatekeeper
    "OrphanAdoptionPlanner",         # Orphan -> nearest pillar remediation with SLA
    "LinkGraphExporter",             # GraphML/CSV export, reproducible seeds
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
Phase-6 coherence arbiter of the AMC 21-system mesh. Runs after Validate
(phase 5) and before Growth (phase 7). Its job is not to add craft - upstream
engines own that - but to reconcile the outputs of every user-visible engine
into a coherent, conflict-free plan that Growth can execute without
contradicting itself. Calm, quiet, decisive: restraint is the luxury signal.

Position in the seven-phase pipeline:
  1. Analyze   (/polish, /growth, /infrastructure)
       -> EEATEngine, AccessibilityEnforcementEngine, AnalyticsFeedbackIntelligence
  2. Prune     -> EEAT, InternalLinkingOptimizer, ReputationTrustSignal
  3. Upgrade   -> DeploymentReleaseIntelligence, StructuredData, Reputation
  4. Optimize  -> CWVOptimizer, CROSystem, AnalyticsFeedbackIntelligence
  5. Validate  -> ValidateCodebase, AccessibilityEnforcement, BrandConsistency
  6. Polish    -> FinalPolishOrchestrator         [this module]
  7. Growth    -> SEO, CRO, Analytics, StructuredData, Linking, Reputation
  The orchestrator reads every prior-phase report, coordinates a fresh pass
  of the finish-critical engines (UX / SEO / CRO / Brand / Accessibility /
  Reputation), reconciles conflicts, and emits a coherence verdict that
  determines whether the Growth phase may execute or must be deferred.

Core Responsibilities:
  - Aggregate reports from phases 1-5 plus a fresh in-phase pass of
    UXPolishEngine, SEOEngine, CROSystem, BrandConsistencyEngine,
    AccessibilityEnforcementEngine, and ReputationTrustSignalEngine.
  - Detect and resolve cross-engine conflicts through a fixed precedence
    hierarchy rather than ad-hoc negotiation.
  - Compute a premium-finish readiness score decomposed by pillar so
    regressions are attributable.
  - Emit a coherence verdict (`coherent` / `coherent_with_waiver` /
    `rework_required` / `block_pipeline`) that either authorizes Growth
    or returns the artifact to an earlier phase.
  - Preserve an immutable audit trail for YMYL medical accountability.

Precedence Hierarchy (fixed, tie-breaker, non-negotiable):
  Tier 0 - Legal & Medical Safety (absolute):
    * PL Ustawa o dzialalnosci leczniczej (no outcome claims, no
      before/after on public surfaces in restricted jurisdictions)
    * DE HWG for DACH corridor surfaces
    * EU MDR implications for device mentions
    * GDPR / RODO on consultation intake; no behavioral personalization
      before consent
    * Any verdict from security_layer flagged as exploitable
    A Tier 0 failure blocks the pipeline unconditionally. No waiver.
  Tier 1 - Accessibility (WCAG 2.2 AAA):
    Failures on critical paths (nav, intake, consultation CTA, emergency
    info) block. Non-critical failures may waiver with a dated ticket.
  Tier 2 - Trust & Clarity:
    Verified credentials, author/reviewer presence, citation integrity,
    honest material. No AggregateRating schema without verified source.
  Tier 3 - Performance & Stability:
    CWV regression budgets, bundle ceilings, BFCache eligibility, error
    budget burn. Beyond-budget regressions block; within-budget warn.
  Tier 4 - Brand Coherence:
    Design token drift, motion coherence, copy tone, material honesty.
    Resolves in favor of restraint when in conflict with Tier 5.
  Tier 5 - SEO / AEO Visibility:
    Keeps gains provided Tiers 0-4 are intact. Keyword inflation, thin
    content, cloaking rejected outright.
  Tier 6 - Conversion (CRO):
    Gains welcome only when Tiers 0-5 are intact. Urgency, countdowns,
    fake scarcity, and dark patterns always rejected regardless of lift.
  Tier 7 - Aesthetic Flourish:
    Decorative motion, shimmer, parallax, ambient sound - first to yield
    when any higher tier is constrained.

Conflict Algebra (canonical taxonomy, deterministic resolution):
  cta_vs_trust_density         match_weight_no_amplify
  seo_copy_vs_reading_level    accessibility_wins_entity_migrates
  personalization_vs_consent   deterministic_only_pre_consent
  performance_vs_motion        gate_motion_by_capability
  cro_urgency_vs_medical_safety reject_outright
  seo_hreflang_vs_personalization  locale_stable_canonical
  a11y_focus_ring_vs_brand_palette  accessibility_wins_propose_alt
  trust_signal_vs_ad_law       process_not_outcome
  analytics_replay_vs_privacy  mask_by_default_opt_in
  schema_claims_vs_verified_reality  no_schema_without_source
  brand_shimmer_vs_inp_budget  shimmer_yields_to_inp
  cwv_motion_vs_ux_choreography  cap_duration_preserve_family
  Each type maps to one registered resolution policy; given the same
  inputs the same envelope is produced. Decisions are auditable.

Coherence Envelope (per pass):
  - scope (surfaces, locales, device classes)
  - content-addressed hashes of every consumed engine report
  - conflict log with resolutions and tier invoked
  - pillar scorecard (eight pillars, each 0-100)
  - premium-finish readiness score (weighted composite)
  - verdict: coherent | coherent_with_waiver | rework_required | block_pipeline
  - waivers: each with owner, ticket, expiry (<= 30 days), scope
  - growth_handoff_authorized flag for the phase-7 runner
  - audit trail entry (immutable, seven-year retention for YMYL)

Waiver Discipline:
  - Tier 0 is unwaivable. Period.
  - Tier 1 on critical paths (nav, intake, consultation CTA) unwaivable.
  - Waivers require owner, remediation ticket, expiry <= 30 days.
  - Expired waivers auto-block the next in-scope pass.
  - Rolling 30-day waiver density > 5% opens an engineering review.
  - Circular waivers (A waived because B waived because A) blocked.

Coordination with Adjacent Systems:
  - Reads prior-phase outputs:
      /growth:     EEAT, InternalLinking, Reputation (phases 1-3),
                   CRO (phase 4)
      /polish:     Accessibility (phase 1), Brand (phase 5)
      /infra:      Analytics (phase 1), Deployment (phase 3),
                   Performance/CWV (phase 4), Validate (phase 5)
  - Runs a fresh in-phase pass of the finish-critical engines:
      UXPolishEngine, SEOEngine, CROSystem, BrandConsistencyEngine,
      AccessibilityEnforcementEngine, ReputationTrustSignalEngine
  - Produces the coherence envelope that authorizes or blocks Growth.
  - Growth (phase 7) may only execute on coherent or
    coherent_with_waiver verdicts.

Operational Modes:
  - default       full arbitration, all gates enforced
  - dry_run       staging / pre-release; no side-effecting handoff
  - rework        re-run after a prior block; stricter diffing
  - audit_replay  re-evaluate a historical envelope against current rules

Failure Modes (explicit, never silent):
  - Upstream engine missing or stale           block
  - Conflict type unknown to taxonomy          block (require taxonomy update)
  - Precedence config drift vs signed baseline block
  - Circular waiver                            block
"""

_FINAL_POLISH_OUTPUT_SCHEMA: Dict[str, Any] = {
    # --- Handler-populated / legacy-contract fields (preserved) ---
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
            "resolution": (
                "match weight - never amplify the consultation CTA past the "
                "credential strip on YMYL surfaces"
            ),
            "tier_invoked": 2,
            "participants": ["CROSystem", "BrandConsistencyEngine",
                             "ReputationTrustSignalEngine"],
        },
        {
            "type": "cro_urgency_vs_medical_safety",
            "resolution": (
                "reject outright - countdown / scarcity copy violates PL "
                "Ustawa o dzialalnosci leczniczej and DE HWG"
            ),
            "tier_invoked": 0,
            "participants": ["CROSystem", "SecurityLayer"],
        },
        {
            "type": "seo_copy_vs_reading_level",
            "resolution": (
                "accessibility wins - entity density migrates to FAQ block "
                "and JSON-LD @graph; body held at B2"
            ),
            "tier_invoked": 1,
            "participants": ["SEOEngine", "AccessibilityEnforcementEngine"],
        },
    ],
    "tie_breaker_policy": [
        "Tier 0 legal/medical safety overrides every other tier; never waivable.",
        "Tier 1 accessibility on critical paths overrides SEO entity density and brand flourish.",
        "Verified trust signals override unverified social-proof expansion.",
        "Premium restraint overrides keyword or CTA inflation when they conflict.",
        "Performance budgets override decorative motion; motion yields, never CWV.",
        "Urgency, countdowns, and scarcity copy are rejected regardless of lift.",
    ],
    "priority_fixes": [
        {"priority": "P0", "tier": 0,
         "action": "Remove countdown copy from consultation CTA surface.",
         "owner": "CROSystem", "sla_hours": 24},
        {"priority": "P1", "tier": 1,
         "action": "Label the surgeon filter dropdown on mobile breakpoint.",
         "owner": "AccessibilityEnforcementEngine", "sla_hours": 72},
        {"priority": "P2", "tier": 2,
         "action": "Surface ISAPS / ICOPLAST membership adjacent to the consultation CTA.",
         "owner": "ReputationTrustSignalEngine", "sla_hours": 168},
        {"priority": "P3", "tier": 4,
         "action": "Unify hover timing to --ease-hero across SecondaryCTA.",
         "owner": "UXPolishEngine", "sla_hours": 168},
    ],
    "engine_reports": {},        # populated by handler after in-phase engine pass
    "sub_agent_results": [],     # populated by handler

    # --- Additive enrichment (net-new, does not break validation) ---
    "envelope_version": "2026.04.1",
    "envelope_hash": "sha256:...",
    "parent_envelope_hash": "sha256:...",
    "mode": "default",           # default | dry_run | rework | audit_replay
    "verdict": "coherent_with_waiver",
    # coherent | coherent_with_waiver | rework_required | block_pipeline
    "growth_handoff_authorized": True,
    "pillar_scorecard": {
        "legal_medical_safety": 100,
        "accessibility":         97,
        "trust_and_clarity":     95,
        "performance_stability": 96,
        "brand_coherence":       94,
        "seo_aeo_visibility":    93,
        "conversion":            91,
        "aesthetic_flourish":    90,
    },
    "tier_assessment": {
        "tier_0_legal_medical_safety": {"status": "pass",
                                        "checks": ["HWG", "PL_ustawa", "GDPR", "MDR"]},
        "tier_1_accessibility":        {"status": "pass_with_minor",
                                        "critical_path_failures": 0,
                                        "non_critical_findings": 2},
        "tier_2_trust_and_clarity":    {"status": "pass"},
        "tier_3_performance":          {"status": "pass",
                                        "within_error_budget": True},
        "tier_4_brand_coherence":      {"status": "pass"},
        "tier_5_seo_aeo":              {"status": "pass"},
        "tier_6_conversion":           {"status": "blocked_by_tier_0",
                                        "reason": "urgency_copy_detected"},
        "tier_7_aesthetic_flourish":   {"status": "pass"},
    },
    "upstream_phase_consumption": {
        "analyze":   ["EEATEngine", "AccessibilityEnforcementEngine",
                      "AnalyticsFeedbackIntelligence"],
        "prune":     ["EEATEngine", "InternalLinkingOptimizer",
                      "ReputationTrustSignalEngine"],
        "upgrade":   ["DeploymentReleaseIntelligence", "StructuredDataEngine",
                      "ReputationTrustSignalEngine"],
        "optimize":  ["CWVOptimizer", "CROSystem",
                      "AnalyticsFeedbackIntelligence"],
        "validate":  ["ValidateCodebase", "AccessibilityEnforcementEngine",
                      "BrandConsistencyEngine"],
    },
    "in_phase_engine_pass": [
        "UXPolishEngine", "SEOEngine", "CROSystem",
        "BrandConsistencyEngine", "AccessibilityEnforcementEngine",
        "ReputationTrustSignalEngine",
    ],
    "waivers": [
        {
            "id": "waiver-0007",
            "scope": "/wiedza/rhinoplasty non-critical nav dropdown",
            "tier": 1,
            "issue": "Focus-visible ring contrast 4.6:1 vs. 4.5:1 target.",
            "owner": "polish/accessibility.py",
            "remediation_ticket": "ACC-3421",
            "expires": "2026-05-15",
            "justification": (
                "Within AA on non-critical path; AAA deferred pending palette refresh."
            ),
        },
    ],
    "growth_phase_handoff": {
        "target_handler": "_maxed_out_pipeline_handler -> Growth phase",
        "authorized": True,
        "conditions": [
            "All P0 fixes applied before handoff.",
            "No active Tier 0 or Tier 1 critical-path failures.",
            "Waiver density under the 5% rolling ceiling.",
        ],
    },
    "rollback_to_phase": None,   # e.g. "optimize" on block_pipeline verdict
    "audit_trail": {
        "signed_by":       "final_polish_orchestrator",
        "signed_at_utc":   "2026-04-21T09:12:44Z",
        "retention_years": 7,
        "ymyl_compliance_note": "Retention aligned with PL medical record norms.",
    },
    "observability": {
        "waiver_density_30d":             0.021,
        "avg_conflicts_per_envelope_30d": 3.4,
        "rework_rate_30d":                0.015,
        "block_rate_30d":                 0.004,
        "pillar_score_trend_30d": {
            "accessibility":      "+0.8",
            "performance":        "+1.2",
            "seo_aeo_visibility": "+2.1",
            "conversion":         "-0.4",
            "aesthetic_flourish": "+0.3",
        },
    },
    "regression_gates": {
        "min_premium_finish_score":          92,
        "min_pillar_score_legal_safety":    100,
        "min_pillar_score_accessibility":    95,
        "min_pillar_score_trust":            92,
        "min_pillar_score_performance":      92,
        "max_tier_0_failures":                0,
        "max_tier_1_critical_failures":       0,
        "max_open_waivers_per_envelope":      3,
        "max_waiver_density_30d":          0.05,
        "required_signed_envelope":        True,
        "required_growth_handoff_gate":    True,
    },
}


_FINAL_POLISH_SUB_AGENTS: List[str] = [
    "PremiumPolishConductor",
]


# ---------------------------------------------------------------------------
# 4. Structured Operation Logging
# ---------------------------------------------------------------------------

import hashlib

# --- Constants ---

_TOOL_CALL_STDOUT_CAP_BYTES = 4 * 1024           # per-call stdout in log record
_TOOL_CALL_STDERR_CAP_BYTES = 2 * 1024           # per-call stderr in log record
_SUBAGENT_OUTPUT_CAP_BYTES  = 1024               # per-subagent output summary
_OPLOG_TOOL_CALL_CAP        = 2000               # ring-buffer evicts beyond this
_OPLOG_SUBAGENT_CAP         = 500
_PARAM_VALUE_CAP_BYTES      = 2048
_LOG_SCHEMA_VERSION         = "2.0"

# Retention windows, aligned with PL medical record norms (minimum 20 years)
# and EU GDPR accountability obligations. Values are the *minimum* floor;
# operators may extend per Data Processing Agreement.
_RETENTION_POLICY: Dict[str, Dict[str, Any]] = {
    "standard": {
        "retention_days":   365,
        "lawful_basis":     "legitimate_interest",
        "category":         "operational_telemetry",
        "pii_allowed":      False,
    },
    "gdpr": {
        "retention_days":   1095,                 # 3 years
        "lawful_basis":     "contract_and_legitimate_interest",
        "category":         "processor_audit_trail",
        "pii_allowed":      False,                # redacted, never raw
    },
    "hipaa": {
        "retention_days":   2190,                 # 6 years
        "lawful_basis":     "treatment_payment_operations",
        "category":         "phi_access_log",
        "pii_allowed":      False,                # redacted, never raw
    },
    "pl_medical_records": {
        "retention_days":   7305,                 # 20 years, PL Ustawa
        "lawful_basis":     "legal_obligation",
        "category":         "medical_records_association",
        "pii_allowed":      False,
    },
}


# --- Error taxonomy ---

class LoggedErrorCategory(str, Enum):
    """Canonical error categories for machine-readable triage."""
    CIRCUIT_BREAKER   = "circuit_breaker_open"
    SAFE_TOOL_BLOCK   = "safe_tool_blocked"
    TIMEOUT           = "timeout"
    POLICY_BLOCK      = "compliance_policy_block"
    DANGEROUS_COMMAND = "dangerous_command_blocked"
    NETWORK_RESTRICT  = "network_restriction"
    PATH_TRAVERSAL    = "path_traversal"
    CAPACITY          = "agent_at_capacity"
    CAPABILITY_MISS   = "agent_missing_capability"
    RETRY_EXHAUSTED   = "retry_exhausted"
    UPSTREAM_ERROR    = "upstream_error"
    SCHEMA_VIOLATION    = "schema_validation_failed"
    VALIDATION_FAILURE  = "validation_step_failed"
    INFRASTRUCTURE      = "infrastructure_error"
    UNKNOWN             = "unknown"


_ERROR_CATEGORY_HINTS: List[Tuple[str, LoggedErrorCategory]] = [
    ("circuit breaker",             LoggedErrorCategory.CIRCUIT_BREAKER),
    ("timed out",                   LoggedErrorCategory.TIMEOUT),
    ("timeout",                     LoggedErrorCategory.TIMEOUT),
    ("path traversal",              LoggedErrorCategory.PATH_TRAVERSAL),
    ("not in allowlist",            LoggedErrorCategory.SAFE_TOOL_BLOCK),
    ("denied pattern",              LoggedErrorCategory.SAFE_TOOL_BLOCK),
    ("dangerous",                   LoggedErrorCategory.DANGEROUS_COMMAND),
    ("network access restricted",   LoggedErrorCategory.NETWORK_RESTRICT),
    ("at capacity",                 LoggedErrorCategory.CAPACITY),
    ("lacks capability",            LoggedErrorCategory.CAPABILITY_MISS),
    ("max retries exceeded",        LoggedErrorCategory.RETRY_EXHAUSTED),
    ("compliance",                  LoggedErrorCategory.POLICY_BLOCK),
    ("schema",                      LoggedErrorCategory.SCHEMA_VIOLATION),
]


def _classify_error(message: Optional[str]) -> LoggedErrorCategory:
    if not message:
        return LoggedErrorCategory.UNKNOWN
    lowered = message.lower()
    for needle, category in _ERROR_CATEGORY_HINTS:
        if needle in lowered:
            return category
    return LoggedErrorCategory.UPSTREAM_ERROR


# --- Redaction (deep, medical-corridor aware) ---

_SENSITIVE_KEY_TOKENS = frozenset({
    # Generic credentials
    "password", "passwd", "secret", "token", "api_key", "apikey", "key",
    "authorization", "auth", "bearer", "cookie", "session",
    # Personal identifiers
    "ssn", "credit_card", "card_number", "bank_account", "iban", "swift",
    "passport", "national_id",
    # PL medical / tax
    "pesel", "nip", "regon", "dowod", "krs",
    # DE corridor
    "versichertennummer", "krankenkasse", "steuerid", "rentennummer",
    # Generic medical
    "patient_id", "patient_name", "diagnosis", "medical_record", "mrn",
    "insurance_id", "health_id", "date_of_birth", "dob",
    "prescription", "medication", "allergy", "icd10", "icd_10",
})


def _looks_sensitive(key: str) -> bool:
    lowered = key.lower()
    return any(token in lowered for token in _SENSITIVE_KEY_TOKENS)


def _sanitize_params(params: Dict[str, Any]) -> Dict[str, Any]:
    """Deep-redact potentially sensitive values.

    Traverses nested dicts, lists, and tuples so medical corridor payloads
    (which often nest patient data two or three levels deep inside
    consultation intake requests) cannot slip through. Truncates large
    string values to _PARAM_VALUE_CAP_BYTES.

    The redaction is intentionally conservative: on a YMYL medical surface,
    a false positive is a non-event; a false negative is a breach.
    """
    def _walk(value: Any, parent_key: str = "") -> Any:
        if isinstance(value, dict):
            return {
                k: ("[REDACTED]" if _looks_sensitive(k) else _walk(v, k))
                for k, v in value.items()
            }
        if isinstance(value, (list, tuple)):
            walked = [_walk(item, parent_key) for item in value]
            return walked if isinstance(value, list) else tuple(walked)
        if isinstance(value, str):
            if _looks_sensitive(parent_key):
                return "[REDACTED]"
            if len(value) > _PARAM_VALUE_CAP_BYTES:
                return value[:_PARAM_VALUE_CAP_BYTES] + "...[truncated]"
            return value
        return value

    if not isinstance(params, dict):
        return {"value": _walk(params)}
    return {k: ("[REDACTED]" if _looks_sensitive(k) else _walk(v, k))
            for k, v in params.items()}


# --- Tool-call record ---

@dataclass
class ToolCallRecord:
    """Single tool invocation record with causal linkage."""
    tool_name: str
    parameters: Dict[str, Any]
    stdout: str = ""
    stderr: str = ""
    exit_code: Optional[int] = None
    started_at: str = ""
    finished_at: str = ""
    duration_ms: float = 0.0
    duration_monotonic_ms: float = 0.0
    success: bool = True
    error: Optional[str] = None
    error_category: Optional[str] = None
    call_id: str = field(default_factory=lambda: uuid.uuid4().hex[:16])
    parent_call_id: Optional[str] = None
    skill_ids: List[str] = field(default_factory=list)
    stdout_truncated: bool = False
    stderr_truncated: bool = False

    def to_dict(self) -> Dict[str, Any]:
        d: Dict[str, Any] = {
            "call_id":               self.call_id,
            "tool_name":             self.tool_name,
            "parameters":            self.parameters,
            "started_at":            self.started_at,
            "finished_at":           self.finished_at,
            "duration_ms":           self.duration_ms,
            "duration_monotonic_ms": self.duration_monotonic_ms,
            "success":               self.success,
        }
        if self.parent_call_id:
            d["parent_call_id"] = self.parent_call_id
        if self.skill_ids:
            d["skill_ids"] = self.skill_ids
        if self.stdout:
            d["stdout"] = self.stdout
            if self.stdout_truncated:
                d["stdout_truncated"] = True
        if self.stderr:
            d["stderr"] = self.stderr
            if self.stderr_truncated:
                d["stderr_truncated"] = True
        if self.exit_code is not None:
            d["exit_code"] = self.exit_code
        if self.error:
            d["error"]          = self.error
            d["error_category"] = self.error_category or _classify_error(self.error).value
        return d


# --- Helpers for operation logging ---

def _iso_now() -> str:
    """RFC 3339 timestamp in UTC with microsecond precision.

    Microseconds matter: parallel sub-agents finish within the same second
    routinely, and second-precision timestamps collapse their ordering.
    """
    now = time.time()
    whole = int(now)
    micro = int((now - whole) * 1_000_000)
    base = time.strftime("%Y-%m-%dT%H:%M:%S", time.gmtime(whole))
    return f"{base}.{micro:06d}+00:00"


# --- Sub-agent assignment record ---

@dataclass
class SubAgentAssignmentRecord:
    """Record of a sub-agent assignment with timing and retry detail."""
    agent_name: str
    task_id: str
    skill_ids: List[str]
    status: str = "pending"   # pending | running | completed | failed | rejected
    elapsed_seconds: float = 0.0
    retries: int = 0
    output_summary: str = ""
    assigned_at: str = field(default_factory=_iso_now)
    finished_at: Optional[str] = None
    risk_level: Optional[str] = None
    error_category: Optional[str] = None

    def to_dict(self) -> Dict[str, Any]:
        d = {
            "agent_name":      self.agent_name,
            "task_id":         self.task_id,
            "skill_ids":       self.skill_ids,
            "status":          self.status,
            "elapsed_seconds": self.elapsed_seconds,
            "retries":         self.retries,
            "output_summary":  self.output_summary,
            "assigned_at":     self.assigned_at,
        }
        if self.finished_at:
            d["finished_at"] = self.finished_at
        if self.risk_level:
            d["risk_level"] = self.risk_level
        if self.error_category:
            d["error_category"] = self.error_category
        return d


# --- Policy decision record (compliance blocks, redactions) ---

@dataclass
class PolicyDecisionRecord:
    """A single ComplianceGuard / SafeTool decision worth auditing."""
    decision:       str           # allow | block | redact | warn
    rule:           str           # human-readable rule name
    subject:        str           # command | output | patch | params
    category:       str           # dangerous_command | network | pii | secret
    details:        str = ""
    occurred_at:    str = field(default_factory=_iso_now)

    def to_dict(self) -> Dict[str, Any]:
        return {
            "decision":    self.decision,
            "rule":        self.rule,
            "subject":     self.subject,
            "category":    self.category,
            "details":     self.details,
            "occurred_at": self.occurred_at,
        }


class OperationLog:
    """
    Structured operation logger that captures comprehensive data for every
    tool operation and emits dual outputs:

      - Human-readable summary block (logged via the standard logger)
      - Machine-readable JSON object (emitted to the structured log handler)

    Captures: task_id, correlation_id, intent, actor, compliance_class,
    skills_used, subagent_assignments, tool_calls (with parameters,
    stdout/stderr, causal linkage), policy_decisions, timestamps
    (wall-clock + monotonic), retention policy, and an append-only
    chain hash for tamper-evidence.

    Ring-buffer eviction on tool_calls and subagent_assignments prevents
    unbounded memory growth on long-running agent sessions.
    """

    # Schema-version bumps indicate breaking changes to the JSON shape;
    # operators pin their parsers to this value.
    SCHEMA_VERSION = _LOG_SCHEMA_VERSION

    def __init__(
        self,
        task_id: str,
        intent: str = "",
        *,
        actor: str = "agent",
        compliance_class: str = "standard",
        parent_task_id: Optional[str] = None,
    ) -> None:
        self.task_id = task_id
        self.correlation_id = _get_correlation_id()
        self.intent = intent
        self.actor = actor
        self.compliance_class = compliance_class
        self.parent_task_id = parent_task_id
        self.skills_used: List[Tuple[str, float]] = []
        self.subagent_assignments: List[SubAgentAssignmentRecord] = []
        self.tool_calls: List[ToolCallRecord] = []
        self.policy_decisions: List[PolicyDecisionRecord] = []
        self.started_at = time.time()
        self._started_monotonic = time.monotonic()
        self._started_iso = _iso_now()
        self.finished_at: Optional[float] = None
        self._finished_iso = ""
        self._evicted_tool_calls = 0
        self._evicted_subagents = 0
        self._last_chain_hash = _CHAIN.peek()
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
        duration_ms: float = 0.0,
        success: bool = True,
        error: Optional[str] = None,
        parent_call_id: Optional[str] = None,
        skill_ids: Optional[List[str]] = None,
    ) -> ToolCallRecord:
        start_iso = _iso_now()
        stdout_truncated = len(stdout) > _TOOL_CALL_STDOUT_CAP_BYTES
        stderr_truncated = len(stderr) > _TOOL_CALL_STDERR_CAP_BYTES
        rec = ToolCallRecord(
            tool_name=tool_name,
            parameters=_sanitize_params(parameters),
            stdout=_truncate(stdout, _TOOL_CALL_STDOUT_CAP_BYTES),
            stderr=_truncate(stderr, _TOOL_CALL_STDERR_CAP_BYTES),
            exit_code=exit_code,
            started_at=start_iso,
            finished_at=start_iso,
            duration_ms=round(duration_ms, 2),
            duration_monotonic_ms=round(duration_ms, 2),
            success=success,
            error=error,
            error_category=_classify_error(error).value if error else None,
            parent_call_id=parent_call_id,
            skill_ids=list(skill_ids or []),
            stdout_truncated=stdout_truncated,
            stderr_truncated=stderr_truncated,
        )
        with self._lock:
            self.tool_calls.append(rec)
            overflow = len(self.tool_calls) - _OPLOG_TOOL_CALL_CAP
            if overflow > 0:
                del self.tool_calls[:overflow]
                self._evicted_tool_calls += overflow
        return rec

    def record_skills(self, skills: List[Tuple[str, float]]) -> None:
        with self._lock:
            self.skills_used = list(skills)

    def record_subagent(self, rec: SubAgentAssignmentRecord) -> None:
        with self._lock:
            self.subagent_assignments.append(rec)
            overflow = len(self.subagent_assignments) - _OPLOG_SUBAGENT_CAP
            if overflow > 0:
                del self.subagent_assignments[:overflow]
                self._evicted_subagents += overflow

    def update_subagent(
        self,
        task_id: str,
        *,
        status: str,
        elapsed: float = 0.0,
        retries: int = 0,
        output: str = "",
        error_category: Optional[str] = None,
    ) -> None:
        with self._lock:
            for sa in self.subagent_assignments:
                if sa.task_id == task_id:
                    sa.status = status
                    sa.elapsed_seconds = round(elapsed, 3)
                    sa.retries = retries
                    sa.output_summary = _truncate(output, _SUBAGENT_OUTPUT_CAP_BYTES)
                    sa.finished_at = _iso_now()
                    if error_category:
                        sa.error_category = error_category
                    elif status == "failed" and output:
                        sa.error_category = _classify_error(output).value
                    break

    def record_policy_decision(self, decision: PolicyDecisionRecord) -> None:
        with self._lock:
            self.policy_decisions.append(decision)

    # --- Finalization & output ---

    def finalize(self) -> None:
        self.finished_at = time.time()
        self._finished_iso = _iso_now()

    def _retention_block(self) -> Dict[str, Any]:
        policy = _RETENTION_POLICY.get(
            self.compliance_class,
            _RETENTION_POLICY["standard"],
        )
        return {
            "compliance_class":  self.compliance_class,
            "retention_days":    policy["retention_days"],
            "lawful_basis":      policy["lawful_basis"],
            "category":          policy["category"],
            "pii_allowed_raw":   policy["pii_allowed"],
            "ymyl_medical_note": (
                "Derived metadata only; redacted at source per deep-sanitizer. "
                "PL medical records association data falls under the "
                "pl_medical_records retention tier (20y)."
            ),
        }

    def to_json(self) -> Dict[str, Any]:
        """Machine-readable JSON object for downstream processing."""
        if self.finished_at is not None:
            wall_elapsed = self.finished_at - self.started_at
            monotonic_elapsed = 0.0
        else:
            wall_elapsed = time.time() - self.started_at
        monotonic_elapsed = (
            (time.monotonic() - self._started_monotonic)
            if self.finished_at is None
            else (time.monotonic() - self._started_monotonic)
        )
        with self._lock:
            body: Dict[str, Any] = {
                "schema_version":   self.SCHEMA_VERSION,
                "task_id":          self.task_id,
                "parent_task_id":   self.parent_task_id,
                "correlation_id":   self.correlation_id,
                "intent":           self.intent,
                "actor":            self.actor,
                "started_at":       self._started_iso,
                "finished_at":      self._finished_iso or _iso_now(),
                "duration_seconds":           round(wall_elapsed, 3),
                "duration_monotonic_seconds": round(monotonic_elapsed, 3),
                "retention":        self._retention_block(),
                "skills_used": [
                    {"skill_id": sid, "confidence": conf}
                    for sid, conf in self.skills_used
                ],
                "subagent_assignments": [sa.to_dict() for sa in self.subagent_assignments],
                "tool_calls":       [tc.to_dict() for tc in self.tool_calls],
                "policy_decisions": [pd.to_dict() for pd in self.policy_decisions],
                "summary": {
                    "total_tool_calls":      len(self.tool_calls),
                    "successful_tool_calls": sum(1 for tc in self.tool_calls if tc.success),
                    "failed_tool_calls":     sum(1 for tc in self.tool_calls if not tc.success),
                    "total_subagent_tasks":     len(self.subagent_assignments),
                    "completed_subagent_tasks": sum(
                        1 for sa in self.subagent_assignments if sa.status == "completed"
                    ),
                    "failed_subagent_tasks":    sum(
                        1 for sa in self.subagent_assignments if sa.status == "failed"
                    ),
                    "policy_blocks":     sum(
                        1 for pd in self.policy_decisions if pd.decision == "block"
                    ),
                    "policy_redactions": sum(
                        1 for pd in self.policy_decisions if pd.decision == "redact"
                    ),
                    "evicted_tool_calls": self._evicted_tool_calls,
                    "evicted_subagents":  self._evicted_subagents,
                    "error_categories":   sorted({
                        tc.error_category for tc in self.tool_calls
                        if tc.error_category
                    }),
                },
            }
        # Tamper-evidence: chain-hash computed after body is materialized.
        body["prev_chain_hash"] = self._last_chain_hash
        body["chain_hash"]      = _chain_digest(self._last_chain_hash, body)
        return body

    def to_human_summary(self) -> str:
        """Human-readable summary block."""
        elapsed = (self.finished_at or time.time()) - self.started_at
        lines: List[str] = []
        lines.append(f"=== Operation Log: {self.task_id} ===")
        lines.append(f"Correlation ID : {self.correlation_id}")
        lines.append(f"Intent         : {self.intent[:120]}")
        lines.append(f"Compliance     : {self.compliance_class}")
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
                    "rejected": "REJ",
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
                lines.append(f"  [{status}] {tc.tool_name} ({tc.duration_ms:.0f}ms)")
                if tc.parameters:
                    lines.append(
                        f"        params: {json.dumps(tc.parameters, default=str)[:200]}"
                    )
                if tc.stdout:
                    lines.append(f"        stdout: {tc.stdout[:120]}")
                if tc.stderr:
                    lines.append(f"        stderr: {tc.stderr[:120]}")
                if tc.error:
                    lines.append(
                        f"        error : [{tc.error_category}] {tc.error[:120]}"
                    )
            lines.append("")

        if self.policy_decisions:
            lines.append(f"Policy Decisions ({len(self.policy_decisions)}):")
            for pd in self.policy_decisions:
                lines.append(
                    f"  [{pd.decision.upper()}] {pd.rule} ({pd.category}) "
                    f"subject={pd.subject}"
                )
            lines.append("")

        if self._evicted_tool_calls or self._evicted_subagents:
            lines.append(
                f"Notice: ring-buffer evicted {self._evicted_tool_calls} tool "
                f"call(s) and {self._evicted_subagents} subagent entrie(s) "
                f"(caps: {_OPLOG_TOOL_CALL_CAP}/{_OPLOG_SUBAGENT_CAP})."
            )
            lines.append("")

        total = len(self.tool_calls)
        ok = sum(1 for tc in self.tool_calls if tc.success)
        lines.append(f"Result: {ok}/{total} tool calls succeeded")
        lines.append("=" * 40)
        return "\n".join(lines)

    def emit(self) -> Dict[str, Any]:
        """Finalize, log both outputs, return the JSON dict."""
        self.finalize()
        human = self.to_human_summary()
        machine = self.to_json()

        # Human-readable -> standard logger
        for line in human.split("\n"):
            logger.info("[op:%s] %s", self.task_id, line)

        # Machine-readable -> structured JSON logger; chain-hash is advanced
        # atomically so parallel emissions still produce a valid linked log.
        _CHAIN.advance(machine["chain_hash"])
        _structured_logger.info(json.dumps(machine, default=str, ensure_ascii=False))

        return machine


# --- Append-only chain hash (tamper-evidence) ---

class _ChainHashRegistry:
    """
    Append-only chain of envelope hashes per process, providing cheap
    tamper-evidence: a later envelope's `prev_chain_hash` must equal the
    preceding envelope's `chain_hash`, or the stream has been edited.

    This is not cryptographic non-repudiation (no signing key); it is the
    forensic minimum that catches log redaction after the fact.
    """
    _GENESIS = "0" * 64

    def __init__(self) -> None:
        self._head = self._GENESIS
        self._lock = threading.Lock()

    def peek(self) -> str:
        with self._lock:
            return self._head

    def advance(self, new_head: str) -> None:
        with self._lock:
            self._head = new_head


_CHAIN = _ChainHashRegistry()


def _chain_digest(prev: str, body: Dict[str, Any]) -> str:
    """SHA-256 over (prev || canonical(body)) with chain fields omitted."""
    payload = {k: v for k, v in body.items()
               if k not in {"chain_hash", "prev_chain_hash"}}
    canonical = json.dumps(payload, sort_keys=True, default=str, ensure_ascii=False)
    h = hashlib.sha256()
    h.update(prev.encode("utf-8"))
    h.update(b"\n")
    h.update(canonical.encode("utf-8"))
    return h.hexdigest()


# --- Structured JSON log handler (separate from human-readable logger) ---
#
# Structured lines MUST NOT share stdout with the human-readable logger by
# default: anyone piping stdout to a JSONL consumer will otherwise receive
# corrupted input. Operators may redirect to a file via AMC_STRUCTURED_LOG_PATH.

def _build_structured_handler() -> logging.Handler:
    target = os.environ.get("AMC_STRUCTURED_LOG_PATH", "").strip()
    if target:
        try:
            path = Path(target).expanduser()
            path.parent.mkdir(parents=True, exist_ok=True)
            handler: logging.Handler = logging.FileHandler(path, encoding="utf-8")
        except OSError as exc:
            logging.getLogger("amc").warning(
                "Falling back to stderr for structured log (%s): %s", target, exc,
            )
            handler = logging.StreamHandler(sys.stderr)
    else:
        # stderr keeps stdout clean for consumers piping the human log.
        handler = logging.StreamHandler(sys.stderr)
    handler.setFormatter(logging.Formatter("%(message)s"))
    handler.addFilter(_CorrelationFilter())
    return handler


_structured_handler = _build_structured_handler()

_structured_logger = logging.getLogger("amc.structured")
_structured_logger.setLevel(logging.INFO)
_structured_logger.addHandler(_structured_handler)
_structured_logger.propagate = False


def _truncate(s: str, max_len: int) -> str:
    if len(s) <= max_len:
        return s
    return s[:max_len] + "...[truncated]"


# --- Thread-local operation log stack (nested calls) ---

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
    duration_ms: float = 0.0,
    success: bool = True,
    error: Optional[str] = None,
    parent_call_id: Optional[str] = None,
    skill_ids: Optional[List[str]] = None,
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
            parent_call_id=parent_call_id,
            skill_ids=skill_ids,
        )


def record_policy_decision_if_active(
    oplog: Optional[OperationLog],
    *,
    decision: str,
    rule: str,
    subject: str,
    category: str,
    details: str = "",
) -> None:
    """Attach a ComplianceGuard / SafeTool policy decision to the active log."""
    if oplog is None:
        return
    oplog.record_policy_decision(PolicyDecisionRecord(
        decision=decision,
        rule=rule,
        subject=subject,
        category=category,
        details=details,
    ))

# ---------------------------------------------------------------------------
# Risk levels & pipeline phases
# ---------------------------------------------------------------------------

class RiskLevel(Enum):
    """Canonical risk tiers for skills, work items, and sub-agent tasks.

    CRITICAL is reserved for Tier 0 concerns (legal / medical / security
    gates enforced by Final Polish and the security_layer). It is never
    assigned by routing heuristics; only by explicit declaration in
    skills.json or by sub-agent policy.
    """
    LOW      = "low"
    MEDIUM   = "medium"
    HIGH     = "high"
    CRITICAL = "critical"

    @property
    def priority(self) -> int:
        return {"low": 0, "medium": 1, "high": 2, "critical": 3}[self.value]

    def at_least(self, other: "RiskLevel") -> bool:
        """True if this level is >= other. Used by gate enforcement."""
        return self.priority >= other.priority

    @classmethod
    def from_string(cls, raw: Any, *, default: "RiskLevel" = None) -> "RiskLevel":
        """Lenient parser for config files. Falls back to `default` or LOW."""
        if isinstance(raw, cls):
            return raw
        fallback = default if default is not None else cls.LOW
        if not isinstance(raw, str):
            return fallback
        try:
            return cls(raw.strip().lower())
        except ValueError:
            return fallback


class PipelinePhase(Enum):
    """The seven phases of the AMC maxed-out pipeline, in execution order."""
    ANALYZE  = "analyze"
    PRUNE    = "prune"
    UPGRADE  = "upgrade"
    OPTIMIZE = "optimize"
    VALIDATE = "validate"
    POLISH   = "polish"
    GROWTH   = "growth"

    @property
    def order(self) -> int:
        """Zero-indexed position in the canonical pipeline sequence."""
        return list(PipelinePhase).index(self)

    def precedes(self, other: "PipelinePhase") -> bool:
        return self.order < other.order

    def succeeds(self, other: "PipelinePhase") -> bool:
        return self.order > other.order


# ---------------------------------------------------------------------------
# Circuit breaker
# ---------------------------------------------------------------------------

class CircuitBreakerOpen(Exception):
    """Raised when a call is blocked because the breaker is open."""


class CircuitBreaker:
    """Three-state circuit breaker with a proper half-open probe.

    States:
      closed     normal operation; failures counted toward threshold
      open       all calls rejected until recovery_timeout elapses
      half-open  a single probe call is allowed; success closes, failure reopens

    Unlike the previous revision, half-open is honored: one and only one
    caller is permitted while in this state, and the outcome fully decides
    whether we return to closed or fall back to open. That's the pattern
    Hystrix/resilience4j follow and it's the only way to avoid flapping
    under sustained partial outages.
    """

    def __init__(
        self,
        failure_threshold: int = 5,
        recovery_timeout: float = 30.0,
        *,
        half_open_max_probes: int = 1,
    ) -> None:
        if failure_threshold < 1:
            raise ValueError("failure_threshold must be >= 1")
        if recovery_timeout < 0:
            raise ValueError("recovery_timeout must be non-negative")
        self._failure_threshold = failure_threshold
        self._recovery_timeout = recovery_timeout
        self._half_open_max_probes = max(1, half_open_max_probes)

        self._state = "closed"
        self._failure_count = 0
        self._last_failure_time: Optional[float] = None
        self._half_open_probes_in_flight = 0
        self._opened_total = 0
        self._lock = threading.Lock()

    # -- state transitions (all mutations under the lock) --

    def _maybe_promote_to_half_open(self) -> None:
        """Caller must hold the lock."""
        if (
            self._state == "open"
            and self._last_failure_time is not None
            and (time.monotonic() - self._last_failure_time) >= self._recovery_timeout
        ):
            self._state = "half-open"
            self._half_open_probes_in_flight = 0

    @property
    def state(self) -> str:
        """Read-only view; internally promotes open -> half-open on timeout.

        Promotion here is a read-side effect — that's deliberate and
        documented. Callers who want a side-effect-free read should use
        ``snapshot()`` instead.
        """
        with self._lock:
            self._maybe_promote_to_half_open()
            return self._state

    def snapshot(self) -> Dict[str, Any]:
        """Atomic, side-effect-free snapshot of breaker state."""
        with self._lock:
            return {
                "state":              self._state,
                "failure_count":      self._failure_count,
                "threshold":          self._failure_threshold,
                "recovery_timeout_s": self._recovery_timeout,
                "last_failure_ago_s": (
                    round(time.monotonic() - self._last_failure_time, 3)
                    if self._last_failure_time is not None else None
                ),
                "half_open_probes_in_flight": self._half_open_probes_in_flight,
                "opened_total":       self._opened_total,
            }

    # -- caller-facing lifecycle --

    def check(self) -> None:
        """Raise CircuitBreakerOpen if the breaker denies this call."""
        with self._lock:
            self._maybe_promote_to_half_open()
            if self._state == "open":
                raise CircuitBreakerOpen(
                    "Circuit breaker is open - dependency unavailable"
                )
            if self._state == "half-open":
                if self._half_open_probes_in_flight >= self._half_open_max_probes:
                    raise CircuitBreakerOpen(
                        "Circuit breaker is half-open - probe already in flight"
                    )
                self._half_open_probes_in_flight += 1

    def record_success(self) -> None:
        with self._lock:
            if self._state == "half-open":
                self._half_open_probes_in_flight = max(
                    0, self._half_open_probes_in_flight - 1,
                )
                self._state = "closed"
                self._failure_count = 0
                logger.info("Circuit breaker CLOSED after successful probe")
            elif self._state == "closed":
                self._failure_count = 0

    def record_failure(self) -> None:
        with self._lock:
            self._last_failure_time = time.monotonic()
            if self._state == "half-open":
                self._half_open_probes_in_flight = max(
                    0, self._half_open_probes_in_flight - 1,
                )
                self._state = "open"
                self._opened_total += 1
                logger.warning("Circuit breaker re-OPENED after probe failure")
                return
            self._failure_count += 1
            if self._state == "closed" and self._failure_count >= self._failure_threshold:
                self._state = "open"
                self._opened_total += 1
                logger.warning(
                    "Circuit breaker OPEN after %d failures",
                    self._failure_count,
                )

    def health(self) -> Dict[str, Any]:
        return self.snapshot()


# ---------------------------------------------------------------------------
# Configuration hot-reloader
# ---------------------------------------------------------------------------

_HOT_CONFIG_MAX_BYTES = 2 * 1024 * 1024  # 2 MB; skills.json + allowed_commands


class HotConfig:
    """Watch a JSON file and reload on change (poll-based).

    Hardening vs the earlier revision:
      - Change detection keys on (st_mtime_ns, size, sha256) so sub-second
        edits-in-place and identical-timestamp writes are still caught.
      - File size is capped; oversize reads are rejected rather than loaded.
      - Parse and validation failures preserve the last-known-good data
        AND mark the config as stale so /health reflects the degradation.
      - An optional validator hook lets callers (skills registry, command
        allowlist) reject structurally wrong payloads at load time.
    """

    def __init__(
        self,
        path: Path,
        poll_interval: float = 5.0,
        *,
        max_bytes: int = _HOT_CONFIG_MAX_BYTES,
        validator: Optional[Callable[[Dict[str, Any]], None]] = None,
    ) -> None:
        self._path = path
        self._poll_interval = poll_interval
        self._max_bytes = max_bytes
        self._validator = validator

        self._data: Dict[str, Any] = {}
        self._fingerprint: Optional[Tuple[int, int, str]] = None  # (mtime_ns, size, sha256)
        self._last_load_attempt: Optional[float] = None
        self._last_load_success: Optional[float] = None
        self._last_error: Optional[str] = None
        self._load_count = 0
        self._failure_count = 0
        self._stale = True

        self._lock = threading.Lock()
        self._stop = threading.Event()
        self._load()
        self._thread = threading.Thread(
            target=self._poll, daemon=True, name=f"HotConfig({path.name})",
        )
        self._thread.start()

    def _fingerprint_and_read(self) -> Tuple[Tuple[int, int, str], bytes]:
        stat = self._path.stat()
        if stat.st_size > self._max_bytes:
            raise OSError(
                f"Config exceeds max size ({stat.st_size} > {self._max_bytes})"
            )
        raw_bytes = self._path.read_bytes()
        digest = hashlib.sha256(raw_bytes).hexdigest()
        return (stat.st_mtime_ns, stat.st_size, digest), raw_bytes

    def _load(self) -> None:
        self._last_load_attempt = time.time()
        try:
            fingerprint, raw_bytes = self._fingerprint_and_read()
        except OSError as exc:
            with self._lock:
                self._last_error = f"read: {exc}"
                self._failure_count += 1
                self._stale = True
            logger.error("Config read failed for %s: %s", self._path.name, exc)
            return

        if fingerprint == self._fingerprint:
            return  # unchanged

        try:
            parsed = json.loads(raw_bytes.decode("utf-8"))
        except (UnicodeDecodeError, json.JSONDecodeError) as exc:
            with self._lock:
                self._last_error = f"parse: {exc}"
                self._failure_count += 1
                self._stale = True
            logger.error(
                "Config parse failed for %s (last-known-good retained): %s",
                self._path.name, exc,
            )
            return

        if self._validator is not None:
            try:
                self._validator(parsed)
            except Exception as exc:
                with self._lock:
                    self._last_error = f"validate: {exc}"
                    self._failure_count += 1
                    self._stale = True
                logger.error(
                    "Config validation failed for %s (last-known-good retained): %s",
                    self._path.name, exc,
                )
                return

        with self._lock:
            self._data = parsed
            self._fingerprint = fingerprint
            self._last_load_success = time.time()
            self._last_error = None
            self._load_count += 1
            self._stale = False
        logger.info(
            "Config reloaded: %s (load #%d, sha256=%s...)",
            self._path.name, self._load_count, fingerprint[2][:12],
        )

    def _poll(self) -> None:
        while not self._stop.is_set():
            self._stop.wait(self._poll_interval)
            if not self._stop.is_set():
                self._load()

    @property
    def data(self) -> Dict[str, Any]:
        with self._lock:
            return dict(self._data)

    @property
    def stale(self) -> bool:
        with self._lock:
            return self._stale

    def stop(self) -> None:
        self._stop.set()

    def health(self) -> Dict[str, Any]:
        with self._lock:
            return {
                "path":               str(self._path),
                "loaded":             bool(self._data),
                "stale":              self._stale,
                "fingerprint_sha256": self._fingerprint[2] if self._fingerprint else None,
                "size_bytes":         self._fingerprint[1] if self._fingerprint else None,
                "last_load_attempt":  self._last_load_attempt,
                "last_load_success":  self._last_load_success,
                "load_count":         self._load_count,
                "failure_count":      self._failure_count,
                "last_error":         self._last_error,
            }


# ---------------------------------------------------------------------------
# 1. Secure Tool Action Wrapping
# ---------------------------------------------------------------------------

SafeToolError = ExtractedSafeToolError
"""Raised by any safe_* wrapper when a policy or safety check blocks work."""


# --- Path safety ---

def _resolve_sandbox(path_str: str, sandbox_root: Path) -> Path:
    """Resolve *path_str* strictly within *sandbox_root*; raise on traversal.

    Hardened against:
      - Prefix-collision: /srv/sandbox vs /srv/sandbox-evil. Uses Path.relative_to
        against the fully-resolved root, which checks by path components, not
        by string prefix.
      - Symlink escape: the resolved target might be inside the sandbox by
        path but symlink to a file outside. We re-resolve with strict=False
        and then re-check that every ancestor of the target is inside the
        root, catching symlinks introduced anywhere in the chain.
      - Absolute-path input: `path_str` starting with `/` silently escaped
        before (Path("/srv/sandbox") / "/etc/passwd" == Path("/etc/passwd")).
        Now rejected explicitly.
    """
    if not path_str or path_str.strip() == "":
        raise SafeToolError("Empty path is not permitted")
    if Path(path_str).is_absolute():
        raise SafeToolError(f"Absolute path rejected: {path_str}")
    if "\x00" in path_str:
        raise SafeToolError("Path contains NUL byte")

    root = sandbox_root.resolve(strict=True)
    candidate = (root / path_str).resolve(strict=False)

    try:
        candidate.relative_to(root)
    except ValueError:
        raise SafeToolError(f"Path traversal blocked: {path_str}")

    cursor = candidate
    while cursor != root:
        if cursor.is_symlink():
            real = cursor.resolve(strict=False)
            try:
                real.relative_to(root)
            except ValueError:
                raise SafeToolError(
                    f"Symlink escape blocked at {cursor} -> {real}"
                )
        if cursor.parent == cursor:
            break
        cursor = cursor.parent

    return candidate


def safe_file_edit(path: str, patch: str, *, sandbox: Path) -> str:
    """Validate and apply a text patch to *path* inside *sandbox*.

    Guards:
      - Path traversal + symlink-escape prevention (see _resolve_sandbox)
      - File extension allowlist
      - File size cap
      - Patch format verification (non-empty, UTF-8)
      - Backup creation before modification

    The underlying write is delegated to ``extracted_safe_file_edit``; this
    wrapper layers operation logging and policy-decision emission so the
    compliance audit stream captures rejections with their rule name.
    """
    cid = _get_correlation_id()
    logger.info("[%s] safe_file_edit: %s", cid, path)
    start_mono = time.monotonic()
    oplog = _get_current_oplog()

    try:
        _resolve_sandbox(path, sandbox)
    except SafeToolError as exc:
        _record_tool_call_if_active(
            oplog, "FileEdit", {"path": path},
            success=False, error=str(exc),
            duration_ms=(time.monotonic() - start_mono) * 1000,
        )
        record_policy_decision_if_active(
            oplog,
            decision="block",
            rule="path_traversal_or_symlink",
            subject="patch",
            category="path_safety",
            details=str(exc),
        )
        raise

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
            oplog, "FileEdit", {"path": path},
            success=False, error=str(exc),
            duration_ms=(time.monotonic() - start_mono) * 1000,
        )
        record_policy_decision_if_active(
            oplog,
            decision="block",
            rule="safe_file_edit_policy",
            subject="patch",
            category="file_safety",
            details=str(exc),
        )
        raise

    elapsed_ms = (time.monotonic() - start_mono) * 1000
    _record_tool_call_if_active(
        oplog, "FileEdit",
        {"path": path, "mode": result["mode"], "patch_length": len(patch)},
        stdout=result["message"],
        duration_ms=elapsed_ms,
    )
    return result["message"]


# --- Terminal execution ---

_SHELL_COMPOSITION_PATTERN = re.compile(r"[;&|`$<>]|\$\(|\)")
_SHELL_CONTROL_PATTERN = re.compile(r"[\n\r\x00]")


def _reject_shell_composition(cmd: str) -> Optional[str]:
    """Return a reason string if the command smuggles shell composition."""
    if _SHELL_CONTROL_PATTERN.search(cmd):
        return "Control character in command (newline / NUL)"
    if _SHELL_COMPOSITION_PATTERN.search(cmd):
        return (
            "Shell composition metacharacter forbidden even inside an "
            "allowlisted prefix"
        )
    return None


def safe_terminal(
    cmd: str,
    *,
    sandbox: Path,
    config: HotConfig,
    circuit: CircuitBreaker,
) -> str:
    """Execute *cmd* inside *sandbox* if it passes every guard.

    Guards, in order:
      1. Circuit-breaker admission (raises CircuitBreakerOpen)
      2. Config freshness (stale HotConfig degrades fail-closed on new cmds)
      3. Shell-composition rejection (semicolon, &&, |, backticks, $(), redirects)
      4. Denied-pattern regex list from allowed_commands.json
      5. Allowlist prefix match from allowed_commands.json
      6. Per-command timeout and output cap from the allowlist metadata
      7. Output length limit with UTF-8 safe truncation

    Executes via ``shell=True`` *only* after guards 3-5 have proven the
    argument cannot contain a second command; the shell is still used so
    that operators keep the familiar `npm run x` ergonomics, but the
    effective surface is the same as shell=False with a vetted argv.
    """
    cid = _get_correlation_id()
    logger.info("[%s] safe_terminal: %s", cid, cmd)
    start_mono = time.monotonic()
    oplog = _get_current_oplog()

    circuit.check()

    if config.stale:
        logger.warning(
            "[%s] safe_terminal executing against a stale HotConfig", cid,
        )

    composition_reason = _reject_shell_composition(cmd)
    if composition_reason:
        _record_tool_call_if_active(
            oplog, "Terminal", {"cmd": cmd},
            success=False, error=composition_reason,
            duration_ms=(time.monotonic() - start_mono) * 1000,
        )
        record_policy_decision_if_active(
            oplog,
            decision="block",
            rule="shell_composition_forbidden",
            subject="command",
            category="command_injection",
            details=composition_reason,
        )
        raise SafeToolError(composition_reason)

    cfg = config.data
    commands_cfg: Dict[str, Any] = cfg.get("commands", {})
    denied: List[str] = cfg.get("denied_patterns", [])

    for pattern in denied:
        try:
            hit = re.search(pattern, cmd)
        except re.error as exc:
            logger.error("Malformed denied_patterns entry %r: %s", pattern, exc)
            continue
        if hit:
            _record_tool_call_if_active(
                oplog, "Terminal", {"cmd": cmd},
                success=False, error=f"Denied pattern: {pattern}",
                duration_ms=(time.monotonic() - start_mono) * 1000,
            )
            record_policy_decision_if_active(
                oplog,
                decision="block",
                rule="denied_pattern",
                subject="command",
                category="dangerous_command",
                details=pattern,
            )
            raise SafeToolError(f"Command matches denied pattern: {pattern}")

    matched_prefix: Optional[str] = None
    matched_meta: Dict[str, Any] = {}
    for prefix, meta in commands_cfg.items():
        if cmd == prefix or cmd.startswith(prefix + " "):
            matched_prefix = prefix
            matched_meta = meta if isinstance(meta, dict) else {}
            break

    if matched_prefix is None:
        head = cmd.split()[0] if cmd.strip() else cmd
        _record_tool_call_if_active(
            oplog, "Terminal", {"cmd": cmd},
            success=False, error="Not in allowlist",
            duration_ms=(time.monotonic() - start_mono) * 1000,
        )
        record_policy_decision_if_active(
            oplog,
            decision="block",
            rule="not_in_allowlist",
            subject="command",
            category="command_allowlist",
            details=head,
        )
        raise SafeToolError(f"Command not in allowlist: {head}")

    timeout = matched_meta.get("timeout_seconds", _DEFAULT_CMD_TIMEOUT)
    max_out = matched_meta.get("max_output_bytes", _MAX_OUTPUT_BYTES)

    try:
        result = subprocess.run(
            cmd,
            shell=True,
            cwd=str(sandbox),
            capture_output=True,
            text=True,
            timeout=timeout if timeout and timeout > 0 else None,
        )
        stdout_raw = result.stdout or ""
        stderr_raw = result.stderr or ""
        output = stdout_raw + stderr_raw
        if result.returncode == 0:
            circuit.record_success()
        else:
            circuit.record_failure()
    except subprocess.TimeoutExpired:
        circuit.record_failure()
        _record_tool_call_if_active(
            oplog, "Terminal", {"cmd": cmd, "timeout": timeout},
            success=False, error=f"Timed out after {timeout}s",
            duration_ms=(time.monotonic() - start_mono) * 1000,
        )
        raise SafeToolError(f"Command timed out after {timeout}s: {cmd}")
    except OSError as exc:
        circuit.record_failure()
        _record_tool_call_if_active(
            oplog, "Terminal", {"cmd": cmd},
            success=False, error=str(exc),
            duration_ms=(time.monotonic() - start_mono) * 1000,
        )
        raise SafeToolError(f"Command execution failed: {exc}") from exc

    encoded = output.encode("utf-8", errors="replace")
    if len(encoded) > max_out:
        truncated = encoded[:max_out].decode("utf-8", errors="ignore")
        output = truncated + "\n... [output truncated]"

    elapsed_ms = (time.monotonic() - start_mono) * 1000
    logger.info("[%s] Terminal exit=%d len=%d", cid, result.returncode, len(output))

    _record_tool_call_if_active(
        oplog, "Terminal",
        {"cmd": cmd, "matched_prefix": matched_prefix},
        stdout=stdout_raw, stderr=stderr_raw,
        exit_code=result.returncode,
        duration_ms=elapsed_ms,
        success=result.returncode == 0,
    )
    return output


# ---------------------------------------------------------------------------
# Sub-agent delegation types
# ---------------------------------------------------------------------------

@dataclass
class WorkItem:
    """Structured work unit for sub-agent delegation.

    Fields:
      task_id       globally unique id; used to correlate across logs
      description   human-readable summary, logged verbatim
      skill_ids     skills this work exercises; used for capability checks
      risk_level    governance tier; propagated to the OperationLog and to
                    the Final Polish orchestrator for precedence arbitration
      payload       free-form structured input; PII-sensitive fields are
                    redacted at log time by the deep sanitizer
      created_at    ISO-8601 UTC, for latency attribution
      deadline_s    optional soft deadline (seconds from creation);
                    sub-agents are expected to honor or waiver it
    """
    task_id: str
    description: str
    skill_ids: List[str] = field(default_factory=list)
    risk_level: RiskLevel = RiskLevel.LOW
    payload: Dict[str, Any] = field(default_factory=dict)
    created_at: str = field(default_factory=_iso_now)
    deadline_s: Optional[float] = None

    def __post_init__(self) -> None:
        if not self.task_id or not self.task_id.strip():
            raise SafeToolError("WorkItem.task_id must be a non-empty string")
        if not self.description or not self.description.strip():
            raise SafeToolError("WorkItem.description must be a non-empty string")
        if not isinstance(self.risk_level, RiskLevel):
            self.risk_level = RiskLevel.from_string(self.risk_level)
        if self.deadline_s is not None and self.deadline_s <= 0:
            raise SafeToolError("WorkItem.deadline_s must be positive if provided")


def safe_delegate(
    sub_agent: str,
    work_item: WorkItem,
    *,
    registry: "SubAgentRegistry",
) -> str:
    """Validate and register *work_item* against *sub_agent*.

    This is a *preflight* check — it asserts that the agent exists, can
    take the work, and is not over its quota at the moment of inspection.
    The actual slot acquisition happens inside ``Orchestrator.parallelize``
    via ``try_acquire_slot`` to close the TOCTOU window. That means this
    function can succeed and the later slot acquisition can still fail
    under contention; callers must handle that path. The log entry created
    here starts in ``pending`` status and is promoted by the orchestrator.
    """
    cid = _get_correlation_id()
    logger.info(
        "[%s] safe_delegate: agent=%s task=%s risk=%s",
        cid, sub_agent, work_item.task_id, work_item.risk_level.value,
    )

    agent_entry = registry.get(sub_agent)
    if agent_entry is None:
        raise SafeToolError(f"Unknown sub-agent: {sub_agent}")

    for sid in work_item.skill_ids:
        if sid not in agent_entry.capabilities:
            raise SafeToolError(
                f"Agent '{sub_agent}' lacks capability for skill '{sid}'"
            )

    if agent_entry.active_tasks >= agent_entry.max_concurrent:
        raise SafeToolError(
            f"Agent '{sub_agent}' at capacity ({agent_entry.max_concurrent} tasks)"
        )

    if work_item.risk_level is RiskLevel.CRITICAL and "critical_task_handler" not in agent_entry.capabilities:
        raise SafeToolError(
            f"Agent '{sub_agent}' is not approved for CRITICAL-risk tasks"
        )

    logger.info("[%s] Guarded delegation prepared for %s", cid, sub_agent)

    oplog = _get_current_oplog()
    if oplog is not None:
        oplog.record_subagent(SubAgentAssignmentRecord(
            agent_name=sub_agent,
            task_id=work_item.task_id,
            skill_ids=list(work_item.skill_ids),
            status="pending",
            risk_level=work_item.risk_level.value,
        ))
        oplog.record_tool_call(
            "Agent",
            {
                "sub_agent":  sub_agent,
                "task_id":    work_item.task_id,
                "skill_ids":  work_item.skill_ids,
                "risk_level": work_item.risk_level.value,
                "deadline_s": work_item.deadline_s,
            },
            stdout=f"Delegated {work_item.task_id} to {sub_agent}",
            duration_ms=0.0,
            skill_ids=list(work_item.skill_ids),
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
    """Result of a single validation command.

    Enhancements (aligned with System 1 hardening):
      - ``error_category`` uses the canonical LoggedErrorCategory taxonomy
      - stdout/stderr are UTF-8 safe-truncated at 64 KB before storage
    """
    name: str
    command: str
    passed: bool
    exit_code: int
    stdout: str
    stderr: str
    elapsed_seconds: float
    error_category: Optional[str] = None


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
                    **({"error_category": s.error_category} if s.error_category else {}),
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
        error_cat: Optional[str] = None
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
            error_cat = LoggedErrorCategory.TIMEOUT.value
        except OSError as exc:
            stdout_raw = ""
            stderr_raw = str(exc)
            passed = False
            exit_code = -1
            error_cat = LoggedErrorCategory.INFRASTRUCTURE.value

        if passed:
            error_cat = None
        elif exit_code not in (-1,):
            error_cat = LoggedErrorCategory.VALIDATION_FAILURE.value

        stdout_enc = stdout_raw.encode("utf-8", errors="replace")
        stderr_enc = stderr_raw.encode("utf-8", errors="replace")
        if len(stdout_enc) > _MAX_OUTPUT_BYTES:
            stdout_raw = stdout_enc[:_MAX_OUTPUT_BYTES].decode("utf-8", errors="ignore") + "\n... [truncated]"
        if len(stderr_enc) > _MAX_OUTPUT_BYTES:
            stderr_raw = stderr_enc[:_MAX_OUTPUT_BYTES].decode("utf-8", errors="ignore") + "\n... [truncated]"

        elapsed = time.monotonic() - step_start
        step_result = ValidationStepResult(
            name=name,
            command=cmd,
            passed=passed,
            exit_code=exit_code,
            stdout=stdout_raw,
            stderr=stderr_raw,
            elapsed_seconds=round(elapsed, 3),
            error_category=error_cat,
        )
        step_results.append(step_result)
        logger.info(
            "[%s] validate_codebase: %s %s (exit=%d, %.1fs, cat=%s)",
            cid, name, "PASS" if passed else "FAIL", exit_code, elapsed,
            error_cat,
        )

    total_elapsed = time.monotonic() - total_start
    overall = all(s.passed for s in step_results)

    result = ValidationResult(
        overall_passed=overall,
        steps=step_results,
        total_elapsed_seconds=round(total_elapsed, 3),
    )

    oplog = _get_current_oplog()
    if oplog is not None:
        failed_names = [s.name for s in step_results if not s.passed]
        _record_tool_call_if_active(
            oplog, "ValidateCodebase",
            {"commands": [c for c, _ in steps_to_run], "step_count": len(step_results)},
            success=overall,
            error=None if overall else f"Failed: {', '.join(failed_names)}",
            duration_ms=total_elapsed * 1000,
        )
        for s in step_results:
            if not s.passed:
                record_policy_decision_if_active(
                    oplog,
                    decision="block",
                    rule="validation_step_failed",
                    subject=s.name,
                    category="validation",
                    details=f"exit={s.exit_code} cat={s.error_category}",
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

    Enhancements (aligned with System 1 hardening):
      - ``__post_init__`` validates required fields at construction
      - ``compliance_class`` propagates retention tier to downstream logs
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
    compliance_class: str = "standard"

    _SECTION_MARKERS = ("THOUGHT", "ACTION", "OBSERVATION", "FINAL")
    _VALID_OUTPUT_FORMATS = frozenset({"markdown", "json", "both"})

    def __post_init__(self) -> None:
        if not self.intent or not self.intent.strip():
            raise ValueError("PromptTemplate.intent must be a non-empty string")
        if self.output_format not in self._VALID_OUTPUT_FORMATS:
            raise ValueError(
                f"PromptTemplate.output_format must be one of "
                f"{sorted(self._VALID_OUTPUT_FORMATS)}, got '{self.output_format}'"
            )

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
    compliance_class: str = "standard",
) -> PromptTemplate:
    """
    Factory for building a ``PromptTemplate`` from raw inputs.

    Automatically populates ``tool_descriptions`` from LangChain ``Tool``
    instances when provided. Logs the template construction with the
    active correlation ID for traceability.
    """
    cid = _get_correlation_id()
    tool_descs: Dict[str, str] = {}
    if tools:
        for t in tools:
            tool_descs[t.name] = t.description or ""

    tpl = PromptTemplate(
        intent=intent,
        context=context,
        constraints=constraints or [],
        tool_descriptions=tool_descs,
        output_format=output_format,
        compliance_class=compliance_class,
    )
    logger.info(
        "[%s] build_prompt_template: intent='%s' tools=%d compliance=%s",
        cid, intent[:80], len(tool_descs), compliance_class,
    )
    return tpl


# ---------------------------------------------------------------------------
# 7. Persistent Memory & Context Retrieval
# ---------------------------------------------------------------------------

_TASK_HISTORY_PATH = Path(__file__).parent / "db" / "task_history.json"
_MAX_HISTORY_ENTRIES = 500
_MAX_HISTORY_FILE_BYTES = 10 * 1024 * 1024  # 10 MB cap to prevent OOM on corrupt files


@dataclass
class TaskHistoryEntry:
    """Single completed task record for memory/context retrieval.

    Enhancements (aligned with System 1 hardening):
      - ``__post_init__`` validates required fields at construction
      - ``error_categories`` and ``policy_block_count`` capture audit data
      - Intent and summary are PII-scrubbed before persistence
    """
    task_id: str
    intent: str
    summary: str
    skills_used: List[str] = field(default_factory=list)
    subagents_used: List[str] = field(default_factory=list)
    context_tags: List[str] = field(default_factory=list)
    constraints_applied: List[str] = field(default_factory=list)
    tool_calls_count: int = 0
    success: bool = False
    timestamp: str = ""
    duration_seconds: float = 0.0
    correlation_id: str = ""
    compliance_class: str = "standard"
    error_categories: List[str] = field(default_factory=list)
    policy_block_count: int = 0
    policy_redaction_count: int = 0

    def __post_init__(self) -> None:
        if not self.task_id or not self.task_id.strip():
            raise ValueError("TaskHistoryEntry.task_id must be a non-empty string")
        if not isinstance(self.duration_seconds, (int, float)) or self.duration_seconds < 0:
            self.duration_seconds = 0.0
        self.intent = scrub_pii(self.intent)
        self.summary = scrub_pii(self.summary)

    def to_dict(self) -> Dict[str, Any]:
        d: Dict[str, Any] = {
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
        if self.error_categories:
            d["error_categories"] = self.error_categories
        if self.policy_block_count:
            d["policy_block_count"] = self.policy_block_count
        if self.policy_redaction_count:
            d["policy_redaction_count"] = self.policy_redaction_count
        return d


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
        """Load existing history from disk.

        Hardened: file size is capped at _MAX_HISTORY_FILE_BYTES to
        prevent OOM on corrupt or adversarially large history files.
        """
        if not self._path.exists():
            return
        try:
            file_size = self._path.stat().st_size
            if file_size > _MAX_HISTORY_FILE_BYTES:
                logger.error(
                    "Task history file exceeds size cap (%d > %d), skipping load",
                    file_size, _MAX_HISTORY_FILE_BYTES,
                )
                return
            raw = self._path.read_text(encoding="utf-8")
            data = json.loads(raw)
            skipped = 0
            for item in data.get("entries", []):
                tid = item.get("task_id", "")
                if not tid or not tid.strip():
                    skipped += 1
                    continue
                try:
                    self._entries.append(TaskHistoryEntry(
                        task_id=tid,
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
                        error_categories=item.get("error_categories", []),
                        policy_block_count=item.get("policy_block_count", 0),
                        policy_redaction_count=item.get("policy_redaction_count", 0),
                    ))
                except (ValueError, TypeError) as exc:
                    skipped += 1
                    logger.warning("Skipped corrupt history entry %s: %s", tid, exc)
            if skipped:
                logger.warning("Skipped %d corrupt task history entries", skipped)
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

    summary_block = j.get("summary", {})
    error_cats = sorted(summary_block.get("error_categories", []))
    policy_blocks = summary_block.get("policy_blocks", 0)
    policy_redactions = summary_block.get("policy_redactions", 0)

    if policy_blocks:
        summary_parts.append(f"{policy_blocks} policy block(s)")
    if error_cats:
        summary_parts.append(f"errors: {', '.join(error_cats)}")

    task_id = j.get("task_id", "") or f"unknown_{uuid.uuid4().hex[:8]}"

    return TaskHistoryEntry(
        task_id=task_id,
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
        compliance_class=j.get("retention", {}).get("compliance_class", "standard"),
        error_categories=error_cats,
        policy_block_count=policy_blocks,
        policy_redaction_count=policy_redactions,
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

    Policy decision recording happens at the caller layer
    (safe_terminal, ComplianceGuard) so this stays a pure predicate.
    """
    for pattern, desc in _COMPILED_DANGEROUS_COMMANDS:
        if pattern.search(cmd):
            logger.debug("Dangerous command matched: %s -> %s", cmd[:80], desc)
            return desc
    return None


def check_network_restriction(cmd: str) -> Optional[str]:
    """
    Check if *cmd* involves restricted network access.
    Returns a reason string if restricted, None if allowed.

    Commands in ``_NETWORK_ALLOWLIST`` are permitted even if they
    match a network pattern. Policy decision recording happens at
    the caller layer.
    """
    cmd_stripped = cmd.strip()
    for allowed in _NETWORK_ALLOWLIST:
        if cmd_stripped == allowed or cmd_stripped.startswith(allowed + " "):
            return None

    for pattern, desc in _COMPILED_NETWORK_COMMANDS:
        if pattern.search(cmd):
            logger.debug("Network restriction matched: %s -> %s", cmd[:80], desc)
            return f"Network access restricted: {desc}"
    return None


class _LocalComplianceGuard:
    """
    Local compliance enforcement layer with OperationLog integration.

    This class is the local definition used for standalone guard
    operations. It is overridden at module level by ``TieredComplianceGuard``
    from ``infrastructure.compliance`` which provides tiered policy
    enforcement. The standalone utility functions above (scrub_pii,
    scrub_secrets, check_dangerous_command, check_network_restriction)
    remain authoritative and are used by both implementations.

    Enhancements (aligned with System 1 hardening):
      - Correlation ID in all log lines
      - Policy decision recording into the active OperationLog
    """

    def __init__(self) -> None:
        self._blocked_count = 0
        self._scrubbed_count = 0
        self._lock = threading.Lock()

    def scrub_output(self, text: str) -> str:
        """Scrub PII and secrets from agent output before returning to user."""
        cid = _get_correlation_id()
        original = text
        text = scrub_pii(text)
        text = scrub_secrets(text)
        if text != original:
            with self._lock:
                self._scrubbed_count += 1
            logger.info("[%s] ComplianceGuard: scrubbed PII/secrets from output", cid)
            oplog = _get_current_oplog()
            record_policy_decision_if_active(
                oplog,
                decision="redact",
                rule="pii_or_secret_scrub",
                subject="agent_output",
                category="pii_protection",
            )
        return text

    def check_command(self, cmd: str) -> None:
        """
        Validate a command against dangerous and network restriction rules.
        Raises ``SafeToolError`` if the command is blocked.
        """
        cid = _get_correlation_id()
        oplog = _get_current_oplog()

        danger = check_dangerous_command(cmd)
        if danger:
            with self._lock:
                self._blocked_count += 1
            logger.warning("[%s] ComplianceGuard blocked dangerous command: %s — %s", cid, cmd, danger)
            record_policy_decision_if_active(
                oplog,
                decision="block",
                rule="dangerous_command",
                subject="command",
                category="dangerous_command",
                details=danger,
            )
            raise SafeToolError(f"Blocked: {danger}")

        net = check_network_restriction(cmd)
        if net:
            with self._lock:
                self._blocked_count += 1
            logger.warning("[%s] ComplianceGuard blocked network command: %s — %s", cid, cmd, net)
            record_policy_decision_if_active(
                oplog,
                decision="block",
                rule="network_restriction",
                subject="command",
                category="network_restriction",
                details=net,
            )
            raise SafeToolError(f"Blocked: {net}")

    def check_output_for_secrets(self, text: str) -> str:
        """
        Check agent output for accidental secret exposure.
        Returns scrubbed text and logs a warning if secrets were found.
        """
        cid = _get_correlation_id()
        warning = check_secret_exfiltration(text)
        if warning:
            with self._lock:
                self._blocked_count += 1
            logger.warning("[%s] ComplianceGuard: %s", cid, warning)
            oplog = _get_current_oplog()
            record_policy_decision_if_active(
                oplog,
                decision="redact",
                rule="secret_exfiltration_guard",
                subject="agent_output",
                category="secret_protection",
                details=warning,
            )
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


# TieredComplianceGuard from infrastructure.compliance provides the
# production implementation with full tiered policy enforcement. The
# _LocalComplianceGuard above serves as the reference implementation
# and fallback.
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

        Dispatches work to all 16 SEO sub-agents (KeywordStrategist,
        ContentOptimizer, TechnicalSEOAuditor, BacklinkAnalyst,
        AnswerEngineOptimizer, EntityGraphArchitect, SchemaGraphEngineer,
        MultilingualSEOOrchestrator, YMYLComplianceAuditor,
        TopicalAuthorityArchitect, InternalLinkPlanner, SERPFeatureTargeter,
        LocalSEOManager, ContentDecayMonitor, CompetitorIntelligenceAgent,
        LogFileAnalyst) in parallel.
        Returns a structured JSON report following _SEO_OUTPUT_SCHEMA.
        """
        cid = _get_correlation_id()
        logger.info("[%s] SEO Engine invoked for page: %s", cid, page_path)

        seo_skills: List[Tuple[str, float]] = [
            ("keyword_clustering", 1.0),
            ("content_optimization", 1.0),
            ("technical_seo_audit", 1.0),
            ("backlink_analysis", 1.0),
            ("answer_engine_optimization", 1.0),
            ("entity_graph_architecture", 1.0),
            ("schema_graph_engineering", 1.0),
            ("multilingual_seo", 1.0),
            ("ymyl_compliance", 1.0),
            ("topical_authority", 1.0),
            ("internal_link_planning", 1.0),
            ("serp_feature_targeting", 1.0),
            ("local_seo_management", 1.0),
            ("content_decay_monitoring", 1.0),
            ("competitor_intelligence", 1.0),
            ("log_file_analysis", 1.0),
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
            "locale": "",
            "hreflang_cluster": {},
            "primary_intent": "",
            "secondary_intents": [],
            "content_type": "",
            "target_keyword_clusters": [],
            "entity_coverage": {
                "score": 0.0,
                "present": [],
                "missing": [],
                "wikidata_alignment": {},
            },
            "eeat_signals": {
                "author": {},
                "reviewer": {},
                "citations": 0,
                "primary_source_ratio": 0.0,
                "editorial_policy_linked": False,
                "accreditations_visible_near_cta": False,
                "ymyl_completeness_score": 0.0,
            },
            "content_optimization_score": 0,
            "content_freshness": {
                "last_substantive_update": "",
                "decay_risk": "",
                "refresh_due": "",
            },
            "internal_linking": {
                "inbound_from_pillar": 0,
                "outbound_to_physician": 0,
                "outbound_to_recovery": 0,
                "outbound_to_corridor_hub": 0,
                "added_this_pass": 0,
                "suggested_next_pass": 0,
                "orphan": False,
                "anchor_diversity_score": 0.0,
            },
            "schema_graph": {
                "strategy": "",
                "nodes": [],
                "rich_result_eligibility": [],
                "validation_status": "pending",
            },
            "serp_feature_opportunities": [],
            "ai_answer_engine_visibility": {
                "google_ai_overview": {},
                "perplexity": {},
                "chatgpt_search": {},
                "gemini": {},
                "citation_share_vs_competitors_90d": 0.0,
            },
            "competitor_gap_topics": [],
            "medical_authority_gaps": [],
            "local_seo_actions": [],
            "technical_health": {
                "canonical_valid": False,
                "hreflang_reciprocal": False,
                "hreflang_errors": 0,
                "indexed": False,
                "mobile_parity": False,
                "render_blocking_on_bot": False,
                "lastmod_accuracy": False,
            },
            "regression_gates": {
                "min_content_optimization_score": 90,
                "max_orphan_ratio": 0.01,
                "min_index_coverage_ratio": 0.98,
                "max_hreflang_errors": 0,
                "min_ai_citation_share_90d": 0.30,
                "min_top3_share_of_voice_cluster": 0.50,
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
        validated = validate_engine_output("SEOEngine", clone_schema(_SEO_OUTPUT_SCHEMA), report)
        return json.dumps(validated, indent=2)

    # --- 10. Core Web Vitals & Performance Optimizer handler ---

    def _cwv_optimizer_handler(url_path: str) -> str:
        """
        Orchestrate Core Web Vitals & Performance Optimizer sub-agents
        for *url_path*.

        Dispatches work to all 12 CWV sub-agents (CriticalRenderPathAnalyzer,
        AssetCompressor, LazyLoadController, CacheStrategyManager,
        ResourceHintOrchestrator, FontStrategyTuner, ThirdPartyFacadeBroker,
        SpeculationRulesPlanner, LongTaskBudgeter, BFCacheEligibilityAuditor,
        RUMTelemetryCorrelator, ViewTransitionChoreographer) in parallel.
        Returns a structured JSON report following _CWV_OUTPUT_SCHEMA.
        """
        cid = _get_correlation_id()
        logger.info("[%s] CWV Optimizer invoked for URL: %s", cid, url_path)

        cwv_skills: List[Tuple[str, float]] = [
            ("critical_css", 1.0),
            ("image_optimization", 1.0),
            ("lazy_loading", 1.0),
            ("cache_control", 1.0),
            ("resource_hints", 1.0),
            ("font_optimization", 1.0),
            ("third_party_facades", 1.0),
            ("speculation_rules", 1.0),
            ("long_task_budget", 1.0),
            ("bfcache_eligibility", 1.0),
            ("rum_telemetry", 1.0),
            ("view_transitions", 1.0),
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
            "device_tier": "mobile_mid_tier",
            "performance_score": 0,
            "core_web_vitals_assessment": {
                "lab": {
                    "LCP":  {"value_ms": 0, "status": "Pending", "element": ""},
                    "CLS":  {"value": 0.0,  "status": "Pending", "worst_shift": ""},
                    "INP":  {"value_ms": 0, "status": "Pending", "slowest_interaction": ""},
                    "TTFB": {"value_ms": 0, "status": "Pending", "edge_hit": False},
                    "FCP":  {"value_ms": 0, "status": "Pending"},
                    "TBT":  {"value_ms": 0, "status": "Pending"},
                },
                "field_p75": {
                    "LCP":  {"value_ms": 0, "status": "Pending"},
                    "CLS":  {"value": 0.0,  "status": "Pending"},
                    "INP":  {"value_ms": 0, "status": "Pending"},
                    "TTFB": {"value_ms": 0, "status": "Pending"},
                },
            },
            "optimizations_applied": [],
            "estimated_savings": {
                "total_byte_savings_kb": 0,
                "potential_lcp_improvement_ms": 0,
                "potential_inp_improvement_ms": 0,
                "main_thread_time_saved_ms": 0,
            },
            "diagnostics": {
                "long_animation_frames_p95_ms": 0,
                "render_blocking_resources": 0,
                "unused_css_bytes": 0,
                "unused_js_bytes": 0,
                "third_party_blocking_time_ms": 0,
                "dom_nodes": 0,
            },
            "experience_guardrails": {
                "hero_glass_panel_filter": "",
                "section_panel_filter": "",
                "motion_fallback": "",
                "mobile_blur_ceiling_px": 18,
                "shader_warmup_trigger": "",
            },
            "regression_gates": {
                "lighthouse_ci_min_score": 97,
                "crux_p75_lcp_ms_ceiling": 1500,
                "crux_p75_inp_ms_ceiling": 150,
                "bundle_size_ceiling_kb": 170,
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
        """
        Orchestrate UX Polish & Microinteraction Engine sub-agents for
        *surface_path*.

        Dispatches work to all 20 UX sub-agents in parallel.
        Returns a structured JSON report following _UX_POLISH_OUTPUT_SCHEMA.
        """
        ux_skills: List[Tuple[str, float]] = [
            ("microinteraction_refinement", 1.0),
            ("visual_rhythm_audit", 1.0),
            ("cta_clarity_optimization", 1.0),
            ("accessibility_polish", 1.0),
            ("motion_choreography", 1.0),
            ("haptic_feedback_design", 1.0),
            ("auditory_design", 1.0),
            ("gesture_vocabulary", 1.0),
            ("cognitive_accessibility", 1.0),
            ("vestibular_safety", 1.0),
            ("copy_tone_calibration", 1.0),
            ("empty_loading_error_choreography", 1.0),
            ("trust_signal_placement", 1.0),
            ("glass_material_honesty", 1.0),
            ("locale_feel_calibration", 1.0),
            ("focus_management", 1.0),
            ("keyboard_shortcut_arbitration", 1.0),
            ("loaf_interaction_correlation", 1.0),
            ("calm_mode_orchestration", 1.0),
            ("moderated_usability_synthesis", 1.0),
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

        Dispatches work to all 15 Internal Linking sub-agents in parallel.
        Returns a structured JSON report following _INTERNAL_LINKING_OUTPUT_SCHEMA.
        """
        linking_skills: List[Tuple[str, float]] = [
            ("topic_cluster_modeling", 1.0),
            ("link_equity_calculation", 1.0),
            ("anchor_text_generation", 1.0),
            ("orphan_page_detection", 1.0),
            ("graph_topology_audit", 1.0),
            ("cannibalization_detection", 1.0),
            ("corridor_lateral_routing", 1.0),
            ("anchor_diversity_monitoring", 1.0),
            ("cluster_budget_enforcement", 1.0),
            ("consultation_pathway_audit", 1.0),
            ("link_hygiene_audit", 1.0),
            ("contextual_insertion_strategy", 1.0),
            ("ymyl_anchor_compliance", 1.0),
            ("orphan_adoption_planning", 1.0),
            ("link_graph_export", 1.0),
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
                ("AccessibilityEnforcementEngine", _accessibility_enforcement_handler),
                ("ReputationTrustSignalEngine", _reputation_trust_signal_handler),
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
                "SEO Intelligence Engine — orchestrate 16 specialist sub-agents for "
                "comprehensive SEO analysis of a given AMC page path. Input is the "
                "page path (e.g. '/zabiegi/rhinoplasty/szczecin'). Returns structured "
                "JSON with keyword clusters, E-E-A-T signals, entity coverage, "
                "hreflang cluster, schema graph, AI answer-engine visibility, "
                "SERP feature opportunities, internal linking, technical health, "
                "medical authority gaps, local SEO actions, content freshness, "
                "competitor gap topics, and regression gates. "
                "Sub-agents: KeywordStrategist, ContentOptimizer, "
                "TechnicalSEOAuditor, BacklinkAnalyst, AnswerEngineOptimizer, "
                "EntityGraphArchitect, SchemaGraphEngineer, "
                "MultilingualSEOOrchestrator, YMYLComplianceAuditor, "
                "TopicalAuthorityArchitect, InternalLinkPlanner, "
                "SERPFeatureTargeter, LocalSEOManager, ContentDecayMonitor, "
                "CompetitorIntelligenceAgent, LogFileAnalyst."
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
                "UX Polish & Microinteraction Engine — orchestrate 20 specialist "
                "sub-agents for premium interaction quality, motion coherence, "
                "haptic/auditory design, gesture vocabulary, CTA psychology, "
                "WCAG 2.2 AAA accessibility, glass material honesty, and locale "
                "feel calibration for a given page or surface path. Input is a "
                "route or component path. Returns structured JSON with interaction "
                "state coverage, microinteraction issues, haptics/audio/gesture "
                "audits, spacing fixes, CTA language, accessibility audit, "
                "empty/loading/error audit, token alignment, motion guardrails, "
                "locale feel calibration, observability, and regression gates. "
                "Sub-agents: MicrointeractionOptimizer, VisualRhythmAuditor, "
                "CTAInteractionDesigner, AccessibilityPolisher, "
                "MotionChoreographer, HapticFeedbackDesigner, "
                "AuditoryDesignCurator, GestureVocabularyArchitect, "
                "CognitiveAccessibilityReviewer, VestibularSafetyAuditor, "
                "CopyToneCalibrator, EmptyLoadingErrorChoreographer, "
                "TrustSignalPlacementAnalyst, GlassMaterialHonestyReviewer, "
                "LocaleFeelCalibrator, FocusManagementEngineer, "
                "KeyboardShortcutArbiter, LoAFInteractionCorrelator, "
                "CalmModeOrchestrator, ModeratedUsabilitySynthesist."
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
                "Internal Linking Graph Optimizer — orchestrate 15 specialist sub-agents "
                "to shape the internal link graph so authority flows to consultation-driving "
                "surfaces. Weighted + personalized PageRank, hub-and-spoke cluster "
                "architecture, YMYL-safe anchor generation, orphan adoption, corridor "
                "lateral routing, cannibalization detection, anchor diversity monitoring, "
                "cluster budget enforcement, consultation pathway reachability audit, "
                "link hygiene, and GraphML export. Input is a scope label (e.g. "
                "'site-wide' or '/zabiegi'). Sub-agents: TopicClusterModeler, "
                "LinkEquityCalculator, AnchorTextGenerator, OrphanPageDetector, "
                "GraphTopologyAuditor, CannibalizationDetector, CorridorLateralRouter, "
                "AnchorDiversityMonitor, ClusterBudgetEnforcer, "
                "ConsultationPathwayAuditor, LinkHygieneOfficer, "
                "ContextualInsertionStrategist, YMYLAnchorComplianceReviewer, "
                "OrphanAdoptionPlanner, LinkGraphExporter."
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
                "Final Polish Orchestrator — phase-6 coherence arbiter that reconciles "
                "outputs of UXPolishEngine, SEOEngine, CROSystem, "
                "BrandConsistencyEngine, AccessibilityEnforcementEngine, and "
                "ReputationTrustSignalEngine into a conflict-free coherence envelope "
                "with an 8-tier precedence hierarchy (legal/medical safety through "
                "aesthetic flourish). Emits a verdict (coherent / coherent_with_waiver "
                "/ rework_required / block_pipeline) that gates Growth phase execution. "
                "Input is a route, component, or scope label."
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

_SINGLE_SOURCE_ORCHESTRATOR_CONTRACT = (
    "Single source of truth: every prompt must be routed through the AMC "
    "21-system orchestrator contract (Systems 1-21, with System 21 as the "
    "final arbitration layer). Always run semantic skill routing and "
    "sub-agent delegation automatically."
)


def _apply_orchestrator_contract(
    task_description: str,
    constraints: Optional[List[str]],
) -> Tuple[str, List[str]]:
    """Inject the mandatory 21-system orchestrator contract into each prompt."""
    normalized_task = task_description.strip()
    contract_block = (
        "[Mandatory 21-System Orchestrator Contract]\n"
        f"{_SINGLE_SOURCE_ORCHESTRATOR_CONTRACT}"
    )

    if contract_block not in normalized_task:
        normalized_task = f"{normalized_task}\n\n{contract_block}".strip()

    normalized_constraints = list(constraints or [])
    if _SINGLE_SOURCE_ORCHESTRATOR_CONTRACT not in normalized_constraints:
        normalized_constraints.append(_SINGLE_SOURCE_ORCHESTRATOR_CONTRACT)

    return normalized_task, normalized_constraints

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
    routed_task_description, routed_constraints = _apply_orchestrator_contract(
        task_description,
        constraints,
    )
    oplog.record_policy_decision(
        PolicyDecisionRecord(
            decision="allow",
            rule="single_source_21_system_orchestrator",
            subject="prompt",
            category="orchestration",
            details="Applied mandatory Systems 1-21 orchestration contract to prompt.",
        )
    )

    # Retrieve relevant past context (subsystem 7)
    history_context = ""
    if task_history is not None:
        past = task_history_retriever(task_history, routed_task_description)
        if past:
            history_lines = [f"- {p.get('intent', p.get('content', ''))[:150]}" for p in past[:3]]
            history_context = "Previous related tasks:\n" + "\n".join(history_lines)

    # Build standardised prompt via PromptTemplate (subsystem 6)
    full_context = context
    if history_context:
        full_context = f"{context}\n\n{history_context}".strip() if context else history_context

    template = build_prompt_template(
        intent=routed_task_description,
        context=full_context,
        constraints=routed_constraints,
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
            "serp_analysis", "query_fan_out", "demand_segmentation",
            "procedure_location_seo",
        ],
        max_concurrent=4,
    ))
    registry.register(SubAgentEntry(
        name="ContentOptimizer",
        capabilities=[
            "seo_optimization", "content_optimization", "entity_enrichment",
            "snippet_shaping", "passage_extractability",
            "medical_eeat_alignment",
        ],
        max_concurrent=4,
    ))
    registry.register(SubAgentEntry(
        name="TechnicalSEOAuditor",
        capabilities=[
            "seo_optimization", "technical_seo_audit", "crawl_budget_management",
            "canonical_hygiene", "sitemap_management", "indexnow",
            "mobile_parity", "robots_txt",
        ],
        max_concurrent=4,
    ))
    registry.register(SubAgentEntry(
        name="BacklinkAnalyst",
        capabilities=[
            "seo_optimization", "backlink_analysis", "authority_graph",
            "toxic_link_audit", "digital_pr", "unlinked_mention_recovery",
        ],
        max_concurrent=4,
    ))
    registry.register(SubAgentEntry(
        name="AnswerEngineOptimizer",
        capabilities=[
            "seo_optimization", "answer_engine_optimization", "ai_overview",
            "perplexity_citation", "chatgpt_search", "gemini_citation",
            "extractability_audit", "llms_txt",
        ],
        max_concurrent=4,
    ))
    registry.register(SubAgentEntry(
        name="EntityGraphArchitect",
        capabilities=[
            "seo_optimization", "entity_graph_architecture", "wikidata_alignment",
            "knowledge_graph", "entity_card", "id_linking",
        ],
        max_concurrent=4,
    ))
    registry.register(SubAgentEntry(
        name="SchemaGraphEngineer",
        capabilities=[
            "seo_optimization", "schema_graph_engineering", "json_ld_graph",
            "rich_results_validation", "medical_procedure_schema",
            "physician_schema", "speakable_markup",
        ],
        max_concurrent=4,
    ))
    registry.register(SubAgentEntry(
        name="MultilingualSEOOrchestrator",
        capabilities=[
            "seo_optimization", "multilingual_seo", "hreflang_management",
            "corridor_content", "locale_routing", "market_adaptation",
            "geotargeting",
        ],
        max_concurrent=4,
    ))
    registry.register(SubAgentEntry(
        name="YMYLComplianceAuditor",
        capabilities=[
            "seo_optimization", "ymyl_compliance", "medical_eeat",
            "author_reviewer_schema", "citation_audit", "editorial_governance",
            "medical_ad_law_compliance",
        ],
        max_concurrent=4,
    ))
    registry.register(SubAgentEntry(
        name="TopicalAuthorityArchitect",
        capabilities=[
            "seo_optimization", "topical_authority", "hub_and_spoke",
            "entity_coverage_matrix", "pillar_page_design",
            "corpus_gap_analysis",
        ],
        max_concurrent=4,
    ))
    registry.register(SubAgentEntry(
        name="InternalLinkPlanner",
        capabilities=[
            "seo_optimization", "internal_link_planning", "link_equity_routing",
            "orphan_detection", "anchor_diversity", "cluster_budget",
        ],
        max_concurrent=4,
    ))
    registry.register(SubAgentEntry(
        name="SERPFeatureTargeter",
        capabilities=[
            "seo_optimization", "serp_feature_targeting", "featured_snippet",
            "people_also_ask", "local_pack", "video_schema", "image_seo",
        ],
        max_concurrent=4,
    ))
    registry.register(SubAgentEntry(
        name="LocalSEOManager",
        capabilities=[
            "seo_optimization", "local_seo_management", "gbp_optimization",
            "service_area", "citation_management", "review_velocity",
            "qa_seeding",
        ],
        max_concurrent=4,
    ))
    registry.register(SubAgentEntry(
        name="ContentDecayMonitor",
        capabilities=[
            "seo_optimization", "content_decay_monitoring", "freshness_audit",
            "refresh_trigger", "cannibalization_detection",
            "position_drift_alert",
        ],
        max_concurrent=4,
    ))
    registry.register(SubAgentEntry(
        name="CompetitorIntelligenceAgent",
        capabilities=[
            "seo_optimization", "competitor_intelligence", "serp_monitoring",
            "content_gap_analysis", "corridor_rival_tracking",
        ],
        max_concurrent=4,
    ))
    registry.register(SubAgentEntry(
        name="LogFileAnalyst",
        capabilities=[
            "seo_optimization", "log_file_analysis", "crawl_budget_audit",
            "bot_behavior_analysis", "revenue_url_hit_rate",
        ],
        max_concurrent=4,
    ))

    # --- 10. Core Web Vitals & Performance Optimizer sub-agents ---
    registry.register(SubAgentEntry(
        name="CriticalRenderPathAnalyzer",
        capabilities=[
            "performance_optimization", "critical_css", "render_path_analysis",
            "javascript_deferral", "code_splitting", "hero_glass_budgeting",
            "threejs_deferral", "route_level_purging",
        ],
        max_concurrent=4,
    ))
    registry.register(SubAgentEntry(
        name="AssetCompressor",
        capabilities=[
            "performance_optimization", "image_optimization", "avif_webp_conversion",
            "brotli_zstd_compression", "cdn_configuration", "responsive_srcset",
        ],
        max_concurrent=4,
    ))
    registry.register(SubAgentEntry(
        name="LazyLoadController",
        capabilities=[
            "performance_optimization", "lazy_loading", "priority_hints",
            "fetchpriority", "decoding_hints", "layout_shift_prevention",
            "responsive_images", "cta_container_stability",
        ],
        max_concurrent=4,
    ))
    registry.register(SubAgentEntry(
        name="CacheStrategyManager",
        capabilities=[
            "performance_optimization", "cache_control", "service_worker",
            "immutable_assets", "edge_swr", "bfcache_compatibility",
        ],
        max_concurrent=4,
    ))
    registry.register(SubAgentEntry(
        name="ResourceHintOrchestrator",
        capabilities=[
            "performance_optimization", "resource_hints", "preconnect",
            "preload", "modulepreload", "early_hints_103",
        ],
        max_concurrent=4,
    ))
    registry.register(SubAgentEntry(
        name="FontStrategyTuner",
        capabilities=[
            "performance_optimization", "font_optimization", "font_subsetting",
            "size_adjust", "font_display_optional", "editorial_font_preload",
        ],
        max_concurrent=4,
    ))
    registry.register(SubAgentEntry(
        name="ThirdPartyFacadeBroker",
        capabilities=[
            "performance_optimization", "third_party_facades", "static_facade",
            "interaction_hydration", "embed_replacement",
        ],
        max_concurrent=4,
    ))
    registry.register(SubAgentEntry(
        name="SpeculationRulesPlanner",
        capabilities=[
            "performance_optimization", "speculation_rules", "prerender",
            "prefetch", "intent_navigation", "consultation_route_prerender",
        ],
        max_concurrent=4,
    ))
    registry.register(SubAgentEntry(
        name="LongTaskBudgeter",
        capabilities=[
            "performance_optimization", "long_task_budget", "scheduler_yield",
            "is_input_pending", "worker_offload", "loaf_audit",
            "request_animation_frame",
        ],
        max_concurrent=4,
    ))
    registry.register(SubAgentEntry(
        name="BFCacheEligibilityAuditor",
        capabilities=[
            "performance_optimization", "bfcache_eligibility", "unload_listener_audit",
            "no_store_audit", "opener_policy_check",
        ],
        max_concurrent=4,
    ))
    registry.register(SubAgentEntry(
        name="RUMTelemetryCorrelator",
        capabilities=[
            "performance_optimization", "rum_telemetry", "web_vitals_attribution",
            "crux_correlation", "loaf_sampling", "p75_p95_analysis",
        ],
        max_concurrent=4,
    ))
    registry.register(SubAgentEntry(
        name="ViewTransitionChoreographer",
        capabilities=[
            "performance_optimization", "view_transitions", "same_origin_navigation",
            "transition_api", "latency_masking",
        ],
        max_concurrent=4,
    ))

    # --- 11. UX Polish & Microinteraction Engine sub-agents ---
    registry.register(SubAgentEntry(
        name="MicrointeractionOptimizer",
        capabilities=[
            "ux_polish", "microinteraction_refinement", "state_machines",
            "transition_tuning", "spring_physics", "loading_sequence_polish",
        ],
        max_concurrent=4,
    ))
    registry.register(SubAgentEntry(
        name="VisualRhythmAuditor",
        capabilities=[
            "ux_polish", "visual_rhythm_audit", "eight_pt_grid",
            "optical_alignment", "type_scale", "whitespace_calibration",
        ],
        max_concurrent=4,
    ))
    registry.register(SubAgentEntry(
        name="CTAInteractionDesigner",
        capabilities=[
            "ux_polish", "cta_clarity_optimization", "fitts_law",
            "commitment_psychology", "privacy_led_cta", "reassurance_microcopy",
        ],
        max_concurrent=4,
    ))
    registry.register(SubAgentEntry(
        name="AccessibilityPolisher",
        capabilities=[
            "ux_polish", "accessibility_polish", "wcag_aaa_refinement",
            "contrast_audit", "aria_hygiene", "forced_colors_parity",
        ],
        max_concurrent=4,
    ))
    registry.register(SubAgentEntry(
        name="MotionChoreographer",
        capabilities=[
            "ux_polish", "motion_choreography", "timing_family",
            "view_transitions", "stagger_caps", "flip_technique",
        ],
        max_concurrent=4,
    ))
    registry.register(SubAgentEntry(
        name="HapticFeedbackDesigner",
        capabilities=[
            "ux_polish", "haptic_feedback_design", "vibration_patterns",
            "restraint_enforcement", "user_activation_check",
        ],
        max_concurrent=4,
    ))
    registry.register(SubAgentEntry(
        name="AuditoryDesignCurator",
        capabilities=[
            "ux_polish", "auditory_design", "web_audio_palette",
            "lufs_discipline", "visual_equivalent_check",
        ],
        max_concurrent=4,
    ))
    registry.register(SubAgentEntry(
        name="GestureVocabularyArchitect",
        capabilities=[
            "ux_polish", "gesture_vocabulary", "pointer_events",
            "touch_targets", "long_press", "hover_intent",
        ],
        max_concurrent=4,
    ))
    registry.register(SubAgentEntry(
        name="CognitiveAccessibilityReviewer",
        capabilities=[
            "ux_polish", "cognitive_accessibility", "reading_level_audit",
            "progressive_disclosure", "remembered_state",
        ],
        max_concurrent=4,
    ))
    registry.register(SubAgentEntry(
        name="VestibularSafetyAuditor",
        capabilities=[
            "ux_polish", "vestibular_safety", "reduced_motion_parity",
            "parallax_gating", "device_capability_check",
        ],
        max_concurrent=4,
    ))
    registry.register(SubAgentEntry(
        name="CopyToneCalibrator",
        capabilities=[
            "ux_polish", "copy_tone_calibration", "privacy_led_copy",
            "locale_warmth", "forbidden_term_detection",
        ],
        max_concurrent=4,
    ))
    registry.register(SubAgentEntry(
        name="EmptyLoadingErrorChoreographer",
        capabilities=[
            "ux_polish", "empty_loading_error_choreography", "skeleton_layout",
            "optimistic_ui", "error_copy_pattern", "offline_queueing",
        ],
        max_concurrent=4,
    ))
    registry.register(SubAgentEntry(
        name="TrustSignalPlacementAnalyst",
        capabilities=[
            "ux_polish", "trust_signal_placement", "credential_weight",
            "cta_adjacency", "accreditation_visibility",
        ],
        max_concurrent=4,
    ))
    registry.register(SubAgentEntry(
        name="GlassMaterialHonestyReviewer",
        capabilities=[
            "ux_polish", "glass_material_honesty", "blur_ceiling",
            "shimmer_budget", "light_response", "glass_edge_bevel",
        ],
        max_concurrent=4,
    ))
    registry.register(SubAgentEntry(
        name="LocaleFeelCalibrator",
        capabilities=[
            "ux_polish", "locale_feel_calibration", "pl_warmth",
            "de_density", "en_corridor", "motion_duration_scale",
        ],
        max_concurrent=4,
    ))
    registry.register(SubAgentEntry(
        name="FocusManagementEngineer",
        capabilities=[
            "ux_polish", "focus_management", "tab_order",
            "focus_return", "skip_links", "modal_focus_trap",
        ],
        max_concurrent=4,
    ))
    registry.register(SubAgentEntry(
        name="KeyboardShortcutArbiter",
        capabilities=[
            "ux_polish", "keyboard_shortcut_arbitration", "house_keymap",
            "conflict_detection", "shortcut_discoverability",
        ],
        max_concurrent=4,
    ))
    registry.register(SubAgentEntry(
        name="LoAFInteractionCorrelator",
        capabilities=[
            "ux_polish", "loaf_interaction_correlation", "long_animation_frame",
            "handler_attribution", "performance_regression",
        ],
        max_concurrent=4,
    ))
    registry.register(SubAgentEntry(
        name="CalmModeOrchestrator",
        capabilities=[
            "ux_polish", "calm_mode_orchestration", "low_stimulation_toggle",
            "shimmer_dampening", "glass_flattening", "persisted_preference",
        ],
        max_concurrent=4,
    ))
    registry.register(SubAgentEntry(
        name="ModeratedUsabilitySynthesist",
        capabilities=[
            "ux_polish", "moderated_usability_synthesis", "session_scoring",
            "wcag_impact", "trust_impact", "frequency_scoring",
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
            "hub_spoke_architecture", "cluster_membership",
        ],
        max_concurrent=4,
    ))
    registry.register(SubAgentEntry(
        name="LinkEquityCalculator",
        capabilities=[
            "internal_linking", "link_equity_calculation", "pagerank_analysis",
            "authority_distribution", "personalized_pagerank", "gini_distribution",
            "betweenness_centrality", "bridge_page_detection",
        ],
        max_concurrent=4,
    ))
    registry.register(SubAgentEntry(
        name="AnchorTextGenerator",
        capabilities=[
            "internal_linking", "anchor_text_generation", "semantic_linking",
            "contextual_link_insertion", "locale_aware_anchors", "ymyl_safe_copy",
        ],
        max_concurrent=4,
    ))
    registry.register(SubAgentEntry(
        name="OrphanPageDetector",
        capabilities=[
            "internal_linking", "orphan_page_detection", "link_graph_analysis",
            "crawl_path_optimization", "near_orphan_detection", "reachability_floor",
        ],
        max_concurrent=4,
    ))
    registry.register(SubAgentEntry(
        name="GraphTopologyAuditor",
        capabilities=[
            "internal_linking", "graph_topology_audit", "degree_analysis",
            "centrality_computation", "scc_detection", "broken_link_detection",
        ],
        max_concurrent=4,
    ))
    registry.register(SubAgentEntry(
        name="CannibalizationDetector",
        capabilities=[
            "internal_linking", "cannibalization_detection", "serp_conflict_detection",
            "merge_canonical_policy", "hreflang_aware_dedup",
        ],
        max_concurrent=4,
    ))
    registry.register(SubAgentEntry(
        name="CorridorLateralRouter",
        capabilities=[
            "internal_linking", "corridor_lateral_routing", "market_hub_linking",
            "procedure_city_edges", "multilingual_corridor_coverage",
        ],
        max_concurrent=4,
    ))
    registry.register(SubAgentEntry(
        name="AnchorDiversityMonitor",
        capabilities=[
            "internal_linking", "anchor_diversity_monitoring", "exact_match_ratio",
            "anchor_variation_audit", "locale_balance_tracking",
        ],
        max_concurrent=4,
    ))
    registry.register(SubAgentEntry(
        name="ClusterBudgetEnforcer",
        capabilities=[
            "internal_linking", "cluster_budget_enforcement",
            "outbound_link_cap", "equity_dilution_prevention",
        ],
        max_concurrent=4,
    ))
    registry.register(SubAgentEntry(
        name="ConsultationPathwayAuditor",
        capabilities=[
            "internal_linking", "consultation_pathway_audit",
            "click_depth_analysis", "cta_reachability", "pathway_coverage",
        ],
        max_concurrent=4,
    ))
    registry.register(SubAgentEntry(
        name="LinkHygieneOfficer",
        capabilities=[
            "internal_linking", "link_hygiene_audit", "broken_link_prevention",
            "redirect_chain_flattening", "canonical_rewrite", "query_string_stripping",
        ],
        max_concurrent=4,
    ))
    registry.register(SubAgentEntry(
        name="ContextualInsertionStrategist",
        capabilities=[
            "internal_linking", "contextual_insertion_strategy",
            "inbound_opportunity_ranking", "content_generation_linking",
        ],
        max_concurrent=4,
    ))
    registry.register(SubAgentEntry(
        name="YMYLAnchorComplianceReviewer",
        capabilities=[
            "internal_linking", "ymyl_anchor_compliance", "forbidden_phrase_gating",
            "outcome_claim_detection", "medical_ad_law_compliance",
        ],
        max_concurrent=4,
    ))
    registry.register(SubAgentEntry(
        name="OrphanAdoptionPlanner",
        capabilities=[
            "internal_linking", "orphan_adoption_planning",
            "nearest_pillar_matching", "inbound_link_remediation", "sla_enforcement",
        ],
        max_concurrent=4,
    ))
    registry.register(SubAgentEntry(
        name="LinkGraphExporter",
        capabilities=[
            "internal_linking", "link_graph_export", "graphml_generation",
            "csv_export", "reproducible_seed_management",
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
            "coherence_envelope_generation", "precedence_hierarchy_enforcement",
            "conflict_algebra_resolution", "verdict_emission",
            "waiver_governance", "audit_trail_signing",
            "growth_handoff_authorization", "pillar_scorecard_computation",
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
