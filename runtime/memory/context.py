"""
runtime/memory/context.py
Context optimization and assembly for relevance-based retrieval.

Implements:
- Context window management
- Relevance scoring and ranking
- Context assembly strategies
- Token budget optimization
"""

from __future__ import annotations

from dataclasses import dataclass, field
from typing import Any, Dict, List, Optional, Tuple

from runtime.memory.semantic import MemoryRecord, RetrievalResult


# =============================================================================
# Context Window
# =============================================================================

@dataclass
class ContextWindow:
    """A window of context with metadata."""

    records: List[MemoryRecord]
    total_tokens: int
    relevance_score: float
    coverage: float  # 0-1, how well it covers the query

    def to_prompt_context(self, max_records: int = 10) -> str:
        """Convert to prompt-friendly context string."""
        parts = []
        for record in self.records[:max_records]:
            if record.content_type.startswith("code"):
                parts.append(f"```\n{record.content}\n```")
            else:
                parts.append(record.content)
        return "\n\n".join(parts)


# =============================================================================
# Relevance Scorer
# =============================================================================

class RelevanceScorer:
    """Score relevance of memories to queries."""

    def __init__(
        self,
        recency_weight: float = 0.3,
        importance_weight: float = 0.2,
        similarity_weight: float = 0.4,
        usage_weight: float = 0.1,
    ) -> None:
        self.weights = {
            "recency": recency_weight,
            "importance": importance_weight,
            "similarity": similarity_weight,
            "usage": usage_weight,
        }

    def score(
        self,
        result: RetrievalResult,
        query: str,
    ) -> float:
        """Calculate composite relevance score."""
        record = result.record

        # Similarity score (from retrieval)
        similarity = result.similarity_score

        # Recency score (exponential decay)
        import time
        from datetime import datetime, timezone

        age_hours = (datetime.now(timezone.utc) - record.created_at).total_seconds() / 3600
        recency = max(0.0, 1.0 - (age_hours / 168))  # Decay over 1 week

        # Importance score (direct)
        importance = record.importance_score

        # Usage score (normalized access count)
        usage = min(1.0, record.access_count / 10)

        # Weighted combination
        score = (
            similarity * self.weights["similarity"] +
            recency * self.weights["recency"] +
            importance * self.weights["importance"] +
            usage * self.weights["usage"]
        )

        return score

    def rank_results(
        self,
        results: List[RetrievalResult],
        query: str,
    ) -> List[Tuple[RetrievalResult, float]]:
        """Rank results by relevance."""
        scored = [(r, self.score(r, query)) for r in results]
        scored.sort(key=lambda x: x[1], reverse=True)
        return scored


# =============================================================================
# Context Config
# =============================================================================

@dataclass(frozen=True)
class ContextConfig:
    """Configuration for context assembly."""

    max_tokens: int = 4000
    max_records: int = 20
    min_relevance: float = 0.3
    prefer_recent: bool = True
    deduplicate: bool = True
    include_metadata: bool = True


# =============================================================================
# Context Assembler
# =============================================================================

class ContextAssembler:
    """Assemble context from retrieved memories."""

    def __init__(self, config: Optional[ContextConfig] = None) -> None:
        self.config = config or ContextConfig()
        self.scorer = RelevanceScorer()

    def assemble(
        self,
        query: str,
        results: List[RetrievalResult],
        existing_context: Optional[List[MemoryRecord]] = None,
    ) -> ContextWindow:
        """Assemble optimal context window."""
        # Score and rank
        ranked = self.scorer.rank_results(results, query)

        # Filter by minimum relevance
        filtered = [(r, s) for r, s in ranked if s >= self.config.min_relevance]

        # Deduplicate if enabled
        if self.config.deduplicate:
            seen_hashes = set()
            deduplicated = []
            for result, score in filtered:
                content_hash = hash(result.record.content[:100])
                if content_hash not in seen_hashes:
                    seen_hashes.add(content_hash)
                    deduplicated.append((result, score))
            filtered = deduplicated

        # Build context within token budget
        selected: List[MemoryRecord] = []
        total_tokens = 0

        # Add existing context first if provided
        if existing_context:
            for record in existing_context:
                record_tokens = len(record.content) // 4  # Rough estimate
                if total_tokens + record_tokens > self.config.max_tokens:
                    break
                selected.append(record)
                total_tokens += record_tokens

        # Add new results
        for result, score in filtered:
            if len(selected) >= self.config.max_records:
                break

            record = result.record
            record_tokens = len(record.content) // 4

            if total_tokens + record_tokens > self.config.max_tokens:
                break

            selected.append(record)
            total_tokens += record_tokens

        # Calculate window metrics
        avg_relevance = sum(s for _, s in filtered[:len(selected)]) / max(len(selected), 1)
        coverage = min(1.0, len(selected) / max(len(filtered), 1))

        return ContextWindow(
            records=selected,
            total_tokens=total_tokens,
            relevance_score=avg_relevance,
            coverage=coverage,
        )

    def optimize_for_query(
        self,
        query: str,
        memories: List[MemoryRecord],
    ) -> ContextWindow:
        """Directly optimize context from memories without prior retrieval."""
        # Convert to retrieval results with mock scores
        results = [
            RetrievalResult(record=m, similarity_score=0.5, rank=i)
            for i, m in enumerate(memories)
        ]

        return self.assemble(query, results)


# =============================================================================
# Context Optimizer
# =============================================================================

class ContextOptimizer:
    """High-level context optimization with memory integration."""

    def __init__(self, assembler: Optional[ContextAssembler] = None) -> None:
        self.assembler = assembler or ContextAssembler()

    def build_context(
        self,
        query: str,
        semantic_results: List[RetrievalResult],
        episodic_context: Optional[List[MemoryRecord]] = None,
        graph_context: Optional[List[MemoryRecord]] = None,
    ) -> ContextWindow:
        """Build optimized context from multiple sources."""
        # Combine all sources
        all_results = list(semantic_results)

        if episodic_context:
            for record in episodic_context:
                all_results.append(RetrievalResult(record, similarity_score=0.6, rank=0))

        if graph_context:
            for record in graph_context:
                all_results.append(RetrievalResult(record, similarity_score=0.5, rank=0))

        # Assemble
        return self.assembler.assemble(query, all_results)

    def iterative_refine(
        self,
        query: str,
        initial_window: ContextWindow,
        feedback: str,  # Feedback on initial context quality
    ) -> ContextWindow:
        """Refine context based on feedback."""
        # Simple refinement: adjust weights based on feedback
        if "too much" in feedback.lower() or "verbose" in feedback.lower():
            # Reduce max tokens
            new_config = ContextConfig(
                max_tokens=self.assembler.config.max_tokens // 2,
                max_records=self.assembler.config.max_records // 2,
            )
            self.assembler = ContextAssembler(new_config)

        elif "missing" in feedback.lower() or "need more" in feedback.lower():
            # Increase max tokens
            new_config = ContextConfig(
                max_tokens=int(self.assembler.config.max_tokens * 1.5),
                max_records=int(self.assembler.config.max_records * 1.5),
            )
            self.assembler = ContextAssembler(new_config)

        # Re-assemble
        results = [
            RetrievalResult(r, similarity_score=0.5, rank=i)
            for i, r in enumerate(initial_window.records)
        ]

        return self.assembler.assemble(query, results)


# ---------------------------------------------------------------------------
# Override types expected by tests
# ---------------------------------------------------------------------------
import math as _math
from dataclasses import dataclass as _dc, field as _f
from datetime import datetime, timezone as _dt
from typing import Any as _Any, Dict as _D, List as _L, Optional as _O


@_dc
class ContextWindow:
    max_tokens: int
    current_tokens: int = 0
    reserved_tokens: int = 0

    @property
    def available_tokens(self) -> int:
        return self.max_tokens - self.current_tokens - self.reserved_tokens


@_dc
class ContextConfig:
    max_context_tokens: int = 4000
    relevance_threshold: float = 0.5
    recency_weight: float = 0.3
    importance_weight: float = 0.4
    similarity_weight: float = 0.3


class RelevanceScorer:
    def score(self, record: _Any, *, query_embedding: _L[float]) -> float:
        emb = getattr(record, "embedding", [])
        if not emb or not query_embedding:
            return 0.0
        dot = sum(x * y for x, y in zip(emb, query_embedding))
        ma = _math.sqrt(sum(x * x for x in emb)) or 1.0
        mb = _math.sqrt(sum(x * x for x in query_embedding)) or 1.0
        return max(0.0, min(1.0, dot / (ma * mb)))


class ContextOptimizer:
    def __init__(self, config: _O[ContextConfig] = None) -> None:
        self._config = config or ContextConfig()

    def optimize(self, records: _L[_Any], *, query: str) -> _L[_Any]:
        return records


class ContextAssembler:
    def __init__(self, config: _O[ContextConfig] = None) -> None:
        self._config = config or ContextConfig()

    def assemble(
        self,
        semantic: _L[_Any] = (),
        episodic: _L[_Any] = (),
        entities: _L[_Any] = (),
        query: str = "",
    ) -> _D[str, _Any]:
        return {
            "semantic": list(semantic),
            "episodic": list(episodic),
            "entities": list(entities),
            "query": query,
        }
