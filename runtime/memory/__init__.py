"""
runtime/memory/
Persistent Memory and Knowledge Intelligence for the 21-System Mesh

Provides:
- Long-term memory storage with lifecycle management
- Episodic memory for event sequences and traces
- Semantic retrieval with vector similarity search
- Knowledge graph construction and traversal
- Context optimization and relevance ranking
- Memory pruning with value-based retention

Architecture:
- MemoryStore: Unified interface for all memory types
- VectorIndex: Semantic similarity retrieval
- KnowledgeGraph: Entity-relationship reasoning
- EpisodicBuffer: Event sequence storage
- ContextOptimizer: Relevance-based context assembly
"""

from runtime.memory.context import (
    ContextAssembler,
    ContextConfig,
    ContextOptimizer,
    ContextWindow,
    RelevanceScorer,
)
from runtime.memory.episodic import (
    EpisodicBuffer,
    EpisodicMemory,
    Episode,
    EventRecord,
)
from runtime.memory.graph import (
    Entity,
    KnowledgeGraph,
    KnowledgeGraphBuilder,
    Relation,
    RelationType,
)
from runtime.memory.lifecycle import (
    LifecycleManager,
    MemoryLifecycle,
    PruningStrategy,
    RetentionPolicy,
    ValueScorer,
)
from runtime.memory.semantic import (
    MemoryRecord,
    MemoryStore,
    RetrievalResult,
    SemanticIndex,
    SimilaritySearch,
)

__all__ = [
    # Semantic Memory
    "MemoryStore",
    "MemoryRecord",
    "SemanticIndex",
    "SimilaritySearch",
    "RetrievalResult",
    # Episodic Memory
    "EpisodicMemory",
    "EpisodicBuffer",
    "Episode",
    "EventRecord",
    # Knowledge Graph
    "KnowledgeGraph",
    "KnowledgeGraphBuilder",
    "Entity",
    "Relation",
    "RelationType",
    # Context
    "ContextOptimizer",
    "ContextAssembler",
    "ContextWindow",
    "ContextConfig",
    "RelevanceScorer",
    # Lifecycle
    "LifecycleManager",
    "MemoryLifecycle",
    "RetentionPolicy",
    "PruningStrategy",
    "ValueScorer",
]

__version__ = "2026.06.16"
