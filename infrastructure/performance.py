"""
infrastructure/performance.py
System 4 — Web Vitals, Caching & Latency Optimization

Provides Core Web Vitals measurement, cache strategy optimization,
request latency profiling, and bundle size tracking.

Sub-agents:
  • WebVitalsMonitor      — Measure and track Core Web Vitals
  • CacheStrategyOptimizer — Optimize cache layers and headers
  • LatencyProfiler       — Profile request and render latency
  • BundleSizeAnalyzer    — Track and optimize JavaScript bundle sizes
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
# Sub-agent registry for System 4
# ---------------------------------------------------------------------------

_PERFORMANCE_SUB_AGENTS = [
    "WebVitalsMonitor",
    "CacheStrategyOptimizer",
    "LatencyProfiler",
    "BundleSizeAnalyzer",
]

SUB_AGENT_CAPABILITIES: Dict[str, Dict[str, Any]] = {
    "WebVitalsMonitor": {
        "description": "Measure and track Core Web Vitals (LCP, INP, CLS, FCP, TTFB, TBT)",
        "targets": {
            "LCP": "≤ 2.0s (acceptable ≤ 2.2s)",
            "INP": "≤ 150ms (acceptable ≤ 200ms)",
            "CLS": "≤ 0.05 (acceptable ≤ 0.1)",
            "FCP": "≤ 1.2s",
            "TTFB": "≤ 800ms",
            "TBT": "≤ 150ms",
            "TTI": "≤ 2.5s",
        },
        "checks": [
            "LCP element identification",
            "INP interaction tracing",
            "CLS source attribution",
            "FCP render-blocking resource detection",
            "TBT long-task decomposition",
        ],
    },
    "CacheStrategyOptimizer": {
        "description": "Optimize cache layers, headers, and service worker strategies",
        "checks": [
            "Cache-Control header audit",
            "Service worker strategy review",
            "Stale-while-revalidate opportunity detection",
            "CDN cache key optimization",
        ],
    },
    "LatencyProfiler": {
        "description": "Profile request and server-side render latency",
        "checks": [
            "API route response time profiling",
            "SSR render time measurement",
            "Database query latency tracking",
            "Third-party script impact analysis",
        ],
    },
    "BundleSizeAnalyzer": {
        "description": "Track and optimize JavaScript bundle sizes",
        "checks": [
            "Bundle size measurement per route",
            "Tree-shaking effectiveness audit",
            "Dynamic import opportunity detection",
            "Dependency weight analysis",
        ],
    },
}


# ---------------------------------------------------------------------------
# Data classes
# ---------------------------------------------------------------------------

@dataclass
class WebVitalsMetrics:
    """Core Web Vitals measurements."""
    lcp_ms: float = 0.0
    inp_ms: float = 0.0
    cls: float = 0.0
    fcp_ms: float = 0.0
    ttfb_ms: float = 0.0

    def to_dict(self) -> Dict[str, float]:
        return {
            "lcp_ms": self.lcp_ms,
            "inp_ms": self.inp_ms,
            "cls": self.cls,
            "fcp_ms": self.fcp_ms,
            "ttfb_ms": self.ttfb_ms,
        }


@dataclass
class CacheAuditFinding:
    """A cache strategy audit finding."""
    resource: str
    current_strategy: str
    recommended_strategy: str
    impact: str  # high | medium | low

    def to_dict(self) -> Dict[str, str]:
        return {
            "resource": self.resource,
            "current_strategy": self.current_strategy,
            "recommended_strategy": self.recommended_strategy,
            "impact": self.impact,
        }


@dataclass
class BundleEntry:
    """A JavaScript bundle size record."""
    route: str
    size_kb: float
    gzipped_kb: float = 0.0
    exceeds_budget: bool = False

    def to_dict(self) -> Dict[str, Any]:
        return {
            "route": self.route,
            "size_kb": self.size_kb,
            "gzipped_kb": self.gzipped_kb,
            "exceeds_budget": self.exceeds_budget,
        }


@dataclass
class PerformanceResult:
    """Complete System 4 performance audit output."""
    passed: bool = True
    vitals: WebVitalsMetrics = field(default_factory=WebVitalsMetrics)
    cache_findings: List[CacheAuditFinding] = field(default_factory=list)
    bundle_entries: List[BundleEntry] = field(default_factory=list)
    lighthouse_score: int = 0
    warnings: List[str] = field(default_factory=list)
    timestamp: str = ""

    def to_dict(self) -> Dict[str, Any]:
        return {
            "passed": self.passed,
            "vitals": self.vitals.to_dict(),
            "cache_findings": [f.to_dict() for f in self.cache_findings],
            "bundle_entries": [b.to_dict() for b in self.bundle_entries],
            "lighthouse_score": self.lighthouse_score,
            "warnings": self.warnings,
            "timestamp": self.timestamp,
        }

    def to_log_block(self) -> str:
        status = "PASS" if self.passed else "FAIL"
        lines = [
            f"System 4 (Performance):       {status}",
            f"  LCP:       {self.vitals.lcp_ms:.0f}ms",
            f"  INP:       {self.vitals.inp_ms:.0f}ms",
            f"  CLS:       {self.vitals.cls:.3f}",
            f"  Lighthouse: {self.lighthouse_score}",
            f"  Cache findings: {len(self.cache_findings)}",
            f"  Bundles over budget: {sum(1 for b in self.bundle_entries if b.exceeds_budget)}",
        ]
        return "\n".join(lines)


# ---------------------------------------------------------------------------
# Static analysis for performance patterns
# ---------------------------------------------------------------------------

RENDER_BLOCKING_RE = re.compile(
    r'<(?:script|link)\b[^>]*?(?:(?!async|defer|preload|prefetch)[^>])*>',
    re.IGNORECASE,
)

LARGE_IMAGE_RE = re.compile(
    r'<(?:img|Image)\b[^>]*?(?:\.(?:png|jpg|jpeg|bmp|tiff))[^>]*?>',
    re.IGNORECASE,
)

NEXT_IMAGE_RE = re.compile(r'from\s+[\'"]next/image[\'"]', re.IGNORECASE)

PRECONNECT_RE = re.compile(r'<link\s+rel=["\']preconnect["\']', re.IGNORECASE)


def analyse_performance_patterns(
    root: Optional[str] = None,
) -> PerformanceResult:
    """Static analysis pass for common performance anti-patterns."""
    root_path = Path(root) if root else Path.cwd()
    src_dir = root_path / "src"
    if not src_dir.exists():
        src_dir = root_path

    warnings: List[str] = []
    bundle_entries: List[BundleEntry] = []

    for filepath in src_dir.rglob("*.tsx"):
        parts = filepath.parts
        if any(skip in parts for skip in ("node_modules", ".next", "dist")):
            continue

        try:
            content = filepath.read_text(encoding="utf-8", errors="replace")
        except OSError:
            continue

        # Check for non-optimised images
        if LARGE_IMAGE_RE.search(content) and not NEXT_IMAGE_RE.search(content):
            warnings.append(f"{filepath}: uses raw <img> with non-optimised format — use next/image")

    # Check build output for bundle sizes
    next_dir = root_path / ".next" / "static" / "chunks"
    if next_dir.exists():
        for chunk in next_dir.glob("*.js"):
            size_kb = chunk.stat().st_size / 1024
            bundle_entries.append(BundleEntry(
                route=chunk.name,
                size_kb=round(size_kb, 1),
                exceeds_budget=size_kb > 250,
            ))

    passed = not any(b.exceeds_budget for b in bundle_entries)

    return PerformanceResult(
        passed=passed,
        bundle_entries=bundle_entries,
        warnings=warnings,
        timestamp=_iso_now(),
    )
