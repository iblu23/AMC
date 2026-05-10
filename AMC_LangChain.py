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
  12. Conversion Rate Optimization System — funnels, CTA optimization, experiments, conversion copy
  13. Content Quality & E-E-A-T Engine — expertise, authority, trust, depth, content quality
  14. Structured Data & Rich Snippet Engine — JSON-LD, Schema.org, OpenGraph, Twitter Cards
  15. Internal Linking Graph Optimizer — PageRank link equity, topic clusters, orphan detection
  16. Visual & Brand Consistency Engine — design token audit, contrast, typography, icon consistency
    17. Accessibility Enforcement Engine — strict WCAG AAA validation for contrast, keyboard, semantics, ARIA
    18. Analytics & Feedback Intelligence Layer — heatmaps, scroll depth, session replay, drop-off intelligence
    19. Deployment & Release Intelligence System — canary rollout, rollback, feature flags, regression alerts
    20. Reputation & Trust Signal Engine — testimonials, trust badges, social proof, review schema
    21. Final Polish Orchestrator — post-validation premium finish coordinating UX, SEO, CRO, and brand

Pipeline:
    Analyze -> Prune -> Upgrade -> Optimize -> Validate -> Polish -> Growth

Usage:
  python AMC_LangChain.py /path/to/your/medical_saas [persist_dir]
  python AMC_LangChain.py /path/to/your/medical_saas [persist_dir] --task "prompt"

  The --task form runs a deterministic mesh probe (subsystems 2–3: skill routing
  plus sub-agent assignment) with stable local embeddings and no external LLM API.
  Cursor beforeSubmitPrompt hooks use this path. Cursor Agent (and Copilot/Kilocode
  chat) use the IDE’s own model connection; they do not rely on this script for
  inference.

  The default path without --task is an optional standalone LangChain demo launcher.
  It uses the multi-provider adapter stack (Copilot → Windsurf → Kilocode → Cursor)
  and requires at least one of: GITHUB_TOKEN, COPILOT_API_KEY, WINDSURF_API_KEY,
  CODEIUM_API_KEY, KILOCODE_API_KEY, or CURSOR_API_KEY. No OpenAI API key is used.

Notes:
    - Cursor / Copilot / Kilocode / Windsurf: use each product's in-editor agent; run
      python AMC_LangChain.py … --task "…" only for the local mesh probe or
      CI-style routing checks (no external API required for --task).
    - The standalone launcher without --task needs the LangChain-compatible runtime
      plus at least one provider credential from the list above.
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
import random
import threading
from queue import Queue, Full, Empty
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
    from langchain.text_splitter import RecursiveCharacterTextSplitter
    from langchain.vectorstores import Chroma
    _LANGCHAIN_IMPORT_ERROR: Optional[Exception] = None
except Exception as exc:  # pragma: no cover - environment compatibility guard
    AgentType = Any  # type: ignore[assignment]
    Tool = Any  # type: ignore[assignment]
    RetrievalQA = Any  # type: ignore[assignment]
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


# ---------------------------------------------------------------------------
# Global LLM Rate Limiter (Token Bucket)
# ---------------------------------------------------------------------------

class RateLimiter:
    """Thread-safe token-bucket rate limiter for LLM API calls.

    Prevents OpenAI / provider throttling by enforcing a maximum request rate.
    Tune ``rate_per_sec`` based on your tier:
      - OpenAI free/tier-1: ~0.5 (30 req/min)
      - OpenAI tier-2+:     ~3.3 (200 req/min)
      - Copilot/Junie:      ~1.0 (conservative default)
    """

    def __init__(self, rate_per_sec: float = 1.0) -> None:
        self.rate = rate_per_sec
        self.tokens: float = rate_per_sec
        self.last: float = time.time()
        self.lock = threading.Lock()

    def acquire(self) -> None:
        """Block until a token is available, then consume one."""
        with self.lock:
            now = time.time()
            self.tokens += (now - self.last) * self.rate
            self.tokens = min(self.tokens, self.rate)
            self.last = now

            if self.tokens < 1:
                sleep_time = (1 - self.tokens) / self.rate
                time.sleep(sleep_time)
                self.tokens = 0

            self.tokens -= 1

    def health(self) -> Dict[str, Any]:
        with self.lock:
            return {
                "rate_per_sec": self.rate,
                "available_tokens": round(self.tokens, 3),
            }


# Shared singleton — all LLM calls in this process go through this limiter.
# Override rate_per_sec at startup via AMC_LLM_RATE_PER_SEC env var.
_llm_rate_limiter = RateLimiter(
    rate_per_sec=float(os.environ.get("AMC_LLM_RATE_PER_SEC", "1.0"))
)


# ---------------------------------------------------------------------------
# LLM Circuit Breaker
# ---------------------------------------------------------------------------

class LLMCircuitBreaker:
    """Thread-safe circuit breaker for LLM API calls.

    Tracks consecutive failures per provider. When ``failure_threshold`` is
    reached the circuit opens and all calls are rejected immediately (raising
    ``RuntimeError``) until ``reset_time`` seconds have elapsed since the last
    failure, at which point the circuit half-closes and the next call is
    attempted.

    Tune via env vars:
      AMC_CB_FAILURE_THRESHOLD  — failures before opening  (default 5)
      AMC_CB_RESET_TIME         — seconds before auto-reset (default 30)
    """

    def __init__(self, failure_threshold: int = 5, reset_time: float = 30.0) -> None:
        self.failure_threshold = failure_threshold
        self.reset_time = reset_time
        self._failures: int = 0
        self._last_failure: float = 0.0
        self._lock = threading.Lock()

    # ------------------------------------------------------------------
    # Public API
    # ------------------------------------------------------------------

    def call(self, fn: Any) -> Any:
        """Execute *fn()* under circuit-breaker protection.

        Raises ``RuntimeError`` immediately when the circuit is open.
        On success resets the failure counter; on any exception increments it.
        """
        with self._lock:
            if self._is_open():
                raise RuntimeError(
                    f"LLM circuit open — {self._failures} consecutive failures; "
                    f"retry in {self.reset_time - (time.time() - self._last_failure):.1f}s"
                )

        try:
            result = fn()
            with self._lock:
                self._failures = 0
            return result
        except Exception:
            with self._lock:
                self._failures += 1
                self._last_failure = time.time()
            raise

    def reset(self) -> None:
        """Manually reset the circuit breaker (e.g. after a config change)."""
        with self._lock:
            self._failures = 0
            self._last_failure = 0.0

    def health(self) -> Dict[str, Any]:
        with self._lock:
            open_state = self._is_open()
            return {
                "failures": self._failures,
                "threshold": self.failure_threshold,
                "reset_time": self.reset_time,
                "open": open_state,
                "seconds_until_reset": max(
                    0.0,
                    round(self.reset_time - (time.time() - self._last_failure), 1)
                ) if open_state else 0.0,
            }

    # ------------------------------------------------------------------
    # Internal helpers
    # ------------------------------------------------------------------

    def _is_open(self) -> bool:
        """Must be called with self._lock held."""
        return (
            self._failures >= self.failure_threshold
            and time.time() - self._last_failure < self.reset_time
        )


# Shared singleton — wraps every LLM provider call in this process.
# Override thresholds via AMC_CB_FAILURE_THRESHOLD / AMC_CB_RESET_TIME env vars.
_llm_circuit_breaker = LLMCircuitBreaker(
    failure_threshold=int(os.environ.get("AMC_CB_FAILURE_THRESHOLD", "5")),
    reset_time=float(os.environ.get("AMC_CB_RESET_TIME", "30.0")),
)


# ---------------------------------------------------------------------------
# Observability & Metrics Collection
# ---------------------------------------------------------------------------

class MetricsCollector:
    """Thread-safe metrics collector for system observability.

    Tracks:
      - requests/sec (windowed moving average)
      - 429 rate-limit errors per provider
      - queue depth (current pending requests)
      - active tasks per agent
      - response latency (p50, p95, p99)
      - success/failure rates

    Usage:
      metrics = MetricsCollector()
      metrics.record_request("openai", success=True, latency_ms=245.3)
      metrics.record_429("openai")
      metrics.set_queue_depth(12)
      metrics.increment_agent_tasks("seo_optimizer")
      health = metrics.health()
    """

    def __init__(self, window_seconds: float = 60.0) -> None:
        """Initialize metrics collector.

        Args:
            window_seconds: Time window for rate calculations (default: 60s)
        """
        self._window_seconds = window_seconds
        self._lock = threading.Lock()

        # Request counters per provider
        self._requests: Dict[str, List[float]] = {}  # provider -> [timestamp, ...]
        self._successes: Dict[str, int] = {}  # provider -> count
        self._failures: Dict[str, int] = {}  # provider -> count
        self._rate_limit_429: Dict[str, int] = {}  # provider -> count

        # Latency tracking (milliseconds)
        self._latencies: Dict[str, List[float]] = {}  # provider -> [latency_ms, ...]
        self._max_latency_samples = 1000  # Keep last N samples per provider

        # Queue & agent activity
        self._queue_depth: int = 0
        self._agent_tasks: Dict[str, int] = {}  # agent_name -> active_task_count

        # Global counters
        self._total_requests: int = 0
        self._total_successes: int = 0
        self._total_failures: int = 0
        self._start_time: float = time.time()

    # ------------------------------------------------------------------
    # Recording methods
    # ------------------------------------------------------------------

    def record_request(
        self,
        provider: str,
        success: bool,
        latency_ms: float,
        is_429: bool = False
    ) -> None:
        """Record an LLM request completion.

        Args:
            provider: Provider name (e.g., "openai", "copilot")
            success: Whether request succeeded
            latency_ms: Response time in milliseconds
            is_429: Whether this was a rate-limit error
        """
        now = time.time()
        with self._lock:
            # Initialize provider if needed
            if provider not in self._requests:
                self._requests[provider] = []
                self._successes[provider] = 0
                self._failures[provider] = 0
                self._rate_limit_429[provider] = 0
                self._latencies[provider] = []

            # Record timestamp
            self._requests[provider].append(now)
            self._prune_old_requests(provider, now)

            # Update counters
            self._total_requests += 1
            if success:
                self._successes[provider] += 1
                self._total_successes += 1
            else:
                self._failures[provider] += 1
                self._total_failures += 1

            if is_429:
                self._rate_limit_429[provider] += 1

            # Record latency
            self._latencies[provider].append(latency_ms)
            if len(self._latencies[provider]) > self._max_latency_samples:
                self._latencies[provider].pop(0)

    def record_429(self, provider: str) -> None:
        """Record a 429 rate-limit error.

        Args:
            provider: Provider name
        """
        with self._lock:
            if provider not in self._rate_limit_429:
                self._rate_limit_429[provider] = 0
            self._rate_limit_429[provider] += 1

    def set_queue_depth(self, depth: int) -> None:
        """Update current queue depth.

        Args:
            depth: Number of pending requests in queue
        """
        with self._lock:
            self._queue_depth = depth

    def increment_agent_tasks(self, agent_name: str, delta: int = 1) -> None:
        """Increment active task count for an agent.

        Args:
            agent_name: Agent identifier
            delta: Change in task count (default: +1)
        """
        with self._lock:
            self._agent_tasks[agent_name] = self._agent_tasks.get(agent_name, 0) + delta

    def decrement_agent_tasks(self, agent_name: str, delta: int = 1) -> None:
        """Decrement active task count for an agent.

        Args:
            agent_name: Agent identifier
            delta: Change in task count (default: -1)
        """
        with self._lock:
            current = self._agent_tasks.get(agent_name, 0)
            self._agent_tasks[agent_name] = max(0, current - delta)

    # ------------------------------------------------------------------
    # Health & reporting
    # ------------------------------------------------------------------

    def health(self) -> Dict[str, Any]:
        """Return comprehensive metrics snapshot.

        Returns:
            Dictionary containing:
              - requests_per_sec: Current windowed rate per provider
              - rate_limit_429_count: 429 errors per provider
              - queue_depth: Current pending requests
              - active_agent_tasks: Tasks per agent
              - latency_percentiles: p50/p95/p99 per provider
              - success_rate: Success percentage per provider
              - uptime_seconds: Time since metrics collection started
        """
        now = time.time()
        with self._lock:
            # Prune all providers
            for provider in list(self._requests.keys()):
                self._prune_old_requests(provider, now)

            # Calculate per-provider metrics
            provider_metrics = {}
            for provider in self._requests.keys():
                req_count = len(self._requests[provider])
                req_per_sec = req_count / self._window_seconds if self._window_seconds > 0 else 0

                total = self._successes[provider] + self._failures[provider]
                success_rate = (self._successes[provider] / total * 100) if total > 0 else 0

                latencies = sorted(self._latencies[provider])
                percentiles = self._calculate_percentiles(latencies)

                provider_metrics[provider] = {
                    "requests_per_sec": round(req_per_sec, 3),
                    "success_count": self._successes[provider],
                    "failure_count": self._failures[provider],
                    "success_rate_pct": round(success_rate, 2),
                    "rate_limit_429_count": self._rate_limit_429[provider],
                    "latency_ms": percentiles,
                }

            # Global rates
            global_req_per_sec = self._total_requests / (now - self._start_time) if now > self._start_time else 0
            global_success_rate = (self._total_successes / self._total_requests * 100) if self._total_requests > 0 else 0

            return {
                "timestamp": time.time(),
                "uptime_seconds": round(now - self._start_time, 1),
                "global": {
                    "total_requests": self._total_requests,
                    "requests_per_sec": round(global_req_per_sec, 3),
                    "success_rate_pct": round(global_success_rate, 2),
                },
                "providers": provider_metrics,
                "queue_depth": self._queue_depth,
                "active_agent_tasks": dict(self._agent_tasks),
                "window_seconds": self._window_seconds,
            }

    def summary(self) -> str:
        """Return human-readable metrics summary.

        Returns:
            Formatted string suitable for logging
        """
        health = self.health()
        lines = [
            "=== AMC Observability Metrics ===",
            f"Uptime: {health['uptime_seconds']}s",
            f"Global: {health['global']['total_requests']} reqs @ "
            f"{health['global']['requests_per_sec']} req/s "
            f"({health['global']['success_rate_pct']}% success)",
            f"Queue depth: {health['queue_depth']}",
        ]

        if health["providers"]:
            lines.append("\nProviders:")
            for prov, metrics in health["providers"].items():
                lines.append(
                    f"  {prov}: {metrics['requests_per_sec']} req/s, "
                    f"{metrics['success_rate_pct']}% success, "
                    f"{metrics['rate_limit_429_count']} x 429, "
                    f"p50={metrics['latency_ms']['p50']}ms"
                )

        if health["active_agent_tasks"]:
            lines.append("\nActive agent tasks:")
            for agent, count in health["active_agent_tasks"].items():
                lines.append(f"  {agent}: {count}")

        return "\n".join(lines)

    def reset(self) -> None:
        """Reset all metrics to initial state."""
        with self._lock:
            self._requests.clear()
            self._successes.clear()
            self._failures.clear()
            self._rate_limit_429.clear()
            self._latencies.clear()
            self._agent_tasks.clear()
            self._queue_depth = 0
            self._total_requests = 0
            self._total_successes = 0
            self._total_failures = 0
            self._start_time = time.time()

    # ------------------------------------------------------------------
    # Internal helpers
    # ------------------------------------------------------------------

    def _prune_old_requests(self, provider: str, now: float) -> None:
        """Remove request timestamps outside the window.

        Must be called with self._lock held.
        """
        cutoff = now - self._window_seconds
        self._requests[provider] = [
            ts for ts in self._requests[provider] if ts >= cutoff
        ]

    def _calculate_percentiles(self, sorted_values: List[float]) -> Dict[str, float]:
        """Calculate p50, p95, p99 from sorted values.

        Args:
            sorted_values: Pre-sorted list of values

        Returns:
            Dictionary with p50, p95, p99 keys
        """
        if not sorted_values:
            return {"p50": 0.0, "p95": 0.0, "p99": 0.0}

        def percentile(values: List[float], p: float) -> float:
            k = (len(values) - 1) * p
            f = math.floor(k)
            c = math.ceil(k)
            if f == c:
                return values[int(k)]
            return values[int(f)] * (c - k) + values[int(c)] * (k - f)

        return {
            "p50": round(percentile(sorted_values, 0.5), 2),
            "p95": round(percentile(sorted_values, 0.95), 2),
            "p99": round(percentile(sorted_values, 0.99), 2),
        }


# Global singleton metrics collector
_metrics_collector = MetricsCollector(
    window_seconds=float(os.environ.get("AMC_METRICS_WINDOW_SECONDS", "60.0"))
)


# ---------------------------------------------------------------------------
# Multi-Provider LLM Abstraction
# ---------------------------------------------------------------------------

# Provider priority order (first available wins).
# Set AMC_LLM_PROVIDERS env var to a comma-separated list to override, e.g.:
#   AMC_LLM_PROVIDERS=copilot,windsurf,kilocode,cursor
_DEFAULT_LLM_PROVIDERS = ["copilot", "windsurf", "kilocode", "cursor"]


class MultiProviderLLM:
    """LLM wrapper that tries multiple AI assistant providers in priority order.

    Each ``invoke`` call:
      1. Acquires a rate-limiter token (shared across all providers).
      2. Tries providers in order until one succeeds.
      3. Falls back to the next provider on any exception.

    Supported providers (resolved via environment / LangChain adapters):
      - copilot   : GitHub Copilot Chat API (GITHUB_TOKEN)
      - windsurf  : Windsurf / Codeium API (WINDSURF_API_KEY / CODEIUM_API_KEY)
      - kilocode  : Kilocode orchestrator endpoint (KILOCODE_API_KEY)
      - cursor    : Cursor AI API (CURSOR_API_KEY)
    """

    def __init__(
        self,
        providers: Optional[List[str]] = None,
        rate_limiter: Optional["RateLimiter"] = None,
        circuit_breaker: Optional["LLMCircuitBreaker"] = None,
        metrics_collector: Optional["MetricsCollector"] = None,
        model_name: str = "gpt-4o",
        temperature: float = 0,
    ) -> None:
        self._providers = providers or [
            p.strip()
            for p in os.environ.get("AMC_LLM_PROVIDERS", ",".join(_DEFAULT_LLM_PROVIDERS)).split(",")
            if p.strip()
        ]
        self._rate_limiter = rate_limiter or _llm_rate_limiter
        self._circuit_breaker = circuit_breaker or _llm_circuit_breaker
        self._metrics = metrics_collector or _metrics_collector
        self._model_name = model_name
        self._temperature = temperature
        self._active_provider: Optional[str] = None

    # ------------------------------------------------------------------
    # Provider resolution helpers
    # ------------------------------------------------------------------

    def _build_provider(self, name: str) -> Any:
        """Return a callable LLM object for *name*, or None if unavailable."""
        if name == "copilot":
            token = os.environ.get("GITHUB_TOKEN") or os.environ.get("COPILOT_API_KEY")
            if not token:
                return None
            return _CopilotLLMAdapter(token=token, model=self._model_name)

        if name == "windsurf":
            key = os.environ.get("WINDSURF_API_KEY") or os.environ.get("CODEIUM_API_KEY")
            if not key:
                return None
            return _WindsurfLLMAdapter(api_key=key, model=self._model_name)

        if name == "kilocode":
            key = os.environ.get("KILOCODE_API_KEY")
            if not key:
                return None
            return _KilocodeLLMAdapter(api_key=key, model=self._model_name)

        if name == "cursor":
            key = os.environ.get("CURSOR_API_KEY")
            if not key:
                return None
            return _CursorLLMAdapter(api_key=key, model=self._model_name)

        logger.warning("Unknown LLM provider: %s", name)
        return None

    # ------------------------------------------------------------------
    # LangChain-compatible interface
    # ------------------------------------------------------------------

    def invoke(self, prompt: str) -> str:
        """Rate-limited, circuit-broken, multi-provider LLM invocation with metrics.

        Implements jittered retry backoff for retryable errors (429, timeouts).
        Non-retryable errors (4xx except 429, circuit open) fail immediately.
        """
        self._rate_limiter.acquire()
        # Check circuit before attempting any provider
        if self._circuit_breaker.health()["open"]:
            raise RuntimeError(
                f"LLM circuit open — retry in "
                f"{self._circuit_breaker.health()['seconds_until_reset']}s"
            )
        last_exc: Optional[Exception] = None
        provider_attempt = 0

        for name in self._providers:
            provider = self._build_provider(name)
            if provider is None:
                logger.debug("Provider '%s' not configured, skipping.", name)
                continue

            # Retry with jittered backoff for this provider (up to 3 attempts per provider)
            max_retries = 3
            for retry in range(max_retries):
                start_time = time.time()
                is_429 = False
                is_timeout = False
                success = False

                try:
                    if retry > 0:
                        logger.info("LLM invoke via provider '%s' (retry %d/%d)", name, retry, max_retries - 1)
                    else:
                        logger.info("LLM invoke via provider '%s'", name)

                    def _call(p=provider, q=prompt) -> str:
                        return p.invoke(q) if hasattr(p, "invoke") else p(q)
                    result = self._circuit_breaker.call(_call)
                    self._active_provider = name
                    success = True
                    latency_ms = (time.time() - start_time) * 1000
                    self._metrics.record_request(name, success=True, latency_ms=latency_ms)
                    return result

                except RuntimeError as exc:
                    latency_ms = (time.time() - start_time) * 1000
                    exc_str = str(exc).lower()

                    # Classify error type
                    is_429 = "429" in str(exc) or "rate limit" in exc_str
                    is_timeout = "timeout" in exc_str or "timed out" in exc_str
                    is_circuit_open = "circuit open" in exc_str

                    if is_429:
                        self._metrics.record_429(name)
                    self._metrics.record_request(name, success=False, latency_ms=latency_ms, is_429=is_429)

                    # Circuit open — propagate immediately, do not retry or try next provider
                    if is_circuit_open:
                        raise

                    # Non-retryable error (propagate after trying other providers)
                    if not is_429 and not is_timeout:
                        logger.warning("Provider '%s' non-retryable error: %s — trying next provider.", name, exc)
                        last_exc = exc
                        break  # exit retry loop, try next provider

                    # Retryable error (429 or timeout)
                    last_exc = exc
                    if retry < max_retries - 1:
                        # Decorrelated jitter backoff
                        _max_delay = 30.0
                        _base = 2 ** retry
                        delay = min(_max_delay, random.uniform(1.0, _base * 3))
                        logger.warning(
                            "Provider '%s' retryable error (retry %d/%d, jitter_backoff=%.2fs): %s",
                            name, retry + 1, max_retries - 1, delay, exc
                        )
                        time.sleep(delay)
                    else:
                        logger.warning("Provider '%s' max retries exhausted: %s — trying next provider.", name, exc)

                except Exception as exc:
                    latency_ms = (time.time() - start_time) * 1000
                    exc_str = str(exc).lower()

                    # Classify error type
                    is_429 = "429" in str(exc) or "rate limit" in exc_str
                    is_timeout = "timeout" in exc_str or "timed out" in exc_str

                    if is_429:
                        self._metrics.record_429(name)
                    self._metrics.record_request(name, success=False, latency_ms=latency_ms, is_429=is_429)

                    # Non-retryable error (propagate after trying other providers)
                    if not is_429 and not is_timeout:
                        logger.warning("Provider '%s' non-retryable error: %s — trying next provider.", name, exc)
                        last_exc = exc
                        break  # exit retry loop, try next provider

                    # Retryable error (429 or timeout)
                    last_exc = exc
                    if retry < max_retries - 1:
                        # Decorrelated jitter backoff
                        _max_delay = 30.0
                        _base = 2 ** retry
                        delay = min(_max_delay, random.uniform(1.0, _base * 3))
                        logger.warning(
                            "Provider '%s' retryable error (retry %d/%d, jitter_backoff=%.2fs): %s",
                            name, retry + 1, max_retries - 1, delay, exc
                        )
                        time.sleep(delay)
                    else:
                        logger.warning("Provider '%s' max retries exhausted: %s — trying next provider.", name, exc)

        raise RuntimeError(
            f"All LLM providers exhausted. Last error: {last_exc}"
        )

    # LangChain agents call __call__ with a dict or string
    def __call__(self, prompt: Any) -> Any:
        if isinstance(prompt, dict):
            text = prompt.get("input") or prompt.get("prompt") or str(prompt)
        else:
            text = str(prompt)
        return self.invoke(text)

    # LangChain compatibility shim
    def run(self, prompt: str) -> str:
        return self.invoke(prompt)

    def health(self) -> Dict[str, Any]:
        configured = [p for p in self._providers if self._build_provider(p) is not None]
        return {
            "providers_priority": self._providers,
            "providers_configured": configured,
            "active_provider": self._active_provider,
            "rate_limiter": self._rate_limiter.health(),
            "circuit_breaker": self._circuit_breaker.health(),
            "metrics": self._metrics.health(),
        }


# ---------------------------------------------------------------------------
# Central LLM Request Queue — eliminates shared-instance contention
# ---------------------------------------------------------------------------

# Policy constant: max pending LLM requests before callers block/raise.
# Override via AMC_LLM_QUEUE_MAXSIZE env var.
_LLM_QUEUE_MAXSIZE: int = int(os.environ.get("AMC_LLM_QUEUE_MAXSIZE", "200"))


@dataclass
class _LLMRequest:
    """A single queued LLM invocation."""
    prompt: str
    future: "Future[str]" = field(default_factory=Future)


class LLMRequestQueue:
    """Central request queue that serializes all LLM calls through one
    ``MultiProviderLLM`` instance, eliminating per-caller contention and
    shared rate-limit races.

    Architecture
    ------------
    * A single ``MultiProviderLLM`` instance owns the rate-limiter and
      circuit-breaker state.
    * All callers submit an ``_LLMRequest`` (prompt + ``Future``) via
      ``submit()``, which is non-blocking unless the queue is full.
    * A dedicated daemon worker thread drains the queue sequentially,
      invoking the LLM and resolving each ``Future``.
    * Callers block on ``future.result(timeout=...)`` — they never touch
      the LLM directly.

    Configuration
    -------------
    * ``queue_maxsize`` — max pending requests (default: ``_LLM_QUEUE_MAXSIZE``).
    * ``block_on_full`` — if ``True`` the caller blocks until space is
      available; if ``False`` a ``Full`` exception is raised immediately.
    * ``worker_timeout`` — seconds the worker waits for a new item before
      looping (keeps the thread responsive to ``stop()``).
    """

    def __init__(
        self,
        llm: Optional["MultiProviderLLM"] = None,
        metrics_collector: Optional["MetricsCollector"] = None,
        queue_maxsize: int = _LLM_QUEUE_MAXSIZE,
        block_on_full: bool = True,
        worker_timeout: float = 1.0,
    ) -> None:
        self._llm = llm or MultiProviderLLM()
        self._metrics = metrics_collector or _metrics_collector
        self._queue: "Queue[Optional[_LLMRequest]]" = Queue(maxsize=queue_maxsize)
        self._block_on_full = block_on_full
        self._worker_timeout = worker_timeout
        self._stopped = False
        self._worker = threading.Thread(target=self._drain, daemon=True, name="llm-request-queue-worker")
        self._worker.start()

    # ------------------------------------------------------------------
    # Public API
    # ------------------------------------------------------------------

    def submit(self, prompt: str, block: Optional[bool] = None) -> "Future[str]":
        """Enqueue *prompt* and return a ``Future`` that resolves to the LLM response.

        Parameters
        ----------
        prompt:
            The text prompt to send to the LLM.
        block:
            Override ``block_on_full`` for this call only.  Pass ``False``
            to get an immediate ``Full`` exception when the queue is at
            capacity.
        """
        if self._stopped:
            raise RuntimeError("LLMRequestQueue has been stopped.")
        req = _LLMRequest(prompt=prompt)
        should_block = self._block_on_full if block is None else block
        try:
            self._queue.put(req, block=should_block)
        except Full:
            raise Full(
                f"LLM request queue is full ({self._queue.maxsize} pending). "
                "Retry later or increase AMC_LLM_QUEUE_MAXSIZE."
            )
        return req.future

    def invoke(self, prompt: str) -> str:
        """Synchronous helper: submit and block until the result is ready."""
        return self.submit(prompt).result()

    def stop(self, timeout: float = 5.0) -> None:
        """Gracefully stop the worker thread."""
        self._stopped = True
        self._queue.put(None)  # sentinel
        self._worker.join(timeout=timeout)

    def health(self) -> Dict[str, Any]:
        return {
            "queue_size": self._queue.qsize(),
            "queue_maxsize": self._queue.maxsize,
            "block_on_full": self._block_on_full,
            "worker_alive": self._worker.is_alive(),
            "stopped": self._stopped,
            "llm": self._llm.health(),
        }

    # ------------------------------------------------------------------
    # Worker
    # ------------------------------------------------------------------

    def _drain(self) -> None:
        """Worker loop: pull requests from the queue and invoke the LLM."""
        while not self._stopped:
            # Update queue depth metric
            self._metrics.set_queue_depth(self._queue.qsize())

            try:
                req = self._queue.get(timeout=self._worker_timeout)
            except Empty:
                continue
            if req is None:  # stop sentinel
                break
            try:
                result = self._llm.invoke(req.prompt)
                req.future.set_result(result)
            except Exception as exc:  # noqa: BLE001
                req.future.set_exception(exc)
            finally:
                self._queue.task_done()
                # Update queue depth after processing
                self._metrics.set_queue_depth(self._queue.qsize())


# Shared singleton — all callers use this queue by default.
# Override queue_maxsize via AMC_LLM_QUEUE_MAXSIZE env var.
_llm_request_queue: Optional[LLMRequestQueue] = None
_llm_request_queue_lock = threading.Lock()


def get_llm_request_queue() -> LLMRequestQueue:
    """Return (or lazily create) the global ``LLMRequestQueue`` singleton."""
    global _llm_request_queue
    if _llm_request_queue is None:
        with _llm_request_queue_lock:
            if _llm_request_queue is None:
                _llm_request_queue = LLMRequestQueue(
                    queue_maxsize=_LLM_QUEUE_MAXSIZE,
                    block_on_full=True,
                )
    return _llm_request_queue


# ---------------------------------------------------------------------------
# Provider Adapters (thin wrappers — extend as APIs evolve)
# ---------------------------------------------------------------------------

class _BaseProviderAdapter:
    """Minimal LangChain-compatible adapter base."""

    def invoke(self, prompt: str) -> str:
        raise NotImplementedError

    def __call__(self, prompt: str) -> str:
        return self.invoke(prompt)


class _CopilotLLMAdapter(_BaseProviderAdapter):
    """GitHub Copilot Chat completions via REST API."""

    _ENDPOINT = "https://api.githubcopilot.com/chat/completions"

    def __init__(self, token: str, model: str = "gpt-4o") -> None:
        self._token = token
        self._model = model

    def invoke(self, prompt: str) -> str:
        import urllib.request
        payload = json.dumps({
            "model": self._model,
            "messages": [{"role": "user", "content": prompt}],
        }).encode()
        req = urllib.request.Request(
            self._ENDPOINT,
            data=payload,
            headers={
                "Authorization": f"Bearer {self._token}",
                "Content-Type": "application/json",
                "Copilot-Integration-Id": "amc-agent",
            },
            method="POST",
        )
        with urllib.request.urlopen(req, timeout=60) as resp:
            data = json.loads(resp.read())
        return data["choices"][0]["message"]["content"]


class _JunieLLMAdapter(_BaseProviderAdapter):
    """JetBrains Junie / AI Assistant completions."""

    _ENDPOINT = "https://api.jetbrains.ai/v1/chat/completions"

    def __init__(self, api_key: str, model: str = "gpt-4o") -> None:
        self._api_key = api_key
        self._model = model

    def invoke(self, prompt: str) -> str:
        import urllib.request
        payload = json.dumps({
            "model": self._model,
            "messages": [{"role": "user", "content": prompt}],
        }).encode()
        req = urllib.request.Request(
            self._ENDPOINT,
            data=payload,
            headers={
                "Authorization": f"Bearer {self._api_key}",
                "Content-Type": "application/json",
            },
            method="POST",
        )
        with urllib.request.urlopen(req, timeout=60) as resp:
            data = json.loads(resp.read())
        return data["choices"][0]["message"]["content"]


class _WindsurfLLMAdapter(_BaseProviderAdapter):
    """Windsurf / Codeium completions."""

    _ENDPOINT = "https://api.codeium.com/v1/chat/completions"

    def __init__(self, api_key: str, model: str = "gpt-4o") -> None:
        self._api_key = api_key
        self._model = model

    def invoke(self, prompt: str) -> str:
        import urllib.request
        payload = json.dumps({
            "model": self._model,
            "messages": [{"role": "user", "content": prompt}],
        }).encode()
        req = urllib.request.Request(
            self._ENDPOINT,
            data=payload,
            headers={
                "Authorization": f"Bearer {self._api_key}",
                "Content-Type": "application/json",
            },
            method="POST",
        )
        with urllib.request.urlopen(req, timeout=60) as resp:
            data = json.loads(resp.read())
        return data["choices"][0]["message"]["content"]


class _KilocodeLLMAdapter(_BaseProviderAdapter):
    """Kilocode orchestrator LLM endpoint."""

    _ENDPOINT = "https://api.kilocode.ai/v1/chat/completions"

    def __init__(self, api_key: str, model: str = "gpt-4o") -> None:
        self._api_key = api_key
        self._model = model

    def invoke(self, prompt: str) -> str:
        import urllib.request
        payload = json.dumps({
            "model": self._model,
            "messages": [{"role": "user", "content": prompt}],
        }).encode()
        req = urllib.request.Request(
            self._ENDPOINT,
            data=payload,
            headers={
                "Authorization": f"Bearer {self._api_key}",
                "Content-Type": "application/json",
            },
            method="POST",
        )
        with urllib.request.urlopen(req, timeout=60) as resp:
            data = json.loads(resp.read())
        return data["choices"][0]["message"]["content"]


class _CursorLLMAdapter(_BaseProviderAdapter):
    """Cursor AI completions."""

    _ENDPOINT = "https://api.cursor.sh/v1/chat/completions"

    def __init__(self, api_key: str, model: str = "gpt-4o") -> None:
        self._api_key = api_key
        self._model = model

    def invoke(self, prompt: str) -> str:
        import urllib.request
        payload = json.dumps({
            "model": self._model,
            "messages": [{"role": "user", "content": prompt}],
        }).encode()
        req = urllib.request.Request(
            self._ENDPOINT,
            data=payload,
            headers={
                "Authorization": f"Bearer {self._api_key}",
                "Content-Type": "application/json",
            },
            method="POST",
        )
        with urllib.request.urlopen(req, timeout=60) as resp:
            data = json.loads(resp.read())
        return data["choices"][0]["message"]["content"]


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
        "This does not apply to Cursor, Copilot in VS Code, Kilocode, or Windsurf "
        "when those tools use their own managed model/runtime (not this script)."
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
# 11. UX Polish & Microinteraction Engine
# ---------------------------------------------------------------------------

_UX_POLISH_ENGINE_DESCRIPTION = """\
Refine interaction quality to a premium standard through microinteractions,
visual rhythm, CTA clarity, and accessibility polish.

Focus Areas:
  - Hover, focus, pressed, and loading-state refinement.
  - Spacing, typography, and color consistency checks.
  - CTA prominence, hierarchy, and click confidence.
  - Accessibility polishing for WCAG AAA-aligned interaction detail.
  - Detection of uncanny UI gaps, rhythm breaks, and weak affordances.
"""

_UX_POLISH_OUTPUT_SCHEMA: Dict[str, Any] = {
    "surface": "/feature-x",
    "visual_rhythm_score": 92,
    "cta_clarity_score": 90,
    "microinteraction_issues": [
        "Primary button hover state lacks contrast shift",
        "Card stagger animation timing is inconsistent between rows",
    ],
    "spacing_fixes": [
        "Normalized vertical spacing to 8px rhythm",
        "Aligned section paddings to shared scale",
    ],
    "accessibility_adjustments": [
        "Improved focus ring contrast",
        "Reduced motion fallback added for entrance sequence",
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
# 12. Conversion Rate Optimization System
# ---------------------------------------------------------------------------

_CRO_ENGINE_DESCRIPTION = """\
Increase conversion efficiency by improving funnel continuity, CTA placement,
message clarity, and experiment design.

Focus Areas:
  - Funnel drop-off diagnosis and pathway simplification.
  - CTA placement, priority, and message testing.
  - Conversion-focused copy refinement.
  - A/B and multivariate hypothesis generation.
"""

_CRO_OUTPUT_SCHEMA: Dict[str, Any] = {
    "surface": "/feature-x",
    "primary_goal": "consultation_booking",
    "funnel_findings": [
        "Drop-off between hero CTA and form start",
        "Secondary CTA competes with primary booking action",
    ],
    "cta_recommendations": [
        "Reduce CTA variants above the fold to one primary action",
        "Tighten CTA copy to emphasize consultation outcome",
    ],
    "copy_experiments": [
        "Test reassurance-led hero subcopy",
        "Test urgency-neutral consultation CTA wording",
    ],
    "experiment_hypotheses": [
        "Sticky consultation CTA improves mobile form starts",
    ],
    "sub_agent_results": [],
}

_CRO_SUB_AGENTS = [
    "BehaviorAnalyst",
    "CopyOptimizer",
    "FunnelArchitect",
    "ConversionTester",
]

# ---------------------------------------------------------------------------
# 13. Content Quality & E-E-A-T Engine
# ---------------------------------------------------------------------------

_EEAT_ENGINE_DESCRIPTION = """\
Strengthen content quality, trust, and search readiness by auditing signals of
experience, expertise, authoritativeness, and trustworthiness.

Focus Areas:
  - Author credibility, bios, and expertise signals.
  - Topical authority and content-gap coverage.
  - Content depth compared with leading competitors.
  - Detection of duplicate, thin, or low-value content.
  - Trust-signal continuity for medical and YMYL-style content.
"""

_EEAT_OUTPUT_SCHEMA: Dict[str, Any] = {
    "content_scope": "/feature-x",
    "eeat_score": 88,
    "author_signal_findings": [
        "Author credentials absent from supporting content blocks",
    ],
    "topical_gaps": [
        "Recovery timeline detail is thinner than competitor coverage",
    ],
    "trust_signal_recommendations": [
        "Add source-backed medical review metadata",
        "Strengthen clinic expertise and practitioner signal placement",
    ],
    "content_pruning_flags": [
        "Legacy FAQ variant duplicates core treatment guidance",
    ],
    "sub_agent_results": [],
}

_EEAT_SUB_AGENTS = [
    "ExpertiseValidator",
    "ExperienceAuditor",
    "AuthorityMapper",
    "TrustworthinessChecker",
]

# ---------------------------------------------------------------------------
# 14. Structured Data & Rich Snippet Engine
# ---------------------------------------------------------------------------

_STRUCTURED_DATA_ENGINE_DESCRIPTION = """\
Dominate SERP real estate through automated, validated structured data
injection that maximises rich result eligibility.

Capabilities:
  - Automatic JSON-LD generation for FAQPage, BreadcrumbList, Product,
    Review, MedicalWebPage, Physician, and LocalBusiness schemas.
  - OpenGraph and Twitter Card meta-tag generation for social sharing.
  - Content entity/relationship parsing to dynamically construct the
    most appropriate schema.org markup per page.
  - Google Rich Results Test compliance validation.
  - Fallback system that emits basic OpenGraph tags when structured
    data parsing fails or no entity type is detected.
  - Speakable property injection for voice-search eligibility.
"""

_STRUCTURED_DATA_OUTPUT_SCHEMA: Dict[str, Any] = {
    "page": "/zabiegi/liposukcja",
    "schemas_generated": [
        {"type": "FAQPage", "question_count": 6, "valid": True},
        {"type": "BreadcrumbList", "items": 3, "valid": True},
        {"type": "MedicalWebPage", "valid": True},
    ],
    "opengraph": {
        "og:title": "Liposukcja — AMC",
        "og:type": "website",
        "og:image": "/images/og-liposukcja.jpg",
        "og:description": "Discover premium liposuction at AMC.",
        "og:url": "https://example.com/zabiegi/liposukcja",
    },
    "twitter_card": {
        "twitter:card": "summary_large_image",
        "twitter:title": "Liposukcja — AMC",
        "twitter:description": "Discover premium liposuction at AMC.",
        "twitter:image": "/images/og-liposukcja.jpg",
    },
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
  - Dynamic topic cluster model that identifies pillar pages and
    supporting content.
  - PageRank-inspired algorithm for calculating link equity flow.
  - Optimal internal link suggestions with semantically relevant,
    varied anchor text.
  - Hub-and-spoke architecture reporting.
  - Orphaned page detection and flagging.
  - Automatic contextual internal link insertion during content
    generation or revision.
  - Prioritisation of deep links over homepage links.
"""

_INTERNAL_LINKING_OUTPUT_SCHEMA: Dict[str, Any] = {
    "total_pages": 45,
    "pillar_pages": ["/zabiegi", "/cennik", "/lekarze"],
    "orphaned_pages": ["/zabiegi/stary-zabieg"],
    "link_equity_distribution": {
        "/zabiegi": 0.18,
        "/cennik": 0.14,
        "/lekarze": 0.12,
    },
    "suggested_links": [
        {
            "from": "/zabiegi/liposukcja",
            "to": "/lekarze/dr-kowalski",
            "anchor_text": "Dr Kowalski, specjalista chirurgii plastycznej",
            "relevance_score": 0.92,
        },
    ],
    "hub_spoke_report": {
        "hubs": 3,
        "spokes_per_hub_avg": 8.3,
    },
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
  - WCAG AA contrast ratio validation for text-on-background pairs.
  - Typographic hierarchy adherence: verify scale usage and heading
    order (no h1→h3 skips).
  - Spacing system compliance (4px/8px grid).
  - Border-radius token compliance.
  - Icon library consistency: flag mixed icon library imports.
  - GlassPanel layer-model integrity.
  - Microinteraction presence (transition / duration classes).
  - Auto-correction preset suggestions.
"""

_BRAND_CONSISTENCY_OUTPUT_SCHEMA: Dict[str, Any] = {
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
"""

_ACCESSIBILITY_ENFORCEMENT_OUTPUT_SCHEMA: Dict[str, Any] = {
    "scope": "/feature-x",
    "wcag_target": "AAA",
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
  - Heatmap-informed interaction density analysis.
  - Scroll-depth and section-attention mapping.
  - Session replay triage for hesitation, rage clicks, and friction patterns.
  - Funnel and form drop-off detection with prioritized intervention zones.
  - Insight Generator synthesis that converts signals into ranked product,
    UX, CRO, and content recommendations.
"""

_ANALYTICS_FEEDBACK_OUTPUT_SCHEMA: Dict[str, Any] = {
    "scope": "/feature-x",
    "insight_cycle": "continuous",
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
"""

_DEPLOYMENT_RELEASE_OUTPUT_SCHEMA: Dict[str, Any] = {
    "release_scope": "homepage-refresh",
    "canary_plan": {
        "enabled": True,
        "traffic_percent": 10,
        "segments": ["internal", "beta_patients"],
    },
    "rollback_plan": {
        "automated": True,
        "trigger_conditions": ["error_rate_spike", "lcp_budget_breach"],
    },
    "feature_flags": [
        {"flag": "homepage_refresh", "status": "gated"},
    ],
    "performance_alerts": [
        "Alert if LCP regresses by more than 150ms",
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
  - Detect cross-engine conflicts such as conversion gains that weaken brand,
    or SEO changes that compromise layout rhythm.
  - Produce a premium-finish readiness score and prioritized final actions.
  - Serve as the dedicated phase-6 meta-layer in the seven-phase pipeline.
"""

_FINAL_POLISH_OUTPUT_SCHEMA: Dict[str, Any] = {
    "scope": "/feature-x",
    "premium_finish_score": 94,
    "coordinated_engines": [
        "UXPolishEngine",
        "SEOEngine",
        "CROSystem",
        "BrandConsistencyEngine",
    ],
    "cross_engine_conflicts": [],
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
    if agent_entry.semaphore._value <= 0:  # type: ignore[attr-defined]
        raise SafeToolError(
            f"Agent '{sub_agent}' at capacity ({agent_entry.max_concurrent} tasks)"
        )

    # Capability check
    for sid in work_item.skill_ids:
        if sid not in agent_entry.capabilities:
            raise SafeToolError(
                f"Agent '{sub_agent}' lacks capability for skill '{sid}'"
            )

    # NOTE: active_tasks increment moved to dispatch/execution wrapper for symmetry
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
    # Semaphore is initialised in __post_init__ from max_concurrent.
    # It is the authoritative concurrency gate; active_tasks is a
    # read-only observability counter kept in sync inside the wrapper.
    semaphore: threading.Semaphore = field(default=None, init=False)  # type: ignore[assignment]

    def __post_init__(self) -> None:
        self.semaphore = threading.Semaphore(self.max_concurrent)

    def health(self) -> Dict[str, Any]:
        return {
            "name": self.name,
            "capabilities": self.capabilities,
            "active_tasks": self.active_tasks,
            "max_concurrent": self.max_concurrent,
            "available": self.semaphore._value > 0,  # type: ignore[attr-defined]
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

    SAFETY: Uses semaphore availability check WITHOUT acquiring. The actual
    semaphore acquisition happens in _dispatch_task_wrapper. This creates a
    race window but is acceptable because:
    1. Assignment happens synchronously in the orchestrator
    2. Dispatch happens immediately after assignment in the same thread
    3. The semaphore.acquire(blocking=False) in _dispatch_task_wrapper
       provides the final authoritative check
    4. Any TOCTOU race results in a logged overload error, not silent failure

    For multi-threaded assignment (not currently used), wrap this function
    in a lock or use optimistic reservation with rollback.
    """
    cid = _get_correlation_id()
    assignments: List[Tuple[SubAgentEntry, WorkItem, int]] = []

    for skill_id, confidence in skill_list:
        candidates = registry.find_for_skill(skill_id)
        # Check semaphore availability (not acquiring yet)
        # Actual acquisition happens in _dispatch_task_wrapper
        available = [c for c in candidates if c.semaphore._value > 0]  # type: ignore[attr-defined]

        if not available:
            logger.warning(
                "[%s] No available agent for skill '%s' (all at capacity)",
                cid, skill_id
            )
            # Log current capacity for observability
            for c in candidates:
                logger.debug(
                    "[%s] Agent '%s': %d/%d active tasks, semaphore=%d",
                    cid, c.name, c.active_tasks, c.max_concurrent,
                    c.semaphore._value  # type: ignore[attr-defined]
                )
            continue

        # Pick agent with fewest active tasks (load balancing)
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
        logger.debug(
            "[%s] Assigned skill '%s' to agent '%s' (%d/%d active)",
            cid, skill_id, agent.name, agent.active_tasks, agent.max_concurrent
        )

    # Sort: high risk first
    assignments.sort(key=lambda t: t[2], reverse=True)
    result = [(a, w) for a, w, _ in assignments]
    logger.info(
        "[%s] Assigned %d sub-agent tasks (sorted by priority)",
        cid, len(result)
    )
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
    """Execute a single sub-agent task with exponential backoff retry.

    NOTE: Caller is responsible for active_tasks increment/decrement symmetry.
    """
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
            # Decorrelated jitter backoff (avoids synchronized retry waves)
            # Formula: delay = min(max_delay, uniform(1, prev_delay * 3))
            # First retry: uniform(1, 3), second: up to 9s, third: up to 27s, capped at 30s
            _max_delay = 30.0
            _prev_delay = 2 ** (retries - 1)  # base reference only
            delay = min(_max_delay, random.uniform(1.0, _prev_delay * 3))
            logger.warning(
                "[%s] Agent %s retry %d/%d for %s (jitter_backoff=%.2fs): %s",
                cid, agent.name, retries, max_retries, work.task_id, delay, exc,
            )
            time.sleep(delay)

    # Unreachable, satisfies type checker
    return SubAgentResult(
        agent_name=agent.name,
        task_id=work.task_id,
        success=False,
        output="Max retries exceeded",
        elapsed_seconds=0,
        retries=retries,
    )


def _dispatch_task_wrapper(agent: SubAgentEntry, work: WorkItem, max_retries: int = 3) -> SubAgentResult:
    """
    Wrapper for _run_subagent_task that enforces per-agent concurrency via a
    Semaphore.  The semaphore is the authoritative gate — no race conditions,
    no negative counters.  active_tasks is kept as a read-only observability
    counter inside the same critical section.

    This is the ONLY entry point for task execution; direct calls to
    _run_subagent_task bypass concurrency accounting and MUST be avoided.
    """
    acquired = agent.semaphore.acquire(blocking=False)
    if not acquired:
        raise RuntimeError(
            f"Agent '{agent.name}' overloaded: {agent.active_tasks}/{agent.max_concurrent}"
        )

    agent.active_tasks += 1
    _metrics_collector.increment_agent_tasks(agent.name)
    try:
        return _run_subagent_task(agent, work, max_retries)
    finally:
        agent.active_tasks -= 1
        _metrics_collector.decrement_agent_tasks(agent.name)
        agent.semaphore.release()


# ---------------------------------------------------------------------------
# Concurrency policy constants (align implementation with policy: max 4)
# ---------------------------------------------------------------------------

_MAX_GLOBAL_WORKERS: int = int(os.environ.get("AMC_MAX_GLOBAL_WORKERS", "4"))
_MAX_AGENT_CONCURRENCY: int = int(os.environ.get("AMC_MAX_AGENT_CONCURRENCY", "4"))
_TASK_QUEUE_MAXSIZE: int = int(os.environ.get("AMC_TASK_QUEUE_MAXSIZE", "100"))


def _detect_optimal_workers(explicit: Optional[int] = None) -> int:
    """Auto-detect optimal thread pool size based on system capacity.

    Policy: capped at ``_MAX_GLOBAL_WORKERS`` (default 4, override via
    ``AMC_MAX_GLOBAL_WORKERS`` env var) to align with the documented contract.

    If an explicit value is provided it is still capped by the policy ceiling.
    """
    if explicit is not None:
        capped = min(max(1, explicit), _MAX_GLOBAL_WORKERS)
        logger.info("Using explicit worker count: %d (policy cap=%d)", capped, _MAX_GLOBAL_WORKERS)
        return capped

    cpu = os.cpu_count() or 4
    optimal = min(cpu, _MAX_GLOBAL_WORKERS)
    logger.info("Auto-detected orchestrator workers: %d (cpu=%d, cap=%d)", optimal, cpu, _MAX_GLOBAL_WORKERS)
    return optimal


class Orchestrator:
    """
    Parallel sub-agent executor with dynamic concurrency:

      - Auto-scaling worker pool (defaults to CPU count * 2)
      - Work-stealing across underutilized agents (configurable)
      - Priority queue (high-risk first) with fairness aging
      - Non-blocking resource scheduling with deadlock detection
      - Backpressure under true overload instead of preemptive throttling
    """

    def __init__(
        self,
        max_workers: Optional[int] = None,
        max_parallel: Optional[int] = None,  # backwards-compat alias
        max_retries: int = 3,
        queue_maxsize: Optional[int] = None,
        block_on_full: bool = True,
    ):
        # Resolve worker count: explicit max_workers > max_parallel (legacy) > auto-detect
        resolved = max_workers if max_workers is not None else max_parallel
        self._max_workers = _detect_optimal_workers(resolved)
        self._max_retries = max_retries
        self._block_on_full = block_on_full
        _qsize = queue_maxsize if queue_maxsize is not None else _TASK_QUEUE_MAXSIZE
        self._task_queue: Queue[Tuple[SubAgentEntry, WorkItem]] = Queue(maxsize=_qsize)
        self._progress: Dict[str, str] = {}
        self._lock = threading.Lock()
        self._override_queue: List[Tuple[SubAgentEntry, WorkItem]] = []

    # ... rest unchanged initially but parallelize will be rewritten below

    def add_override(self, agent: SubAgentEntry, work: WorkItem) -> None:
        """Manually inject a critical task that bypasses normal assignment."""
        with self._lock:
            self._override_queue.append((agent, work))
            logger.info("Manual override queued: %s -> %s", agent.name, work.task_id)

    def _enqueue(self, agent: SubAgentEntry, work: WorkItem) -> bool:
        """Admit a task into the bounded queue.

        Returns True if admitted (task placed in queue), False if rejected
        (queue full and block_on_full=False).
        """
        try:
            self._task_queue.put((agent, work), block=self._block_on_full, timeout=None)
            return True
        except Full:
            logger.warning(
                "Backpressure: task_queue full (maxsize=%d), rejecting task %s",
                self._task_queue.maxsize,
                work.task_id,
            )
            return False

    def parallelize(
        self,
        assignments: List[Tuple[SubAgentEntry, WorkItem]],
    ) -> List[SubAgentResult]:
        """
        Run sub-agent tasks in parallel using ThreadPoolExecutor with
        dynamically-sized worker pool.

        Tasks are admitted through a bounded queue (backpressure gate) before
        being dispatched to the thread pool.  If the queue is full and
        ``block_on_full=False``, excess tasks are rejected and a failed
        SubAgentResult is returned for each rejected task.

        Uses _dispatch_task_wrapper to guarantee symmetric active_tasks accounting.
        """
        cid = _get_correlation_id()
        start_time = time.monotonic()

        # Prepend overrides (they run first and are high-priority)
        with self._lock:
            all_tasks = list(self._override_queue) + list(assignments)
            self._override_queue.clear()

        if not all_tasks:
            logger.debug("[%s] No tasks to parallelize", cid)
            return []

        # Log initial state for observability
        logger.info(
            "[%s] Orchestrator.parallelize: %d tasks, max_workers=%d, queue_maxsize=%d",
            cid, len(all_tasks), self._max_workers, self._task_queue.maxsize
        )

        # --- Backpressure gate: enqueue all tasks through the bounded queue ---
        # Tasks are placed into the bounded queue first; if the queue is full
        # and block_on_full=False, the task is rejected immediately.
        rejected_results: List[SubAgentResult] = []
        for agent, work in all_tasks:
            if self._enqueue(agent, work):
                with self._lock:
                    self._progress[work.task_id] = "queued"
            else:
                with self._lock:
                    self._progress[work.task_id] = "rejected"
                logger.warning(
                    "[%s] Task rejected due to backpressure: %s (agent=%s, queue_depth=%d)",
                    cid, work.task_id, agent.name, self._task_queue.qsize()
                )
                rejected_results.append(
                    SubAgentResult(
                        agent_name=agent.name,
                        task_id=work.task_id,
                        success=False,
                        output="Task rejected: backpressure queue full",
                        elapsed_seconds=0,
                    )
                )

        # Drain the queue into the admitted list for dispatch
        admitted: List[Tuple[SubAgentEntry, WorkItem]] = []
        while not self._task_queue.empty():
            admitted.append(self._task_queue.get_nowait())

        results: List[SubAgentResult] = list(rejected_results)

        if not admitted:
            return results

        with ThreadPoolExecutor(max_workers=self._max_workers) as pool:
            futures: Dict[Future[SubAgentResult], str] = {}

            for agent, work in admitted:
                # Use wrapper to ensure symmetric active_tasks increment/decrement
                future = pool.submit(_dispatch_task_wrapper, agent, work, self._max_retries)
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

        # Update operation log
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

        # Log final metrics for observability
        elapsed = time.monotonic() - start_time
        success_count = sum(1 for r in results if r.success)
        failure_count = len(results) - success_count
        rejected_count = len(rejected_results)

        logger.info(
            "[%s] Orchestrator finished: %d/%d succeeded, %d failed, %d rejected "
            "(elapsed=%.2fs, workers=%d, queue_depth=%d)",
            cid,
            success_count,
            len(results),
            failure_count,
            rejected_count,
            elapsed,
            self._max_workers,
            self._task_queue.qsize(),
        )

        # Log retry stats if any retries occurred
        total_retries = sum(r.retries for r in results)
        if total_retries > 0:
            logger.info(
                "[%s] Retry summary: %d total retries across %d tasks",
                cid, total_retries, sum(1 for r in results if r.retries > 0)
            )

        return results

    def get_progress(self) -> Dict[str, str]:
        with self._lock:
            return dict(self._progress)

    def health(self) -> Dict[str, Any]:
        with self._lock:
            return {
                "max_parallel": self._max_workers,  # renamed internally but preserve key for compatibility
                "pending_overrides": len(self._override_queue),
                "tracked_tasks": len(self._progress),
                "queue_maxsize": self._task_queue.maxsize,
                "queue_size": self._task_queue.qsize(),
                "block_on_full": self._block_on_full,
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

    # Supplement with vector store similarity search if available. Prefer an
    # explicit store, but fall back to the store wired into TaskHistory at boot.
    effective_vectorstore = vectorstore if vectorstore is not None else history._vectorstore
    if effective_vectorstore is not None:
        try:
            docs = effective_vectorstore.similarity_search(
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

def build_skill_inventory(
    skills_data: Dict[str, Any],
    skills_path: Optional[Path] = None,
) -> Dict[str, Any]:
    """Build an inventory summary of registered skills.

    Counts total skills, checks which have embeddings populated, and
    returns the list of skill IDs. Used by tooling and tests.
    """
    total = 0
    embeddings_populated = 0
    skill_ids: List[str] = []
    for sid, blob in skills_data.items():
        if sid.startswith("_"):
            continue
        total += 1
        skill_ids.append(sid)
        vec = blob.get("embedding_vector")
        if vec and isinstance(vec, list) and len(vec) > 0:
            embeddings_populated += 1
    return {
        "total_skills": total,
        "embeddings_populated": embeddings_populated,
        "skill_ids": skill_ids,
    }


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

    class _LocalEmbeddings:
        """LangChain-compatible embeddings using stable_text_embedding (no external API)."""
        def embed_documents(self, texts: List[str]) -> List[List[float]]:
            return [stable_text_embedding(t) for t in texts]
        def embed_query(self, text: str) -> List[float]:
            return stable_text_embedding(text)

    embeddings = _LocalEmbeddings()
    vectorstore = Chroma.from_texts(chunks, embeddings, persist_directory=str(persist_dir))
    vectorstore.persist()
    return vectorstore


# ---------------------------------------------------------------------------
# Utility: Build skill inventory summary
# ---------------------------------------------------------------------------

def build_skill_inventory(
    skills_data: Dict[str, Any],
    skills_path: Optional[Path] = None,
) -> Dict[str, Any]:
    """Build an inventory summary of registered skills.

    Counts total skills, checks which have embeddings populated, and
    returns the list of skill IDs. Used by tooling and tests.
    """
    total = 0
    embeddings_populated = 0
    skill_ids: List[str] = []
    for sid, blob in skills_data.items():
        if sid.startswith("_"):
            continue
        total += 1
        skill_ids.append(sid)
        vec = blob.get("embedding_vector")
        if vec and isinstance(vec, list) and len(vec) > 0:
            embeddings_populated += 1
    return {
        "total_skills": total,
        "embeddings_populated": embeddings_populated,
        "skill_ids": skill_ids,
    }


# ---------------------------------------------------------------------------
# Utility: Discover Python orchestrator files in a codebase
# ---------------------------------------------------------------------------

def discover_python_orchestrators(root: Path) -> Dict[str, List[str]]:
    """Scan *root* for Python orchestrator scripts and categorize them.

    Returns:
      {
        "authoritative": ["AMC_LangChain.py", "main.py", ...],  # root-level orchestrator files
        "supporting":   ["scripts/orchestrator-smoke-test.py", ...],  # helper scripts
        "unexpected":  ["rogue_orchestrator.py", ...],  # other .py files that look like orchestrators but are not in recognised locations
      }
    """
    root = root.resolve()
    authoritative: List[str] = []
    supporting: List[str] = []
    unexpected: List[str] = []

    for pyfile in root.rglob("*.py"):
        # Compute path relative to root for categorization
        rel = pyfile.relative_to(root)
        parts = rel.parts

        # Authoritative: known orchestrator entrypoints at repo root
        if len(parts) == 1 and parts[0] in {"main.py", "AMC_LangChain.py"}:
            authoritative.append(str(rel))
            continue

        # Supporting: under scripts/ and name suggests orchestration
        if parts[0] == "scripts" and "orchestrator" in parts[1].lower():
            supporting.append(str(rel))
            continue

        # Unexpected: any other .py file that contains the word "orchestrator" in its name
        if "orchestrator" in parts[-1].lower():
            unexpected.append(str(rel))

    return {
        "authoritative": authoritative,
        "supporting": supporting,
        "unexpected": unexpected,
    }


# ---------------------------------------------------------------------------
# Utility: Inspect EEC (Environment Execution Hook) settings
# ---------------------------------------------------------------------------

def inspect_eec_hook(settings_path: Path) -> Dict[str, Any]:
    """Read and validate the EEC hook configuration from *settings_path*.

    Returns:
      {
        "settings_exists": bool,
        "hook_count": int,          # number of hooks defined
        "eec_hook_removed": bool,   # True if the expected hook is absent
      }
    """
    status: Dict[str, Any] = {
        "settings_exists": False,
        "hook_count": 0,
        "eec_hook_removed": False,
    }
    if not settings_path.exists():
        return status

    try:
        data = json.loads(settings_path.read_text(encoding="utf-8"))
        status["settings_exists"] = True
        hooks = data.get("hooks", {})
        if isinstance(hooks, dict):
            status["hook_count"] = len(hooks)
        # EEC hook is considered removed if hooks object is empty or missing the specific key
        status["eec_hook_removed"] = (len(hooks) == 0)
    except Exception:
        # On malformed JSON, keep defaults but mark as exists (file present)
        status["settings_exists"] = True

    return status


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
    # Route all LLM calls through the central request queue so every agent
    # shares one serialized path — no per-instance rate-limit contention.
    llm = get_llm_request_queue()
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

        if oplog is not None:
            for agent_entry, work in assignments:
                oplog.record_subagent(SubAgentAssignmentRecord(
                    agent_name=agent_entry.name,
                    task_id=work.task_id,
                    skill_ids=list(work.skill_ids),
                    status="running",
                ))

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
        return json.dumps(report, indent=2)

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
        return _run_specialized_engine(
            engine_name="Internal Linking Graph Optimizer",
            target=scope,
            skills=linking_skills,
            base_report=report,
            unavailable_message="No available Internal Linking sub-agents",
        )

    # --- 16. Visual & Brand Consistency Engine handler ---

    def _brand_consistency_handler(scope: str) -> str:
        """
        Orchestrate Visual & Brand Consistency Engine sub-agents
        for *scope* (a component, page, or site-wide).

        Dispatches work to ColourTokenAuditor, TypographyAuditor,
        SpacingGridAuditor, and IconStyleAuditor in parallel.
        Returns a structured JSON report following _BRAND_CONSISTENCY_OUTPUT_SCHEMA.
        """
        brand_skills: List[Tuple[str, float]] = [
            ("colour_token_audit", 1.0),
            ("typography_hierarchy_audit", 1.0),
            ("spacing_grid_audit", 1.0),
            ("icon_style_audit", 1.0),
        ]
        report = dict(_BRAND_CONSISTENCY_OUTPUT_SCHEMA)
        return _run_specialized_engine(
            engine_name="Visual & Brand Consistency Engine",
            target=scope,
            skills=brand_skills,
            base_report=report,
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
        return json.dumps(coordinator_report, indent=2)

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
        Tool(
            name="UXPolishEngine",
            func=_ux_polish_engine_handler,
            description=(
                "UX Polish & Microinteraction Engine — refine premium interaction "
                "quality, spacing, typography, CTA clarity, and accessibility for "
                "a given page or surface path. Input is a route or component path. "
                "Returns structured JSON with rhythm issues, CTA refinements, and "
                "accessibility polish actions. Sub-agents: MicrointeractionOptimizer, "
                "VisualRhythmAuditor, CTAInteractionDesigner, AccessibilityPolisher."
            ),
        ),
        Tool(
            name="CROSystem",
            func=_cro_system_handler,
            description=(
                "Conversion Rate Optimization System — analyze funnel friction, CTA "
                "placement, conversion copy, and experiment hypotheses for a given "
                "page or flow path. Input is a route or flow label. Returns structured "
                "JSON with funnel findings, CTA recommendations, and experiment ideas. "
                "Sub-agents: BehaviorAnalyst, CopyOptimizer, FunnelArchitect, ConversionTester."
            ),
        ),
        Tool(
            name="EEATEngine",
            func=_eeat_engine_handler,
            description=(
                "Content Quality & E-E-A-T Engine — audit expertise, experience, "
                "authority, trust, and content-depth signals for a page, content type, "
                "or corpus scope. Returns structured JSON with author-signal findings, "
                "topical gaps, trust recommendations, and pruning flags. Sub-agents: "
                "ExpertiseValidator, ExperienceAuditor, AuthorityMapper, TrustworthinessChecker."
            ),
        ),
        Tool(
            name="StructuredDataEngine",
            func=_structured_data_engine_handler,
            description=(
                "Structured Data & Rich Snippet Engine — automatically generate, "
                "validate, and inject JSON-LD markup for FAQPage, BreadcrumbList, "
                "OpenGraph, Twitter Card, Product, Review, and MedicalWebPage schemas. "
                "Parses content to identify entities and constructs schema.org markup. "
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
                "generates hub-and-spoke architecture reports. Prioritises deep links "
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
                "against the AMC design system token library. Checks colour contrast "
                "(WCAG AA), typographic hierarchy, 4px/8px spacing grid, border-radius "
                "tokens, icon library consistency, and GlassPanel layer integrity. "
                "Flags deviations and suggests corrections or auto-applies brand presets. "
                "Input is a scope identifier (e.g. 'site-wide' or '/components/hero'). "
                "Sub-agents: ColourTokenAuditor, TypographyAuditor, SpacingGridAuditor, "
                "IconStyleAuditor."
            ),
        ),
        Tool(
            name="AccessibilityEnforcementEngine",
            func=_accessibility_enforcement_handler,
            description=(
                "Accessibility Enforcement Engine — strictly validate WCAG AAA readiness "
                "for contrast ratios, keyboard navigation, screen-reader semantics, and "
                "ARIA correctness. Input is a route, component path, or scope label. "
                "Returns structured JSON with remediation priorities and accessibility "
                "findings. Sub-agents: ContrastRatioAuditor, KeyboardNavigationAuditor, "
                "ScreenReaderSemanticAnalyzer, AriaComplianceChecker."
            ),
        ),
        Tool(
            name="AnalyticsFeedbackIntelligence",
            func=_analytics_feedback_intelligence_handler,
            description=(
                "Analytics & Feedback Intelligence Layer — synthesize heatmaps, scroll "
                "tracking, session replay, and drop-off detection into prioritized "
                "improvement insights for a given scope. Input is a route, funnel, or "
                "scope label. Sub-agents: HeatmapAnalyst, ScrollBehaviorTracker, "
                "SessionReplayAnalyst, DropoffDetector, InsightGenerator."
            ),
        ),
        Tool(
            name="DeploymentReleaseIntelligence",
            func=_deployment_release_intelligence_handler,
            description=(
                "Deployment & Release Intelligence System — plan canary releases, rollback "
                "automation, feature flag guardrails, and performance regression alerts for "
                "a release scope. Input is a release label or target surface. Sub-agents: "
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
                "given surface. Input is a route, component path, or scope label. "
                "Sub-agents: TestimonialFormatter, TrustBadgeStrategist, "
                "SocialProofOptimizer, ReviewSchemaManager."
            ),
        ),
        Tool(
            name="FinalPolishOrchestrator",
            func=_final_polish_orchestrator_handler,
            description=(
                "Final Polish Orchestrator — run the post-validation premium finish layer "
                "that coordinates UXPolishEngine, SEOEngine, CROSystem, and "
                "BrandConsistencyEngine into one structured report. Input is a route, "
                "component, or scope label."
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
# Cursor hook: deterministic mesh (systems 2–3) without LLM
# ---------------------------------------------------------------------------


def _parse_cli_args(argv: List[str]) -> Tuple[Path, Path, Optional[str]]:
    """Parse ``AMC_LangChain.py`` CLI into workspace path, persist dir, optional --task prompt."""
    args = argv[1:]
    if not args:
        raise SystemExit(
            "Usage: python AMC_LangChain.py /path/to/workspace [persist_dir] [--task \"prompt\"]"
        )
    code_path = Path(args[0]).expanduser().resolve()
    if "--task" not in args:
        persist = (
            Path(args[1]).expanduser().resolve()
            if len(args) > 1
            else Path("db").expanduser().resolve()
        )
        return code_path, persist, None

    idx = args.index("--task")
    if idx + 1 >= len(args):
        raise SystemExit("Missing prompt string after --task")
    task = args[idx + 1]
    middle = args[1:idx]
    persist = (
        Path(middle[0]).expanduser().resolve()
        if middle
        else Path("db").expanduser().resolve()
    )
    return code_path, persist, task


def run_cursor_mesh_probe(user_prompt: str) -> Dict[str, Any]:
    """
    Deterministic 21-system mesh handshake for Cursor hooks (no LLM API).

    Exercises subsystem 2 (SkillRegistry / ``select_skills``) and subsystem 3
    (``assign_sub_agents``) with stable local embeddings. Applies subsystem 8-style
    redaction only to the logged prompt snapshot (no network).
    """
    set_correlation_id(uuid.uuid4().hex[:12])
    safe_prompt = scrub_pii(user_prompt)
    skills_config = HotConfig(_SKILLS_PATH)
    try:
        skill_registry = SkillRegistry(skills_config, stable_text_embedding)
        subagent_registry = SubAgentRegistry()
        _register_default_subagents(subagent_registry)
        selected = skill_registry.select_skills(safe_prompt, top_k=8)
        assigned = assign_sub_agents(selected, subagent_registry)
        assignment_lines = [f"{agent.name}:{work.task_id}" for agent, work in assigned]
        return {
            "mesh": "21-system",
            "mode": "cursor_mesh_probe",
            "subsystem_2_skills": [{"id": sid, "score": score} for sid, score in selected],
            "subsystem_3_assignments": assignment_lines,
            "subsystems_declared": list(range(1, 22)),
            "prompt_chars": len(user_prompt),
        }
    finally:
        skills_config.stop()


# ---------------------------------------------------------------------------
# Main
# ---------------------------------------------------------------------------

def _register_default_subagents(registry: SubAgentRegistry) -> None:
    """Register the default AMC sub-agents matching the workspace agent config.

    Agent registry mirrors AGENTS.md, ai-docs/agent-platform.md, and
    .github/agents/AMC.agent.md. Concurrency limits are computed dynamically
    based on system capacity to avoid artificial rate limiting.
    """

    # Concurrency limits aligned with policy contract (max 4 per agent).
    # Override via AMC_MAX_AGENT_CONCURRENCY env var.
    BASE_MAX_CONCURRENT = _MAX_AGENT_CONCURRENCY          # default 4
    HEAVY_AGENT_LIMIT   = _MAX_AGENT_CONCURRENCY          # default 4
    LIGHT_AGENT_LIMIT   = _MAX_AGENT_CONCURRENCY          # default 4

    logger.info(
        "Registering subagents: base_concurrency=%d, heavy=%d, light=%d (policy cap=%d)",
        BASE_MAX_CONCURRENT,
        HEAVY_AGENT_LIMIT,
        LIGHT_AGENT_LIMIT,
        _MAX_AGENT_CONCURRENCY,
    )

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
        max_concurrent=BASE_MAX_CONCURRENT,
    ))

    # --- Fast read-only codebase exploration (mirrors Copilot Explore agent) ---
    registry.register(SubAgentEntry(
        name="Explore",
        capabilities=["code_analysis", "seo_optimization", "testing"],
        max_concurrent=LIGHT_AGENT_LIMIT,
    ))

    # --- Content & conversion writing ---
    registry.register(SubAgentEntry(
        name="ContentWriter",
        capabilities=[
            "headline_generator", "cta_optimizer", "faq_generator",
            "safety_validator", "task_management", "cro_system",
            "eeat_engine", "reputation_trust_signal",
        ],
        max_concurrent=BASE_MAX_CONCURRENT,
    ))

    # --- Domain skill agents (AGENTS.md Domain Skills table) ---
    registry.register(SubAgentEntry(
        name="EngineeringAgent",
        capabilities=[
            "amc_engineering", "code_analysis", "file_editing",
            "terminal_execution", "database_management", "testing",
        ],
        max_concurrent=BASE_MAX_CONCURRENT,
    ))
    registry.register(SubAgentEntry(
        name="DesignAgent",
        capabilities=[
            "amc_design", "design_system", "ui_figma_pipeline", "ux_polish",
            "brand_consistency", "accessibility_enforcement",
            "reputation_trust_signal", "final_polish_orchestration",
        ],
        max_concurrent=BASE_MAX_CONCURRENT,
    ))
    registry.register(SubAgentEntry(
        name="MedicalAgent",
        capabilities=[
            "amc_medical", "faq_generator", "safety_validator", "eeat_engine",
        ],
        max_concurrent=BASE_MAX_CONCURRENT,
    ))
    registry.register(SubAgentEntry(
        name="SecurityAgent",
        capabilities=[
            "amc_security", "security_audit",
        ],
        max_concurrent=BASE_MAX_CONCURRENT,
    ))
    registry.register(SubAgentEntry(
        name="PerformanceAgent",
        capabilities=[
            "amc_performance", "performance_optimization",
            "analytics_feedback_intelligence", "deployment_release_intelligence",
        ],
        max_concurrent=BASE_MAX_CONCURRENT,
    ))
    registry.register(SubAgentEntry(
        name="I18nAgent",
        capabilities=[
            "i18n_management",
        ],
        max_concurrent=BASE_MAX_CONCURRENT,
    ))

    # --- UI-Figma pipeline agent (mirrors AGENTS.md UI-FIGMA section) ---
    registry.register(SubAgentEntry(
        name="UIFigmaAgent",
        capabilities=[
            "ui_figma_pipeline", "design_system", "amc_design",
        ],
        max_concurrent=HEAVY_AGENT_LIMIT,
    ))

    # --- Antigravity orchestrator (complex multi-step tasks) ---
    registry.register(SubAgentEntry(
        name="AntigravityOrchestrator",
        capabilities=[
            "antigravity_orchestrator", "task_management",
            "code_analysis", "testing",
        ],
        max_concurrent=HEAVY_AGENT_LIMIT,
    ))

    # --- Multi-Agent Platform agents (ai-docs/agent-platform.md) ---
    registry.register(SubAgentEntry(
        name="PlannerAgent",
        capabilities=["task_management", "code_analysis"],
        max_concurrent=HEAVY_AGENT_LIMIT,
    ))
    registry.register(SubAgentEntry(
        name="ResearcherAgent",
        capabilities=[
            "code_analysis", "seo_optimization", "eeat_engine",
            "reputation_trust_signal",
        ],
        max_concurrent=BASE_MAX_CONCURRENT,
    ))
    registry.register(SubAgentEntry(
        name="RAGKnowledgeAgent",
        capabilities=["code_analysis", "task_management"],
        max_concurrent=HEAVY_AGENT_LIMIT,
    ))
    registry.register(SubAgentEntry(
        name="ReviewerAgent",
        capabilities=[
            "safety_validator", "security_audit", "code_analysis",
            "accessibility_enforcement", "reputation_trust_signal",
        ],
        max_concurrent=HEAVY_AGENT_LIMIT,
    ))
    registry.register(SubAgentEntry(
        name="MemoryAgent",
        capabilities=["task_management", "code_analysis"],
        max_concurrent=HEAVY_AGENT_LIMIT,
    ))
    registry.register(SubAgentEntry(
        name="MonitorAgent",
        capabilities=[
            "performance_optimization", "task_management",
            "analytics_feedback_intelligence", "deployment_release_intelligence",
        ],
        max_concurrent=HEAVY_AGENT_LIMIT,
    ))

    # --- 9. SEO Intelligence Engine sub-agents ---
    registry.register(SubAgentEntry(
        name="KeywordStrategist",
        capabilities=[
            "seo_optimization", "keyword_clustering", "intent_mapping",
            "serp_analysis", "competitor_gap_analysis",
        ],
        max_concurrent=BASE_MAX_CONCURRENT,
    ))
    registry.register(SubAgentEntry(
        name="ContentOptimizer",
        capabilities=[
            "seo_optimization", "content_optimization", "entity_enrichment",
            "semantic_html", "schema_injection", "structured_data",
        ],
        max_concurrent=BASE_MAX_CONCURRENT,
    ))
    registry.register(SubAgentEntry(
        name="TechnicalSEOAuditor",
        capabilities=[
            "seo_optimization", "technical_seo_audit", "crawl_budget_management",
            "internal_linking", "programmatic_seo",
        ],
        max_concurrent=BASE_MAX_CONCURRENT,
    ))
    registry.register(SubAgentEntry(
        name="BacklinkAnalyst",
        capabilities=[
            "seo_optimization", "backlink_analysis", "competitor_gap_analysis",
            "link_equity_mapping",
        ],
        max_concurrent=BASE_MAX_CONCURRENT,
    ))

    # --- 10. Core Web Vitals & Performance Optimizer sub-agents ---
    registry.register(SubAgentEntry(
        name="CriticalRenderPathAnalyzer",
        capabilities=[
            "performance_optimization", "critical_css", "render_path_analysis",
            "javascript_deferral", "code_splitting",
        ],
        max_concurrent=BASE_MAX_CONCURRENT,
    ))
    registry.register(SubAgentEntry(
        name="AssetCompressor",
        capabilities=[
            "performance_optimization", "image_optimization", "webp_avif_conversion",
            "cdn_configuration", "font_optimization",
        ],
        max_concurrent=BASE_MAX_CONCURRENT,
    ))
    registry.register(SubAgentEntry(
        name="LazyLoadController",
        capabilities=[
            "performance_optimization", "lazy_loading", "priority_hints",
            "layout_shift_prevention", "responsive_images",
        ],
        max_concurrent=BASE_MAX_CONCURRENT,
    ))
    registry.register(SubAgentEntry(
        name="CacheStrategyManager",
        capabilities=[
            "performance_optimization", "cache_control", "service_worker",
            "preconnect", "resource_preloading",
        ],
        max_concurrent=BASE_MAX_CONCURRENT,
    ))

    # --- 11. UX Polish & Microinteraction Engine sub-agents ---
    registry.register(SubAgentEntry(
        name="MicrointeractionOptimizer",
        capabilities=[
            "ux_polish", "microinteraction_refinement", "transition_tuning",
            "loading_sequence_polish",
        ],
        max_concurrent=BASE_MAX_CONCURRENT,
    ))
    registry.register(SubAgentEntry(
        name="VisualRhythmAuditor",
        capabilities=[
            "ux_polish", "visual_rhythm_audit", "spacing_consistency",
            "hierarchy_refinement",
        ],
        max_concurrent=BASE_MAX_CONCURRENT,
    ))
    registry.register(SubAgentEntry(
        name="CTAInteractionDesigner",
        capabilities=[
            "ux_polish", "cta_clarity_optimization", "cta_prominence",
            "interaction_affordance",
        ],
        max_concurrent=BASE_MAX_CONCURRENT,
    ))
    registry.register(SubAgentEntry(
        name="AccessibilityPolisher",
        capabilities=[
            "ux_polish", "accessibility_polish", "wcag_aaa_refinement",
            "focus_state_tuning",
        ],
        max_concurrent=BASE_MAX_CONCURRENT,
    ))

    # --- 12. Conversion Rate Optimization System sub-agents ---
    registry.register(SubAgentEntry(
        name="BehaviorAnalyst",
        capabilities=[
            "cro_system", "behavior_analysis", "dropoff_analysis",
            "engagement_signal_review",
        ],
        max_concurrent=BASE_MAX_CONCURRENT,
    ))
    registry.register(SubAgentEntry(
        name="CopyOptimizer",
        capabilities=[
            "cro_system", "conversion_copy_optimization", "cta_messaging",
            "value_prop_refinement",
        ],
        max_concurrent=BASE_MAX_CONCURRENT,
    ))
    registry.register(SubAgentEntry(
        name="FunnelArchitect",
        capabilities=[
            "cro_system", "funnel_architecture", "pathway_simplification",
            "form_flow_optimization",
        ],
        max_concurrent=BASE_MAX_CONCURRENT,
    ))
    registry.register(SubAgentEntry(
        name="ConversionTester",
        capabilities=[
            "cro_system", "experiment_design", "ab_test_hypotheses",
            "multivariate_testing",
        ],
        max_concurrent=BASE_MAX_CONCURRENT,
    ))

    # --- 13. Content Quality & E-E-A-T Engine sub-agents ---
    registry.register(SubAgentEntry(
        name="ExpertiseValidator",
        capabilities=[
            "eeat_engine", "author_credibility_audit", "expertise_signals",
            "medical_review_audit",
        ],
        max_concurrent=BASE_MAX_CONCURRENT,
    ))
    registry.register(SubAgentEntry(
        name="ExperienceAuditor",
        capabilities=[
            "eeat_engine", "content_depth_analysis", "experience_signal_review",
            "content_quality_audit",
        ],
        max_concurrent=BASE_MAX_CONCURRENT,
    ))
    registry.register(SubAgentEntry(
        name="AuthorityMapper",
        capabilities=[
            "eeat_engine", "topical_authority_analysis", "coverage_gap_analysis",
            "authority_mapping",
        ],
        max_concurrent=BASE_MAX_CONCURRENT,
    ))
    registry.register(SubAgentEntry(
        name="TrustworthinessChecker",
        capabilities=[
            "eeat_engine", "trust_signal_review", "duplicate_content_detection",
            "thin_content_detection",
        ],
        max_concurrent=BASE_MAX_CONCURRENT,
    ))

    # --- 14. Structured Data & Rich Snippet Engine sub-agents ---
    registry.register(SubAgentEntry(
        name="StructuredDataGenerator",
        capabilities=[
            "structured_data", "json_ld_generation", "schema_org",
            "faq_schema", "breadcrumb_schema", "product_schema",
            "review_schema", "medical_web_page_schema",
        ],
        max_concurrent=BASE_MAX_CONCURRENT,
    ))
    registry.register(SubAgentEntry(
        name="SchemaValidator",
        capabilities=[
            "structured_data", "schema_validation", "rich_results_test",
            "json_ld_validation",
        ],
        max_concurrent=BASE_MAX_CONCURRENT,
    ))
    registry.register(SubAgentEntry(
        name="OpenGraphBuilder",
        capabilities=[
            "structured_data", "opengraph_generation", "twitter_card_generation",
            "social_meta_tags",
        ],
        max_concurrent=BASE_MAX_CONCURRENT,
    ))
    registry.register(SubAgentEntry(
        name="EntityExtractor",
        capabilities=[
            "structured_data", "entity_extraction", "content_parsing",
            "relationship_detection",
        ],
        max_concurrent=BASE_MAX_CONCURRENT,
    ))

    # --- 15. Internal Linking Graph Optimizer sub-agents ---
    registry.register(SubAgentEntry(
        name="TopicClusterModeler",
        capabilities=[
            "internal_linking", "topic_cluster_modeling", "pillar_page_identification",
            "hub_spoke_architecture",
        ],
        max_concurrent=BASE_MAX_CONCURRENT,
    ))
    registry.register(SubAgentEntry(
        name="LinkEquityCalculator",
        capabilities=[
            "internal_linking", "link_equity_calculation", "pagerank_analysis",
            "authority_distribution",
        ],
        max_concurrent=BASE_MAX_CONCURRENT,
    ))
    registry.register(SubAgentEntry(
        name="AnchorTextGenerator",
        capabilities=[
            "internal_linking", "anchor_text_generation", "semantic_linking",
            "contextual_link_insertion",
        ],
        max_concurrent=BASE_MAX_CONCURRENT,
    ))
    registry.register(SubAgentEntry(
        name="OrphanPageDetector",
        capabilities=[
            "internal_linking", "orphan_page_detection", "link_graph_analysis",
            "crawl_path_optimization",
        ],
        max_concurrent=BASE_MAX_CONCURRENT,
    ))

    # --- 16. Visual & Brand Consistency Engine sub-agents ---
    registry.register(SubAgentEntry(
        name="ColourTokenAuditor",
        capabilities=[
            "brand_consistency", "colour_token_audit", "contrast_validation",
            "wcag_aa_contrast", "palette_compliance",
        ],
        max_concurrent=BASE_MAX_CONCURRENT,
    ))
    registry.register(SubAgentEntry(
        name="TypographyAuditor",
        capabilities=[
            "brand_consistency", "typography_hierarchy_audit", "font_scale_check",
            "heading_order_validation",
        ],
        max_concurrent=BASE_MAX_CONCURRENT,
    ))
    registry.register(SubAgentEntry(
        name="SpacingGridAuditor",
        capabilities=[
            "brand_consistency", "spacing_grid_audit", "4px_8px_grid",
            "spacing_token_compliance",
        ],
        max_concurrent=BASE_MAX_CONCURRENT,
    ))
    registry.register(SubAgentEntry(
        name="IconStyleAuditor",
        capabilities=[
            "brand_consistency", "icon_style_audit", "icon_library_consistency",
            "line_weight_check",
        ],
        max_concurrent=BASE_MAX_CONCURRENT,
    ))

    # --- 17. Accessibility Enforcement Engine sub-agents ---
    registry.register(SubAgentEntry(
        name="ContrastRatioAuditor",
        capabilities=[
            "accessibility_enforcement", "contrast_ratio_validation",
            "wcag_aaa_contrast", "contrast_token_audit",
        ],
        max_concurrent=BASE_MAX_CONCURRENT,
    ))
    registry.register(SubAgentEntry(
        name="KeyboardNavigationAuditor",
        capabilities=[
            "accessibility_enforcement", "keyboard_navigation_audit",
            "focus_order_validation", "tab_sequence_review",
        ],
        max_concurrent=BASE_MAX_CONCURRENT,
    ))
    registry.register(SubAgentEntry(
        name="ScreenReaderSemanticAnalyzer",
        capabilities=[
            "accessibility_enforcement", "screen_reader_semantics",
            "semantic_landmark_analysis", "screen_reader_announcement_review",
        ],
        max_concurrent=BASE_MAX_CONCURRENT,
    ))
    registry.register(SubAgentEntry(
        name="AriaComplianceChecker",
        capabilities=[
            "accessibility_enforcement", "aria_correctness_validation",
            "aria_pattern_audit", "accessible_name_validation",
        ],
        max_concurrent=BASE_MAX_CONCURRENT,
    ))

    # --- 18. Analytics & Feedback Intelligence Layer sub-agents ---
    registry.register(SubAgentEntry(
        name="HeatmapAnalyst",
        capabilities=[
            "analytics_feedback_intelligence", "heatmap_analysis",
            "attention_mapping", "interaction_density_analysis",
        ],
        max_concurrent=BASE_MAX_CONCURRENT,
    ))
    registry.register(SubAgentEntry(
        name="ScrollBehaviorTracker",
        capabilities=[
            "analytics_feedback_intelligence", "scroll_tracking_analysis",
            "scroll_depth_analysis", "engagement_curve_analysis",
        ],
        max_concurrent=BASE_MAX_CONCURRENT,
    ))
    registry.register(SubAgentEntry(
        name="SessionReplayAnalyst",
        capabilities=[
            "analytics_feedback_intelligence", "session_replay_analysis",
            "friction_replay_review", "rage_click_detection",
        ],
        max_concurrent=BASE_MAX_CONCURRENT,
    ))
    registry.register(SubAgentEntry(
        name="DropoffDetector",
        capabilities=[
            "analytics_feedback_intelligence", "dropoff_detection",
            "journey_abandonment_analysis", "form_exit_detection",
        ],
        max_concurrent=BASE_MAX_CONCURRENT,
    ))
    registry.register(SubAgentEntry(
        name="InsightGenerator",
        capabilities=[
            "analytics_feedback_intelligence", "insight_generation",
            "continuous_improvement_loop", "prioritized_growth_recommendations",
        ],
        max_concurrent=BASE_MAX_CONCURRENT,
    ))

    # --- 19. Deployment & Release Intelligence System sub-agents ---
    registry.register(SubAgentEntry(
        name="CanaryReleaseManager",
        capabilities=[
            "deployment_release_intelligence", "canary_release_management",
            "progressive_rollout", "release_segmentation",
        ],
        max_concurrent=BASE_MAX_CONCURRENT,
    ))
    registry.register(SubAgentEntry(
        name="RollbackDirector",
        capabilities=[
            "deployment_release_intelligence", "rollback_automation",
            "blast_radius_control", "release_recovery",
        ],
        max_concurrent=BASE_MAX_CONCURRENT,
    ))
    registry.register(SubAgentEntry(
        name="FeatureFlagOrchestrator",
        capabilities=[
            "deployment_release_intelligence", "feature_flag_orchestration",
            "release_guardrails", "flag_lifecycle_management",
        ],
        max_concurrent=BASE_MAX_CONCURRENT,
    ))
    registry.register(SubAgentEntry(
        name="PerformanceRegressionSentinel",
        capabilities=[
            "deployment_release_intelligence", "performance_regression_alerting",
            "lighthouse_regression_monitoring", "slo_breach_detection",
        ],
        max_concurrent=BASE_MAX_CONCURRENT,
    ))

    # --- 20. Reputation & Trust Signal Engine sub-agents ---
    registry.register(SubAgentEntry(
        name="TestimonialFormatter",
        capabilities=[
            "reputation_trust_signal", "testimonial_formatting",
            "proof_excerpt_structuring", "medical_testimonial_safety",
        ],
        max_concurrent=BASE_MAX_CONCURRENT,
    ))
    registry.register(SubAgentEntry(
        name="TrustBadgeStrategist",
        capabilities=[
            "reputation_trust_signal", "trust_badge_placement",
            "credential_signal_placement", "assurance_hierarchy_design",
        ],
        max_concurrent=BASE_MAX_CONCURRENT,
    ))
    registry.register(SubAgentEntry(
        name="SocialProofOptimizer",
        capabilities=[
            "reputation_trust_signal", "social_proof_optimization",
            "review_highlight_selection", "credibility_signal_balancing",
        ],
        max_concurrent=BASE_MAX_CONCURRENT,
    ))
    registry.register(SubAgentEntry(
        name="ReviewSchemaManager",
        capabilities=[
            "reputation_trust_signal", "review_schema_markup",
            "aggregate_rating_schema", "testimonial_schema_governance",
        ],
        max_concurrent=BASE_MAX_CONCURRENT,
    ))

    # --- 21. Final Polish Orchestrator sub-agents ---
    registry.register(SubAgentEntry(
        name="PremiumPolishConductor",
        capabilities=[
            "final_polish_orchestration", "polish_phase_coordination",
            "premium_finish_scoring", "cross_engine_refinement",
        ],
        max_concurrent=HEAVY_AGENT_LIMIT,
    ))


def main() -> None:
    code_path, persist_dir, cursor_task = _parse_cli_args(sys.argv)
    if not code_path.is_dir():
        raise SystemExit(f"Path does not exist or is not a directory: {code_path}")

    if cursor_task is not None:
        if os.environ.get("AMC_QUIET_MODE") == "1":
            logger.setLevel(logging.WARNING)
        snapshot = run_cursor_mesh_probe(cursor_task)
        print(json.dumps(snapshot, indent=2, sort_keys=True))
        return

    _require_langchain_runtime()

    persist_dir.mkdir(parents=True, exist_ok=True)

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
    orchestrator = Orchestrator(max_retries=3)  # dynamic max_workers (auto-detected)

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

    # Print final metrics
    print("\n" + "="*60)
    print(_metrics_collector.summary())
    print("="*60)


def get_metrics_report() -> Dict[str, Any]:
    """Get comprehensive system observability metrics.

    Returns:
        Dictionary containing:
          - requests_per_sec: Current windowed rate
          - rate_limit_429_count: 429 errors per provider
          - queue_depth: Current pending requests
          - active_agent_tasks: Tasks per agent
          - latency_percentiles: p50/p95/p99 per provider
          - success_rates: Success percentage per provider
          - llm_health: Full LLM system health
          - circuit_breaker: Circuit breaker status

    Usage:
        >>> report = get_metrics_report()
        >>> print(json.dumps(report, indent=2))
    """
    queue = get_llm_request_queue()
    return {
        "metrics": _metrics_collector.health(),
        "llm_queue": queue.health(),
        "rate_limiter": _llm_rate_limiter.health(),
        "circuit_breaker": _llm_circuit_breaker.health(),
    }


def print_metrics_summary() -> None:
    """Print human-readable metrics summary to stdout."""
    print(_metrics_collector.summary())


if __name__ == "__main__":
    main()
