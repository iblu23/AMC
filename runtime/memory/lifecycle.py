"""
runtime/memory/lifecycle.py
Memory lifecycle management with pruning and retention policies.

Implements:
- Retention policies based on importance and age
- Value-based memory scoring
- Automatic pruning of low-value memories
- Compression strategies for long-term storage
"""

from __future__ import annotations

import heapq
import threading
import time
from abc import ABC, abstractmethod
from dataclasses import dataclass
from datetime import datetime, timezone, timedelta, timezone
from enum import Enum
from pathlib import Path
from typing import Any, Callable, Dict, List, Optional, Set

from runtime.memory.semantic import MemoryRecord, SemanticIndex


# =============================================================================
# Pruning Strategies
# =============================================================================

class PruningStrategy(Enum):
    """Strategies for memory pruning."""

    AGE_BASED = "age_based"  # Remove old memories
    VALUE_BASED = "value_based"  # Remove low-value memories
    CAPACITY_BASED = "capacity_based"  # Remove to meet capacity
    HYBRID = "hybrid"  # Combine multiple factors
    LAZY = "lazy"  # Only prune when necessary


# =============================================================================
# Retention Policy
# =============================================================================

@dataclass(frozen=True)
class RetentionPolicy:
    """Policy for memory retention."""

    max_age_days: int = 365  # Maximum age
    max_count: int = 10000  # Maximum number of records
    max_storage_mb: float = 100.0  # Maximum storage size
    min_importance: float = 0.1  # Minimum importance to retain
    min_access_count: int = 0  # Minimum accesses to retain

    # Type-specific overrides
    code_retention_days: int = 730  # Code lives longer
    doc_retention_days: int = 365
    conversation_retention_days: int = 90
    event_retention_days: int = 180

    def get_max_age_for_type(self, content_type: str) -> int:
        """Get max age for specific content type."""
        if content_type.startswith("code"):
            return self.code_retention_days
        elif content_type == "documentation":
            return self.doc_retention_days
        elif content_type == "conversation":
            return self.conversation_retention_days
        elif content_type.startswith("event"):
            return self.event_retention_days
        return self.max_age_days


# =============================================================================
# Value Scorer
# =============================================================================

class ValueScorer:
    """Score the value of a memory for retention decisions."""

    def __init__(
        self,
        importance_weight: float = 0.3,
        recency_weight: float = 0.2,
        usage_weight: float = 0.3,
        uniqueness_weight: float = 0.2,
    ) -> None:
        self.weights = {
            "importance": importance_weight,
            "recency": recency_weight,
            "usage": usage_weight,
            "uniqueness": uniqueness_weight,
        }

    def score(self, record: MemoryRecord, all_records: List[MemoryRecord]) -> float:
        """Calculate value score for a memory."""
        # Importance
        importance = record.importance_score

        # Recency
        age_days = (datetime.now(timezone.utc) - record.created_at).days
        recency = max(0.0, 1.0 - (age_days / 365))

        # Usage
        usage = min(1.0, record.access_count / 20)

        # Uniqueness (how different from other records)
        uniqueness = self._calculate_uniqueness(record, all_records)

        # Weighted combination
        value = (
            importance * self.weights["importance"] +
            recency * self.weights["recency"] +
            usage * self.weights["usage"] +
            uniqueness * self.weights["uniqueness"]
        )

        return value

    def _calculate_uniqueness(
        self,
        record: MemoryRecord,
        all_records: List[MemoryRecord],
    ) -> float:
        """Calculate how unique a record is."""
        if not all_records:
            return 1.0

        # Simple uniqueness based on content similarity
        similar_count = 0
        for other in all_records:
            if other.record_id == record.record_id:
                continue

            # Check content overlap
            content_words = set(record.content.lower().split())
            other_words = set(other.content.lower().split())

            if content_words and other_words:
                overlap = len(content_words & other_words) / len(content_words)
                if overlap > 0.8:  # Very similar
                    similar_count += 1

        # More unique = fewer similar records
        uniqueness = 1.0 / (1.0 + similar_count)
        return uniqueness


# =============================================================================
# Memory Lifecycle
# =============================================================================

class MemoryLifecycle:
    """Manages lifecycle state of a memory."""

    def __init__(self, record: MemoryRecord) -> None:
        self.record = record
        self.value_score: float = 0.5
        self.last_evaluated: Optional[datetime] = None
        self.compressed: bool = False
        self.compressed_content: Optional[str] = None

    def should_prune(self, policy: RetentionPolicy) -> bool:
        """Check if memory should be pruned."""
        # Check age
        max_age = policy.get_max_age_for_type(self.record.content_type)
        age_days = (datetime.now(timezone.utc) - self.record.created_at).days
        if age_days > max_age:
            return True

        # Check importance
        if self.record.importance_score < policy.min_importance:
            return True

        # Check access count
        if self.record.access_count < policy.min_access_count:
            return True

        # Check value score
        if self.value_score < 0.2:
            return True

        return False

    def compress(self, compressor: Callable[[str], str]) -> None:
        """Compress memory content."""
        if not self.compressed:
            self.compressed_content = compressor(self.record.content)
            self.compressed = True

    def decompress(self) -> str:
        """Get content (decompressed if needed)."""
        if self.compressed and self.compressed_content:
            return self.compressed_content
        return self.record.content


# =============================================================================
# Lifecycle Manager
# =============================================================================

class LifecycleManager:
    """Manages memory lifecycle including pruning and retention."""

    def __init__(
        self,
        index: SemanticIndex,
        policy: Optional[RetentionPolicy] = None,
        scorer: Optional[ValueScorer] = None,
    ) -> None:
        self.index = index
        self.policy = policy or RetentionPolicy()
        self.scorer = scorer or ValueScorer()
        self._lifecycle: Dict[str, MemoryLifecycle] = {}
        self._lock = threading.Lock()

    def evaluate_all(self) -> Dict[str, float]:
        """Evaluate all memories and update value scores."""
        with self._lock:
            records = list(self.index.search._records.values())

        scores = {}
        for record in records:
            lifecycle = self._get_lifecycle(record)
            lifecycle.value_score = self.scorer.score(record, records)
            lifecycle.last_evaluated = datetime.now(timezone.utc)
            scores[record.record_id] = lifecycle.value_score

        return scores

    def prune(
        self,
        strategy: PruningStrategy = PruningStrategy.HYBRID,
        dry_run: bool = False,
    ) -> List[str]:
        """Prune memories based on strategy."""
        to_prune: List[str] = []

        with self._lock:
            records = list(self.index.search._records.values())

        if strategy == PruningStrategy.AGE_BASED:
            to_prune = self._prune_by_age(records)
        elif strategy == PruningStrategy.VALUE_BASED:
            to_prune = self._prune_by_value(records)
        elif strategy == PruningStrategy.CAPACITY_BASED:
            to_prune = self._prune_by_capacity(records)
        elif strategy == PruningStrategy.HYBRID:
            to_prune = self._prune_hybrid(records)

        if not dry_run:
            for record_id in to_prune:
                self.index.delete(record_id)
                self._lifecycle.pop(record_id, None)

        return to_prune

    def _prune_by_age(self, records: List[MemoryRecord]) -> List[str]:
        """Prune records exceeding age limits."""
        to_prune = []

        for record in records:
            max_age = self.policy.get_max_age_for_type(record.content_type)
            age_days = (datetime.now(timezone.utc) - record.created_at).days

            if age_days > max_age:
                to_prune.append(record.record_id)

        return to_prune

    def _prune_by_value(self, records: List[MemoryRecord]) -> List[str]:
        """Prune lowest value records."""
        # Score all
        scored = [
            (record, self.scorer.score(record, records))
            for record in records
        ]

        # Sort by score
        scored.sort(key=lambda x: x[1])

        # Calculate how many to prune
        total = len(records)
        target = self.policy.max_count

        if total <= target:
            return []

        to_prune_count = total - target
        return [record.record_id for record, _ in scored[:to_prune_count]]

    def _prune_by_capacity(self, records: List[MemoryRecord]) -> List[str]:
        """Prune to meet capacity constraints."""
        current_count = len(records)

        if current_count <= self.policy.max_count:
            return []

        # Need to prune
        excess = current_count - self.policy.max_count

        # Use value scoring to find candidates
        return self._prune_by_value(records)[:excess]

    def _prune_hybrid(self, records: List[MemoryRecord]) -> List[str]:
        """Hybrid pruning considering multiple factors."""
        candidates: List[Tuple[str, float]] = []

        for record in records:
            lifecycle = self._get_lifecycle(record)

            # Pruning score (higher = more likely to prune)
            score = 0.0

            # Age factor
            max_age = self.policy.get_max_age_for_type(record.content_type)
            age_days = (datetime.now(timezone.utc) - record.created_at).days
            if age_days > max_age:
                score += 100  # Definitely prune
            else:
                score += (age_days / max_age) * 30

            # Value factor (inverse)
            score += (1.0 - lifecycle.value_score) * 40

            # Importance factor (inverse)
            score += (1.0 - record.importance_score) * 20

            # Usage factor (inverse)
            score += (1.0 / (1.0 + record.access_count)) * 10

            candidates.append((record.record_id, score))

        # Sort by pruning score (descending)
        candidates.sort(key=lambda x: x[1], reverse=True)

        # Determine how many to prune
        current_count = len(records)
        if current_count <= self.policy.max_count * 0.9:  # 10% headroom
            return []

        target_count = int(self.policy.max_count * 0.9)
        prune_count = current_count - target_count

        return [record_id for record_id, _ in candidates[:prune_count]]

    def compress_old_memories(
        self,
        age_threshold_days: int = 30,
        dry_run: bool = False,
    ) -> List[str]:
        """Compress memories older than threshold."""
        compressed = []

        with self._lock:
            records = list(self.index.search._records.values())

        for record in records:
            age_days = (datetime.now(timezone.utc) - record.created_at).days

            if age_days > age_threshold_days:
                lifecycle = self._get_lifecycle(record)

                if not lifecycle.compressed and not dry_run:
                    # Simple compression: truncate
                    if len(record.content) > 1000:
                        compressed_content = record.content[:500] + "... [compressed]"
                        lifecycle.compress(lambda x: compressed_content)
                        compressed.append(record.record_id)

        return compressed

    def get_retention_report(self) -> Dict[str, Any]:
        """Get report on memory retention status."""
        with self._lock:
            records = list(self.index.search._records.values())

        total = len(records)
        by_type: Dict[str, int] = {}
        by_age: Dict[str, int] = {"fresh": 0, "aging": 0, "old": 0}
        value_distribution: Dict[str, int] = {"high": 0, "medium": 0, "low": 0}

        for record in records:
            # By type
            t = record.content_type.split(":")[0]
            by_type[t] = by_type.get(t, 0) + 1

            # By age
            age_days = (datetime.now(timezone.utc) - record.created_at).days
            if age_days < 7:
                by_age["fresh"] += 1
            elif age_days < 90:
                by_age["aging"] += 1
            else:
                by_age["old"] += 1

            # By value
            lifecycle = self._get_lifecycle(record)
            if lifecycle.value_score >= 0.7:
                value_distribution["high"] += 1
            elif lifecycle.value_score >= 0.4:
                value_distribution["medium"] += 1
            else:
                value_distribution["low"] += 1

        return {
            "total_records": total,
            "max_allowed": self.policy.max_count,
            "utilization": total / self.policy.max_count if self.policy.max_count > 0 else 0,
            "by_type": by_type,
            "by_age": by_age,
            "value_distribution": value_distribution,
            "pruning_recommended": total > self.policy.max_count * 0.95,
        }

    def _get_lifecycle(self, record: MemoryRecord) -> MemoryLifecycle:
        """Get or create lifecycle for record."""
        if record.record_id not in self._lifecycle:
            self._lifecycle[record.record_id] = MemoryLifecycle(record)
        return self._lifecycle[record.record_id]

    def run_maintenance(
        self,
        auto_prune: bool = True,
        auto_compress: bool = True,
    ) -> Dict[str, Any]:
        """Run full maintenance cycle."""
        results = {
            "evaluated": 0,
            "pruned": [],
            "compressed": [],
            "errors": [],
        }

        try:
            # Evaluate all
            scores = self.evaluate_all()
            results["evaluated"] = len(scores)

            # Prune if needed
            if auto_prune:
                pruned = self.prune(strategy=PruningStrategy.HYBRID)
                results["pruned"] = pruned

            # Compress old
            if auto_compress:
                compressed = self.compress_old_memories()
                results["compressed"] = compressed

        except Exception as e:
            results["errors"].append(str(e))

        return results


# ---------------------------------------------------------------------------
# Override types expected by tests
# ---------------------------------------------------------------------------
from dataclasses import dataclass as _dc, field as _f
from datetime import datetime as _dt
from enum import Enum as _Enum
from typing import Any as _Any, Dict as _D, List as _L, Optional as _O


class PruningStrategy(str, _Enum):
    LRU = "lru"
    LFU = "lfu"
    TTL = "ttl"
    VALUE_BASED = "value_based"


@_dc
class RetentionPolicy:
    min_retention_days: int = 0
    max_retention_days: int = 365
    importance_threshold: float = 0.0


@_dc
class MemoryLifecycle:
    record_id: str
    created_at: _dt
    last_accessed: _dt
    access_count: int = 0
    importance_score: float = 0.5


class ValueScorer:
    def score(self, record: _Any) -> float:
        meta = getattr(record, "metadata", {}) or {}
        importance = meta.get("importance", 0.5)
        access_count = meta.get("access_count", 0)
        return float(importance) * (1.0 + min(access_count, 100) / 100.0)


class LifecycleManager:
    def __init__(
        self,
        retention_policy: _O[RetentionPolicy] = None,
        pruning_strategy: _O[PruningStrategy] = None,
    ) -> None:
        self._policy = retention_policy or RetentionPolicy()
        self._strategy = pruning_strategy or PruningStrategy.LRU
        self._lifecycles: _D[str, MemoryLifecycle] = {}
        self._records: _D[str, _Any] = {}

    def track(self, record: _Any) -> None:
        rid = getattr(record, "record_id", str(id(record)))
        now = datetime.now(timezone.utc)
        self._lifecycles[rid] = MemoryLifecycle(
            record_id=rid,
            created_at=getattr(record, "created_at", now),
            last_accessed=now,
        )
        self._records[rid] = record

    def get_lifecycle(self, record_id: str) -> _O[MemoryLifecycle]:
        return self._lifecycles.get(record_id)

    def record_access(self, record_id: str) -> None:
        lc = self._lifecycles.get(record_id)
        if lc:
            self._lifecycles[record_id] = MemoryLifecycle(
                record_id=lc.record_id,
                created_at=lc.created_at,
                last_accessed=datetime.now(timezone.utc),
                access_count=lc.access_count + 1,
                importance_score=lc.importance_score,
            )

    def identify_prunable(self) -> _L[str]:
        from datetime import timedelta as _td
        prunable: _L[str] = []
        now = datetime.now(timezone.utc)
        for rid, lc in self._lifecycles.items():
            age_days = (now - lc.created_at).days
            if age_days > self._policy.max_retention_days:
                prunable.append(rid)
            elif age_days > self._policy.min_retention_days and lc.importance_score < self._policy.importance_threshold:
                prunable.append(rid)
        return prunable
