"""
core/utils.py
Shared utility functions, helper classes, and environment variable
configurations used across the Global Brain subsystems.

Extracted from AMC_LangChain.py — shared by Systems 14 (SEO Engine),
15 (Internal Linking Optimizer), and 20 (Trust Signal Generator).
"""

from __future__ import annotations

import hashlib
import json
import logging
import math
import re
import threading
import time
import uuid
from dataclasses import dataclass, field
from typing import Any, Callable, Dict, List, Optional, Tuple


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
if not logger.handlers:
    logger.addHandler(_handler)


# ---------------------------------------------------------------------------
# Constants
# ---------------------------------------------------------------------------

_KEYWORD_BOOST_WEIGHT = 0.3
_MAX_SKILL_RESULTS = 6
_SEMANTIC_MIN_SCORE = 0.11
_SKILL_EMBEDDING_DIMENSIONS = 32


# ---------------------------------------------------------------------------
# Helper functions
# ---------------------------------------------------------------------------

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


# ---------------------------------------------------------------------------
# Deterministic local embeddings for stable skill routing
# ---------------------------------------------------------------------------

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


# ---------------------------------------------------------------------------
# Shared dataclasses
# ---------------------------------------------------------------------------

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
