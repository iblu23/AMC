"""
test_memory.py
Unit tests for memory modules:
- runtime.memory.context
- runtime.memory.episodic
- runtime.memory.graph
- runtime.memory.lifecycle
- runtime.memory.semantic
- infrastructure.vector_index
"""

from __future__ import annotations

import math
from datetime import datetime, timedelta
from typing import Any, Dict, List
from unittest.mock import MagicMock, Mock

import pytest

from infrastructure.vector_index import (
    DistanceMetric,
    VectorIndex,
    VectorIndexConfig,
    VectorIndexStats,
    VectorRecord,
)
from runtime.interfaces import Cluster, MemoryRecord, Result, SystemId
from runtime.memory import (
    ContextAssembler,
    ContextConfig,
    ContextOptimizer,
    ContextWindow,
    Entity,
    EpisodicBuffer,
    EpisodicMemory,
    Episode,
    EventRecord,
    KnowledgeGraph,
    KnowledgeGraphBuilder,
    LifecycleManager,
    MemoryLifecycle,
    MemoryRecord,
    MemoryStore,
    PruningStrategy,
    Relation,
    RelationType,
    RelevanceScorer,
    RetentionPolicy,
    RetrievalResult,
    SemanticIndex,
    SimilaritySearch,
    ValueScorer,
)


@pytest.mark.unit
class TestSemanticMemory:
    """Tests for runtime.memory.semantic module."""

    def test_memory_record_creation(self):
        """Test creating memory records."""
        record = MemoryRecord(
            record_id="rec-123",
            content="Test content",
            embedding=[0.1] * 32,
            metadata={"source": "test"},
            created_at=datetime.utcnow(),
        )
        assert record.record_id == "rec-123"
        assert record.content == "Test content"

    def test_retrieval_result_creation(self):
        """Test retrieval result creation."""
        record = MemoryRecord(
            record_id="rec-1",
            content="Test",
            embedding=[],
            metadata={},
            created_at=datetime.utcnow(),
        )
        result = RetrievalResult(
            record=record,
            score=0.95,
            distance=0.05,
        )
        assert result.score == 0.95
        assert result.record.record_id == "rec-1"

    def test_similarity_search_creation(self):
        """Test similarity search creation."""
        search = SimilaritySearch(
            query="test query",
            query_embedding=[0.1] * 32,
            top_k=5,
            threshold=0.7,
        )
        assert search.query == "test query"
        assert search.top_k == 5

    def test_semantic_index_creation(self):
        """Test semantic index creation."""
        index = SemanticIndex(dimensions=64)
        assert index.dimensions == 64

    def test_semantic_index_add_and_search(self):
        """Test adding and searching in semantic index."""
        index = SemanticIndex(dimensions=32)

        # Add records
        for i in range(5):
            record = MemoryRecord(
                record_id=f"rec-{i}",
                content=f"Content {i}",
                embedding=[0.1 * i] * 32,
                metadata={},
                created_at=datetime.utcnow(),
            )
            index.add(record)

        # Search
        results = index.search(query_embedding=[0.1] * 32, top_k=3)
        assert len(results) == 3


@pytest.mark.unit
class TestEpisodicMemory:
    """Tests for runtime.memory.episodic module."""

    def test_event_record_creation(self):
        """Test creating event records."""
        event = EventRecord(
            event_id="evt-123",
            event_type="user_action",
            timestamp=datetime.utcnow(),
            data={"action": "click", "target": "button"},
            correlation_id="corr-1",
        )
        assert event.event_id == "evt-123"
        assert event.event_type == "user_action"

    def test_episode_creation(self):
        """Test creating episodes."""
        episode = Episode(
            episode_id="ep-123",
            title="Test Episode",
            events=[
                EventRecord(
                    "evt-1",
                    "start",
                    datetime.utcnow(),
                    {},
                    "corr-1",
                )
            ],
            start_time=datetime.utcnow(),
            end_time=datetime.utcnow(),
            metadata={"task": "test"},
        )
        assert episode.episode_id == "ep-123"
        assert len(episode.events) == 1

    def test_episodic_buffer_creation(self):
        """Test episodic buffer creation."""
        buffer = EpisodicBuffer(max_events=100)
        assert buffer.max_events == 100

    def test_episodic_buffer_add_event(self):
        """Test adding events to buffer."""
        buffer = EpisodicBuffer(max_events=10)
        event = EventRecord(
            "evt-1",
            "test",
            datetime.utcnow(),
            {},
            "corr-1",
        )
        buffer.add_event(event)
        assert len(buffer.events) == 1

    def test_episodic_buffer_max_size(self):
        """Test buffer size limit."""
        buffer = EpisodicBuffer(max_events=3)
        for i in range(5):
            buffer.add_event(
                EventRecord(f"evt-{i}", "test", datetime.utcnow(), {}, "corr-1")
            )
        assert len(buffer.events) == 3

    def test_episodic_memory_create_episode(self):
        """Test creating episodes in episodic memory."""
        memory = EpisodicMemory()
        buffer = EpisodicBuffer()
        for i in range(5):
            buffer.add_event(
                EventRecord(f"evt-{i}", "test", datetime.utcnow(), {}, "corr-1")
            )

        episode = memory.create_episode("Test Episode", buffer.events)
        assert episode.title == "Test Episode"
        assert len(episode.events) == 5

    def test_episodic_memory_retrieve_episodes(self):
        """Test retrieving episodes."""
        memory = EpisodicMemory()
        episode1 = memory.create_episode("Episode 1", [])
        episode2 = memory.create_episode("Episode 2", [])

        episodes = memory.retrieve_episodes(limit=10)
        assert len(episodes) == 2


@pytest.mark.unit
class TestKnowledgeGraph:
    """Tests for runtime.memory.graph module."""

    def test_entity_creation(self):
        """Test creating entities."""
        entity = Entity(
            entity_id="ent-123",
            name="TestEntity",
            entity_type="class",
            attributes={"file": "test.py", "line": 42},
        )
        assert entity.entity_id == "ent-123"
        assert entity.name == "TestEntity"
        assert entity.entity_type == "class"

    def test_relation_creation(self):
        """Test creating relations."""
        relation = Relation(
            relation_id="rel-123",
            source_id="ent-1",
            target_id="ent-2",
            relation_type=RelationType.DEPENDS_ON,
            weight=1.0,
            attributes={},
        )
        assert relation.relation_type == RelationType.DEPENDS_ON
        assert relation.source_id == "ent-1"
        assert relation.target_id == "ent-2"

    def test_relation_type_enum(self):
        """Test relation type enum values."""
        assert RelationType.DEPENDS_ON.value == "depends_on"
        assert RelationType.IMPORTS.value == "imports"
        assert RelationType.CALLS.value == "calls"
        assert RelationType.IMPLEMENTS.value == "implements"
        assert RelationType.EXTENDS.value == "extends"
        assert RelationType.REFERENCES.value == "references"

    def test_knowledge_graph_creation(self):
        """Test knowledge graph creation."""
        graph = KnowledgeGraph()
        assert len(graph.entities) == 0
        assert len(graph.relations) == 0

    def test_knowledge_graph_add_entity(self):
        """Test adding entities to graph."""
        graph = KnowledgeGraph()
        entity = Entity("ent-1", "ClassA", "class", {})
        graph.add_entity(entity)
        assert len(graph.entities) == 1
        assert graph.get_entity("ent-1").name == "ClassA"

    def test_knowledge_graph_add_relation(self):
        """Test adding relations to graph."""
        graph = KnowledgeGraph()
        graph.add_entity(Entity("ent-1", "ClassA", "class", {}))
        graph.add_entity(Entity("ent-2", "ClassB", "class", {}))
        relation = Relation("rel-1", "ent-1", "ent-2", RelationType.DEPENDS_ON, 1.0, {})
        graph.add_relation(relation)
        assert len(graph.relations) == 1

    def test_knowledge_graph_get_neighbors(self):
        """Test getting entity neighbors."""
        graph = KnowledgeGraph()
        graph.add_entity(Entity("ent-1", "A", "class", {}))
        graph.add_entity(Entity("ent-2", "B", "class", {}))
        graph.add_entity(Entity("ent-3", "C", "class", {}))
        graph.add_relation(Relation("r1", "ent-1", "ent-2", RelationType.DEPENDS_ON, 1.0, {}))
        graph.add_relation(Relation("r2", "ent-1", "ent-3", RelationType.CALLS, 1.0, {}))

        neighbors = graph.get_neighbors("ent-1")
        assert len(neighbors) == 2

    def test_knowledge_graph_find_paths(self):
        """Test finding paths between entities."""
        graph = KnowledgeGraph()
        graph.add_entity(Entity("ent-1", "A", "class", {}))
        graph.add_entity(Entity("ent-2", "B", "class", {}))
        graph.add_entity(Entity("ent-3", "C", "class", {}))
        graph.add_relation(Relation("r1", "ent-1", "ent-2", RelationType.DEPENDS_ON, 1.0, {}))
        graph.add_relation(Relation("r2", "ent-2", "ent-3", RelationType.DEPENDS_ON, 1.0, {}))

        paths = graph.find_paths("ent-1", "ent-3")
        assert len(paths) > 0

    def test_knowledge_graph_builder_build_from_code(self):
        """Test building graph from code."""
        builder = KnowledgeGraphBuilder()
        code = """
class A:
    def method(self):
        b = B()
        b.do_something()

class B:
    def do_something(self):
        pass
"""
        graph = builder.build_from_code(code, language="python")
        assert len(graph.entities) >= 2
        assert len(graph.relations) >= 1


@pytest.mark.unit
class TestMemoryContext:
    """Tests for runtime.memory.context module."""

    def test_context_window_creation(self):
        """Test creating context windows."""
        window = ContextWindow(
            max_tokens=4000,
            current_tokens=1000,
            reserved_tokens=500,
        )
        assert window.max_tokens == 4000
        assert window.available_tokens == 2500

    def test_context_config_creation(self):
        """Test creating context configuration."""
        config = ContextConfig(
            max_context_tokens=8000,
            relevance_threshold=0.7,
            recency_weight=0.3,
            importance_weight=0.4,
            similarity_weight=0.3,
        )
        assert config.max_context_tokens == 8000
        assert config.relevance_threshold == 0.7

    def test_relevance_scorer_score(self):
        """Test relevance scoring."""
        scorer = RelevanceScorer()
        record = MemoryRecord(
            record_id="rec-1",
            content="Python programming",
            embedding=[0.1] * 32,
            metadata={"importance": 0.9},
            created_at=datetime.utcnow(),
        )
        query = [0.15] * 32
        score = scorer.score(record, query_embedding=query)
        assert 0 <= score <= 1

    def test_context_optimizer_optimize(self):
        """Test context optimization."""
        optimizer = ContextOptimizer(
            config=ContextConfig(max_context_tokens=1000)
        )
        records = [
            MemoryRecord(
                record_id=f"rec-{i}",
                content=f"Content {i}",
                embedding=[0.1] * 32,
                metadata={},
                created_at=datetime.utcnow(),
            )
            for i in range(10)
        ]
        optimized = optimizer.optimize(records, query="test query")
        assert len(optimized) <= 10

    def test_context_assembler_assemble(self):
        """Test context assembly."""
        assembler = ContextAssembler(
            config=ContextConfig(max_context_tokens=2000)
        )
        semantic_memories = [MemoryRecord("r1", "Semantic content", [0.1] * 32, {}, datetime.utcnow())]
        episodic_memories = [Episode("e1", "Episode", [], datetime.utcnow(), datetime.utcnow(), {})]
        graph_entities = [Entity("ent-1", "Entity", "type", {})]

        context = assembler.assemble(
            semantic=semantic_memories,
            episodic=episodic_memories,
            entities=graph_entities,
            query="test",
        )
        assert context is not None


@pytest.mark.unit
class TestMemoryLifecycle:
    """Tests for runtime.memory.lifecycle module."""

    def test_retention_policy_creation(self):
        """Test creating retention policies."""
        policy = RetentionPolicy(
            min_retention_days=7,
            max_retention_days=365,
            importance_threshold=0.5,
        )
        assert policy.min_retention_days == 7
        assert policy.max_retention_days == 365

    def test_pruning_strategy_enum(self):
        """Test pruning strategy enum."""
        assert PruningStrategy.LRU.value == "lru"
        assert PruningStrategy.LFU.value == "lfu"
        assert PruningStrategy.TTL.value == "ttl"
        assert PruningStrategy.VALUE_BASED.value == "value_based"

    def test_value_scorer_score(self):
        """Test value scoring for memory retention."""
        scorer = ValueScorer()
        record = MemoryRecord(
            record_id="rec-1",
            content="Important content",
            embedding=[0.1] * 32,
            metadata={"access_count": 100, "importance": 0.9},
            created_at=datetime.utcnow() - timedelta(days=1),
        )
        score = scorer.score(record)
        assert score > 0

    def test_memory_lifecycle_creation(self):
        """Test memory lifecycle creation."""
        lifecycle = MemoryLifecycle(
            record_id="rec-1",
            created_at=datetime.utcnow(),
            last_accessed=datetime.utcnow(),
            access_count=0,
            importance_score=0.5,
        )
        assert lifecycle.record_id == "rec-1"
        assert lifecycle.access_count == 0

    def test_lifecycle_manager_track(self):
        """Test lifecycle tracking."""
        manager = LifecycleManager()
        record = MemoryRecord(
            record_id="rec-1",
            content="Test",
            embedding=[0.1] * 32,
            metadata={},
            created_at=datetime.utcnow(),
        )
        manager.track(record)
        assert manager.get_lifecycle("rec-1") is not None

    def test_lifecycle_manager_access(self):
        """Test recording memory access."""
        manager = LifecycleManager()
        record = MemoryRecord(
            record_id="rec-1",
            content="Test",
            embedding=[0.1] * 32,
            metadata={},
            created_at=datetime.utcnow(),
        )
        manager.track(record)
        manager.record_access("rec-1")
        lifecycle = manager.get_lifecycle("rec-1")
        assert lifecycle.access_count == 1

    def test_lifecycle_manager_prune(self):
        """Test memory pruning."""
        manager = LifecycleManager(
            retention_policy=RetentionPolicy(
                min_retention_days=0,
                max_retention_days=30,
            ),
            pruning_strategy=PruningStrategy.VALUE_BASED,
        )
        # Add old, low-value records
        for i in range(5):
            record = MemoryRecord(
                record_id=f"rec-{i}",
                content=f"Old content {i}",
                embedding=[0.1] * 32,
                metadata={"importance": 0.1},
                created_at=datetime.utcnow() - timedelta(days=100),
            )
            manager.track(record)

        to_prune = manager.identify_prunable()
        assert len(to_prune) > 0


@pytest.mark.unit
class TestVectorIndex:
    """Tests for infrastructure.vector_index module."""

    def test_vector_record_creation(self):
        """Test creating vector records."""
        record = VectorRecord(
            id="vec-123",
            vector=[0.1, 0.2, 0.3],
            metadata={"source": "test"},
        )
        assert record.id == "vec-123"
        assert len(record.vector) == 3

    def test_distance_metric_enum(self):
        """Test distance metric enum."""
        assert DistanceMetric.COSINE.value == "cosine"
        assert DistanceMetric.EUCLIDEAN.value == "euclidean"
        assert DistanceMetric.DOT_PRODUCT.value == "dot_product"
        assert DistanceMetric.MANHATTAN.value == "manhattan"

    def test_vector_index_config_creation(self):
        """Test vector index configuration."""
        config = VectorIndexConfig(
            dimensions=128,
            metric=DistanceMetric.COSINE,
            max_entries=10000,
        )
        assert config.dimensions == 128
        assert config.metric == DistanceMetric.COSINE

    def test_vector_index_add(self):
        """Test adding vectors to index."""
        config = VectorIndexConfig(dimensions=32, metric=DistanceMetric.COSINE)
        index = VectorIndex(config)

        for i in range(10):
            record = VectorRecord(
                id=f"vec-{i}",
                vector=[0.1 * i] * 32,
                metadata={"idx": i},
            )
            index.add(record)

        assert index.stats().entry_count == 10

    def test_vector_index_search_cosine(self):
        """Test cosine similarity search."""
        config = VectorIndexConfig(dimensions=32, metric=DistanceMetric.COSINE)
        index = VectorIndex(config)

        # Add normalized vectors
        for i in range(5):
            vec = [0.0] * 32
            vec[i] = 1.0  # One-hot vectors
            index.add(VectorRecord(id=f"vec-{i}", vector=vec, metadata={}))

        # Search with similar vector
        query = [0.0] * 32
        query[0] = 1.0
        results = index.search(query, top_k=3)
        assert len(results) == 3
        assert results[0].id == "vec-0"  # Most similar

    def test_vector_index_search_euclidean(self):
        """Test euclidean distance search."""
        config = VectorIndexConfig(dimensions=3, metric=DistanceMetric.EUCLIDEAN)
        index = VectorIndex(config)

        index.add(VectorRecord(id="a", vector=[0, 0, 0], metadata={}))
        index.add(VectorRecord(id="b", vector=[1, 1, 1], metadata={}))
        index.add(VectorRecord(id="c", vector=[10, 10, 10], metadata={}))

        results = index.search([0, 0, 0], top_k=2)
        assert results[0].id == "a"  # Closest

    def test_vector_index_delete(self):
        """Test deleting vectors from index."""
        config = VectorIndexConfig(dimensions=32)
        index = VectorIndex(config)
        index.add(VectorRecord(id="to-delete", vector=[0.1] * 32, metadata={}))
        index.delete("to-delete")
        assert index.stats().entry_count == 0

    def test_vector_index_stats(self):
        """Test index statistics."""
        config = VectorIndexConfig(dimensions=32, max_entries=100)
        index = VectorIndex(config)

        for i in range(50):
            index.add(VectorRecord(id=f"vec-{i}", vector=[0.01 * i] * 32, metadata={}))

        stats = index.stats()
        assert stats.entry_count == 50
        assert stats.dimensions == 32
        assert stats.utilization_percent == 50.0

    def test_vector_index_update(self):
        """Test updating existing vectors."""
        config = VectorIndexConfig(dimensions=32)
        index = VectorIndex(config)
        index.add(VectorRecord(id="update-me", vector=[0.1] * 32, metadata={"version": 1}))
        index.update("update-me", vector=[0.5] * 32, metadata={"version": 2})

        results = index.search([0.5] * 32, top_k=1)
        assert results[0].id == "update-me"
        assert results[0].metadata["version"] == 2

    def test_vector_index_batch_add(self):
        """Test batch vector addition."""
        config = VectorIndexConfig(dimensions=32)
        index = VectorIndex(config)

        records = [
            VectorRecord(id=f"batch-{i}", vector=[0.01 * i] * 32, metadata={"batch": True})
            for i in range(100)
        ]
        index.add_batch(records)
        assert index.stats().entry_count == 100
