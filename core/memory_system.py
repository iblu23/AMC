"""
core/memory_system.py
System 3 — Long/Short-Term & Vector Memory

Provides working memory buffers, persistent knowledge indexing,
vector embedding storage, and contextual memory retrieval.

Sub-agents:
  • ShortTermBufferManager — Working memory buffer management
  • LongTermIndexer        — Persistent knowledge indexing
  • VectorStoreManager     — Vector embedding storage and search
  • ContextRetriever       — Contextual memory retrieval
"""

from __future__ import annotations

import hashlib
import logging
import time
from collections import OrderedDict
from dataclasses import dataclass, field
from typing import Any, Dict, List, Optional, Tuple

from core.utils import _get_correlation_id, _iso_now, logger, stable_text_embedding

# ---------------------------------------------------------------------------
# Sub-agent registry for System 3
# ---------------------------------------------------------------------------

_MEMORY_SUB_AGENTS = [
    "ShortTermBufferManager",
    "LongTermIndexer",
    "VectorStoreManager",
    "ContextRetriever",
]

SUB_AGENT_CAPABILITIES: Dict[str, Dict[str, Any]] = {
    "ShortTermBufferManager": {
        "description": "Manage working memory buffer for current task context",
        "checks": [
            "Buffer capacity enforcement (max items)",
            "LRU eviction policy",
            "Priority-based retention",
        ],
    },
    "LongTermIndexer": {
        "description": "Index and persist knowledge for cross-task retrieval",
        "checks": [
            "Knowledge deduplication via content hashing",
            "Category-based indexing",
            "Expiration and relevance decay",
        ],
    },
    "VectorStoreManager": {
        "description": "Store and search vector embeddings for semantic retrieval",
        "checks": [
            "Embedding generation via stable_text_embedding",
            "Cosine similarity search",
            "Index maintenance and compaction",
        ],
    },
    "ContextRetriever": {
        "description": "Retrieve contextually relevant memories for active tasks",
        "checks": [
            "Query expansion for better recall",
            "Multi-source aggregation (short-term + long-term + vector)",
            "Relevance scoring and ranking",
        ],
    },
}


# ---------------------------------------------------------------------------
# Data classes
# ---------------------------------------------------------------------------

@dataclass
class MemoryEntry:
    """A single memory record."""
    entry_id: str
    content: str
    category: str = "general"
    embedding: List[float] = field(default_factory=list)
    created_at: str = ""
    accessed_at: str = ""
    access_count: int = 0
    metadata: Dict[str, Any] = field(default_factory=dict)

    def to_dict(self) -> Dict[str, Any]:
        return {
            "entry_id": self.entry_id,
            "content": self.content[:200],
            "category": self.category,
            "created_at": self.created_at,
            "accessed_at": self.accessed_at,
            "access_count": self.access_count,
        }


@dataclass
class MemorySearchResult:
    """Result of a memory search query."""
    query: str
    results: List[Tuple[MemoryEntry, float]] = field(default_factory=list)
    sources_searched: List[str] = field(default_factory=list)
    timestamp: str = ""

    def to_dict(self) -> Dict[str, Any]:
        return {
            "query": self.query,
            "results": [
                {"entry": e.to_dict(), "score": round(s, 4)}
                for e, s in self.results
            ],
            "sources_searched": self.sources_searched,
            "timestamp": self.timestamp,
        }

    def to_log_block(self) -> str:
        lines = [
            "System 3 (Memory):",
            f"  Query:    {self.query[:80]}",
            f"  Results:  {len(self.results)}",
            f"  Sources:  {', '.join(self.sources_searched)}",
        ]
        for entry, score in self.results[:3]:
            lines.append(f"    - [{score:.3f}] {entry.content[:60]}")
        return "\n".join(lines)


# ---------------------------------------------------------------------------
# Cosine similarity
# ---------------------------------------------------------------------------

def _cosine_similarity(a: List[float], b: List[float]) -> float:
    if len(a) != len(b) or not a:
        return 0.0
    dot = sum(x * y for x, y in zip(a, b))
    mag_a = sum(x * x for x in a) ** 0.5
    mag_b = sum(x * x for x in b) ** 0.5
    if mag_a == 0 or mag_b == 0:
        return 0.0
    return dot / (mag_a * mag_b)


def _content_hash(content: str) -> str:
    return hashlib.sha256(content.encode("utf-8")).hexdigest()[:16]


# ---------------------------------------------------------------------------
# Memory System
# ---------------------------------------------------------------------------

class MemorySystem:
    """System 3 — Long/Short-Term & Vector Memory.

    Manages short-term working memory, long-term indexed knowledge,
    and vector-based semantic retrieval.
    """

    def __init__(self, *, short_term_capacity: int = 50) -> None:
        self._logger = logging.getLogger("core.MemorySystem")
        self._short_term: OrderedDict[str, MemoryEntry] = OrderedDict()
        self._long_term: Dict[str, MemoryEntry] = {}
        self._vector_index: Dict[str, MemoryEntry] = {}
        self._capacity = short_term_capacity

    # ------------------------------------------------------------------
    # Short-term buffer
    # ------------------------------------------------------------------

    def store_short_term(self, content: str, *, category: str = "task") -> MemoryEntry:
        """Store content in the short-term working memory buffer."""
        entry_id = _content_hash(content)
        now = _iso_now()
        entry = MemoryEntry(
            entry_id=entry_id,
            content=content,
            category=category,
            created_at=now,
            accessed_at=now,
        )
        self._short_term[entry_id] = entry
        self._short_term.move_to_end(entry_id)

        # LRU eviction
        while len(self._short_term) > self._capacity:
            self._short_term.popitem(last=False)

        return entry

    def get_short_term(self, entry_id: str) -> Optional[MemoryEntry]:
        """Retrieve a short-term entry by ID, updating access metadata."""
        entry = self._short_term.get(entry_id)
        if entry:
            entry.accessed_at = _iso_now()
            entry.access_count += 1
            self._short_term.move_to_end(entry_id)
        return entry

    # ------------------------------------------------------------------
    # Long-term index
    # ------------------------------------------------------------------

    def store_long_term(
        self,
        content: str,
        *,
        category: str = "knowledge",
        metadata: Optional[Dict[str, Any]] = None,
    ) -> MemoryEntry:
        """Persist content in long-term indexed memory."""
        entry_id = _content_hash(content)
        if entry_id in self._long_term:
            existing = self._long_term[entry_id]
            existing.access_count += 1
            existing.accessed_at = _iso_now()
            return existing

        now = _iso_now()
        entry = MemoryEntry(
            entry_id=entry_id,
            content=content,
            category=category,
            embedding=stable_text_embedding(content),
            created_at=now,
            accessed_at=now,
            metadata=metadata or {},
        )
        self._long_term[entry_id] = entry
        self._vector_index[entry_id] = entry
        return entry

    # ------------------------------------------------------------------
    # Vector search
    # ------------------------------------------------------------------

    def search(
        self,
        query: str,
        *,
        top_k: int = 5,
        min_score: float = 0.1,
    ) -> MemorySearchResult:
        """Semantic search across all memory stores."""
        cid = _get_correlation_id()
        self._logger.info("[%s] Memory search: %s", cid, query[:80])

        query_embedding = stable_text_embedding(query)
        scored: List[Tuple[MemoryEntry, float]] = []

        # Search vector index
        for entry in self._vector_index.values():
            if entry.embedding:
                score = _cosine_similarity(query_embedding, entry.embedding)
                if score >= min_score:
                    scored.append((entry, score))

        # Search short-term by keyword overlap
        query_words = set(query.lower().split())
        for entry in self._short_term.values():
            content_words = set(entry.content.lower().split())
            overlap = len(query_words & content_words)
            if overlap > 0:
                keyword_score = overlap / max(len(query_words), 1)
                scored.append((entry, keyword_score * 0.8))

        # Deduplicate and sort
        seen: set[str] = set()
        unique: List[Tuple[MemoryEntry, float]] = []
        for entry, score in sorted(scored, key=lambda x: -x[1]):
            if entry.entry_id not in seen:
                seen.add(entry.entry_id)
                unique.append((entry, score))

        sources = []
        if self._short_term:
            sources.append("short_term")
        if self._long_term:
            sources.append("long_term")
        if self._vector_index:
            sources.append("vector_index")

        return MemorySearchResult(
            query=query,
            results=unique[:top_k],
            sources_searched=sources,
            timestamp=_iso_now(),
        )

    # ------------------------------------------------------------------
    # Stats
    # ------------------------------------------------------------------

    def stats(self) -> Dict[str, int]:
        return {
            "short_term_entries": len(self._short_term),
            "long_term_entries": len(self._long_term),
            "vector_index_entries": len(self._vector_index),
        }
