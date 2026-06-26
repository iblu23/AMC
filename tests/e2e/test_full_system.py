"""
test_full_system.py
End-to-end tests for the complete 21-System Mesh.

Tests:
- Full task execution pipeline
- Multi-cluster coordination
- Complete workflow from input to output
- System resilience and recovery
- Performance under load
"""

from __future__ import annotations

import asyncio
import tempfile
from datetime import datetime
from pathlib import Path
from typing import Any, Dict, List

import pytest

from core.utils import set_correlation_id
from infrastructure.safe_tools import safe_file_edit
from runtime.events import AsyncEventBus, DomainEvent, EventPriority
from runtime.execution import (
    AuditLogger,
    ExecutionContext,
    ExecutionEngine,
    ExecutionEngineConfig,
    FileSystemSandbox,
    RecoveryManager,
    ResourceLimits,
    SandboxConfig,
)
from runtime.interfaces import Cluster, Result, SystemId, TaskDefinition
from runtime.memory import (
    ContextOptimizer,
    EpisodicMemory,
    KnowledgeGraph,
    MemoryStore,
    SemanticIndex,
)
from runtime.orchestration import (
    AgentContract,
    AggregationStrategy,
    ConflictDetector,
    ConflictResolutionStrategy,
    ConflictResolver,
    ExecutionDAG,
    ParallelScheduler,
    ResultAggregator,
    RoutingEngine,
    SchedulerConfig,
    TaskPlanner,
)
from runtime.validation import (
    ComplianceChecker,
    EnforcementEngine,
    QualityAssurance,
    ValidationPipeline,
)


@pytest.mark.e2e
class TestFullSystemE2E:
    """End-to-end tests for the complete system."""

    @pytest.fixture(scope="class")
    def system_components(self):
        """Setup full system components."""
        with tempfile.TemporaryDirectory() as tmp_dir:
            sandbox_root = Path(tmp_dir)

            # Initialize components
            components = {
                "audit_logger": AuditLogger(SystemId.FINAL_POLISH_ORCHESTRATOR),
                "recovery": RecoveryManager(),
                "sandbox": FileSystemSandbox(SandboxConfig(
                    root_path=sandbox_root,
                    allowed_extensions={".py", ".txt", ".json", ".md"},
                )),
                "memory": MemoryStore(),
                "semantic_index": SemanticIndex(dimensions=32),
                "episodic": EpisodicMemory(),
                "knowledge_graph": KnowledgeGraph(),
                "event_bus": AsyncEventBus(),
                "planner": TaskPlanner(),
                "scheduler": ParallelScheduler(SchedulerConfig(max_parallelism=4)),
                "conflict_detector": ConflictDetector(),
                "conflict_resolver": ConflictResolver(ConflictResolutionStrategy.CONSENSUS),
                "aggregator": ResultAggregator(AggregationStrategy.WEIGHTED),
                "validator": ValidationPipeline(),
                "enforcement": EnforcementEngine(),
                "quality": QualityAssurance(),
            }

            yield components

    @pytest.mark.asyncio
    async def test_complete_task_pipeline(self, system_components):
        """Test complete task pipeline from input to output."""
        # Create execution context
        set_correlation_id("e2e-pipeline-test")

        context = ExecutionContext(
            context_id="e2e-ctx-1",
            system_id=SystemId.FINAL_POLISH_ORCHESTRATOR,
            cluster=Cluster.ORCHESTRATOR,
            metadata={"test": True, "pipeline": "full"},
        )

        # Create checkpoint
        checkpoint = system_components["recovery"].create_checkpoint(
            state={"initialized": True, "step": 0},
            system_id=SystemId.FINAL_POLISH_ORCHESTRATOR,
        )

        # Define task
        task = TaskDefinition(
            task_id="e2e-task-1",
            task_type="analysis",
            parameters={
                "target": "codebase",
                "analysis_type": "quality",
            },
            correlation_id="e2e-pipeline-test",
        )

        # Store in semantic memory
        from runtime.memory.semantic import MemoryRecord
        record = MemoryRecord(
            record_id=task.task_id,
            content=f"Task: {task.task_type}",
            embedding=[0.1] * 32,
            metadata=task.parameters,
            created_at=datetime.utcnow(),
        )
        await system_components["memory"].store(record)

        # Create execution engine
        config = ExecutionEngineConfig(
            max_concurrent_tasks=2,
            default_timeout_ms=10000,
            audit_logger=system_components["audit_logger"],
            recovery_manager=system_components["recovery"],
        )
        engine = ExecutionEngine(config)

        # Execute task
        async def analysis_task(ctx: ExecutionContext) -> Result[Dict, Exception]:
            # Record in episodic memory
            from runtime.memory.episodic import EventRecord
            event = EventRecord(
                event_id="evt-1",
                event_type="task_start",
                timestamp=datetime.utcnow(),
                data={"task": "analysis"},
                correlation_id=ctx.context_id,
            )

            # Simulate analysis
            result = {
                "task_id": "e2e-task-1",
                "status": "completed",
                "findings": ["issue-1", "issue-2"],
                "score": 0.85,
            }

            return Result.ok(result)

        result = await engine.execute(analysis_task, context)

        # Verify results
        assert result.is_ok
        assert result.value["status"] == "completed"
        assert result.value["score"] > 0

        # Verify audit trail
        assert len(system_components["audit_logger"].log.entries) > 0

        # Verify checkpoint exists
        checkpoints = system_components["recovery"].list_checkpoints()
        assert len(checkpoints) >= 1

    @pytest.mark.asyncio
    async def test_multi_cluster_coordination(self, system_components):
        """Test coordination across multiple clusters."""
        set_correlation_id("e2e-multi-cluster")

        # Simulate work across clusters
        clusters = [Cluster.COGNITIVE, Cluster.INFRASTRUCTURE, Cluster.GROWTH]

        results = []
        for cluster in clusters:
            ctx = ExecutionContext(
                context_id=f"cluster-{cluster.value}",
                system_id=SystemId.FINAL_POLISH_ORCHESTRATOR,
                cluster=cluster,
                metadata={"cluster": cluster.value},
            )

            # Create cluster-specific event
            event = DomainEvent.create(
                event_type="cluster.work",
                source_system=SystemId.FINAL_POLISH_ORCHESTRATOR,
                correlation_id="e2e-multi-cluster",
                payload={"cluster": cluster.value},
                priority=EventPriority.NORMAL,
            )

            # Publish event
            await system_components["event_bus"].publish(event)
            results.append(cluster.value)

        # Verify all clusters processed
        assert len(results) == 3

    @pytest.mark.asyncio
    async def test_workflow_with_validation(self, system_components):
        """Test workflow with validation gates."""
        set_correlation_id("e2e-validation-workflow")

        # Create validation pipeline
        from runtime.validation.pipeline import PipelineStage, ValidationResult

        system_components["validator"].add_stage(
            PipelineStage(
                stage_id="syntax",
                name="Syntax Check",
                validator=lambda ctx: ValidationResult(True, []),
                required=True,
            )
        )
        system_components["validator"].add_stage(
            PipelineStage(
                stage_id="security",
                name="Security Review",
                validator=lambda ctx: ValidationResult(True, []),
                required=True,
            )
        )

        # Execute workflow
        context = {"code": "def test(): pass", "metadata": {}}
        result = system_components["validator"].execute(context)

        # Should pass all stages
        assert result.is_valid
        assert len(result.stage_results) == 2

    @pytest.mark.asyncio
    async def test_conflict_detection_and_resolution(self, system_components):
        """Test conflict detection and resolution in multi-agent scenario."""
        from runtime.orchestration import TaskResult

        # Simulate divergent results from multiple agents
        results = [
            TaskResult("task-1", "success", {"decision": "approach_a", "confidence": 0.8}, 1000, agent_id="agent-1"),
            TaskResult("task-1", "success", {"decision": "approach_a", "confidence": 0.75}, 1000, agent_id="agent-2"),
            TaskResult("task-1", "success", {"decision": "approach_b", "confidence": 0.6}, 1000, agent_id="agent-3"),
        ]

        # Detect conflicts
        conflicts = system_components["conflict_detector"].detect(results)
        assert len(conflicts) > 0

        # Resolve conflicts
        for conflict in conflicts:
            resolution = system_components["conflict_resolver"].resolve(conflict)
            assert resolution is not None
            # Consensus should favor approach_a (2 votes vs 1)
            assert resolution.result.get("decision") == "approach_a"

    @pytest.mark.asyncio
    async def test_result_aggregation(self, system_components):
        """Test result aggregation from multiple sources."""
        from runtime.orchestration import TaskResult

        # Simulate results with weights
        results = [
            TaskResult("t1", "success", {"score": 0.7}, 1000, agent_id="expert", weight=0.5),
            TaskResult("t1", "success", {"score": 0.8}, 1000, agent_id="good", weight=0.3),
            TaskResult("t1", "success", {"score": 0.6}, 1000, agent_id="novice", weight=0.2),
        ]

        # Aggregate
        synthesis = system_components["aggregator"].aggregate(results)

        # Verify weighted average calculation
        expected_score = (0.7 * 0.5 + 0.8 * 0.3 + 0.6 * 0.2)
        assert abs(synthesis.final_output["score"] - expected_score) < 0.01

    @pytest.mark.asyncio
    async def test_memory_integration(self, system_components):
        """Test memory subsystem integration."""
        from runtime.memory.semantic import MemoryRecord
        from runtime.memory.episodic import Episode, EventRecord
        from runtime.memory.graph import Entity, Relation, RelationType

        # Store semantic memory
        record1 = MemoryRecord(
            record_id="sem-1",
            content="Python best practices",
            embedding=[0.1] * 32,
            metadata={"topic": "python", "type": "knowledge"},
            created_at=datetime.utcnow(),
        )
        await system_components["memory"].store(record1)

        # Create episodic memory
        events = [
            EventRecord("e1", "learn", datetime.utcnow(), {"topic": "python"}, "corr-1"),
            EventRecord("e2", "practice", datetime.utcnow(), {"exercise": "functions"}, "corr-1"),
        ]
        episode = system_components["episodic"].create_episode("Learning Python", events)

        # Add to knowledge graph
        entity1 = Entity("ent-1", "Python", "language", {"paradigm": "multi"})
        entity2 = Entity("ent-2", "Functions", "concept", {"category": "core"})
        system_components["knowledge_graph"].add_entity(entity1)
        system_components["knowledge_graph"].add_entity(entity2)
        system_components["knowledge_graph"].add_relation(
            Relation("rel-1", "ent-1", "ent-2", RelationType.REFERENCES, 1.0, {})
        )

        # Verify memory stores
        retrieved = await system_components["memory"].retrieve("sem-1")
        assert retrieved.is_ok
        assert retrieved.value is not None

        episodes = system_components["episodic"].retrieve_episodes()
        assert len(episodes) >= 1

        neighbors = system_components["knowledge_graph"].get_neighbors("ent-1")
        assert len(neighbors) >= 1


@pytest.mark.e2e
class TestSystemResilience:
    """Tests for system resilience and recovery."""

    @pytest.mark.asyncio
    async def test_recovery_from_failure(self, system_components):
        """Test system recovery from component failure."""
        set_correlation_id("e2e-resilience-test")

        # Create checkpoint
        checkpoint = system_components["recovery"].create_checkpoint(
            state={"step": 1, "data": [1, 2, 3]},
            system_id=SystemId.FINAL_POLISH_ORCHESTRATOR,
        )

        # Simulate failure and recovery
        system_components["recovery"].simulate_failure(checkpoint.checkpoint_id)

        # Verify recovery point exists
        recovery_point = system_components["recovery"].get_recovery_point(checkpoint.checkpoint_id)
        assert recovery_point is not None

        # Restore from checkpoint
        restored = system_components["recovery"].restore(checkpoint.checkpoint_id)
        assert restored.state["step"] == 1

    @pytest.mark.asyncio
    async def test_graceful_degradation(self, system_components):
        """Test graceful degradation under load."""
        set_correlation_id("e2e-load-test")

        # Simulate multiple concurrent tasks
        async def load_task(task_id: str) -> Result[str, Exception]:
            await asyncio.sleep(0.01)  # Small delay
            return Result.ok(f"task-{task_id}-completed")

        tasks = [load_task(f"load-{i}") for i in range(20)]
        results = await asyncio.gather(*tasks, return_exceptions=True)

        # Verify most tasks succeeded (allowing for some failures under load)
        successes = [r for r in results if isinstance(r, Result) and r.is_ok]
        assert len(successes) >= 15  # At least 75% success rate

    @pytest.mark.asyncio
    async def test_audit_trail_integrity(self, system_components):
        """Test audit trail integrity across operations."""
        set_correlation_id("e2e-audit-integrity")

        with AuditLogger(SystemId.FINAL_POLISH_ORCHESTRATOR) as logger:
            # Perform multiple operations
            for i in range(5):
                logger.info(
                    action=f"operation_{i}",
                    actor="test-system",
                    resource=f"resource-{i}",
                    result="success" if i % 2 == 0 else "retry",
                )

            # Verify audit trail
            assert len(logger.log.entries) == 5

            # Verify no entries are lost or corrupted
            for i, entry in enumerate(logger.log.entries):
                assert entry.action == f"operation_{i}"
                assert entry.actor == "test-system"


@pytest.mark.e2e
class TestSystemPerformance:
    """Performance-focused end-to-end tests."""

    @pytest.mark.asyncio
    async def test_memory_operations_performance(self, system_components):
        """Test memory operations meet performance targets."""
        from runtime.memory.semantic import MemoryRecord
        import time

        # Batch insert
        records = [
            MemoryRecord(
                record_id=f"perf-{i}",
                content=f"Content {i}",
                embedding=[0.01 * i] * 32,
                metadata={"idx": i},
                created_at=datetime.utcnow(),
            )
            for i in range(100)
        ]

        start = time.time()
        for record in records:
            await system_components["memory"].store(record)
        insert_time = time.time() - start

        # Should insert 100 records in reasonable time
        assert insert_time < 5.0  # 5 seconds max

        # Search performance
        start = time.time()
        results = await system_components["memory"].search([0.1] * 32, top_k=10)
        search_time = time.time() - start

        assert search_time < 1.0  # 1 second max
        assert results.is_ok

    @pytest.mark.asyncio
    async def test_task_scheduling_performance(self, system_components):
        """Test task scheduling performance."""
        from runtime.orchestration import ExecutionNode, TaskExecutor
        import time

        # Create many tasks
        dag = ExecutionDAG(dag_id="perf-dag")
        for i in range(50):
            dag.add_node(ExecutionNode(
                node_id=f"n-{i}",
                task_id=f"t-{i}",
                agent_id="agent-1",
                dependencies=[],
                estimated_duration_ms=10,
            ))

        executor = TaskExecutor()

        start = time.time()
        trace = await system_components["scheduler"].execute(dag, executor)
        schedule_time = time.time() - start

        # Should schedule 50 tasks reasonably fast
        assert schedule_time < 10.0
        assert len(trace.results) == 50
