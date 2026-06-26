"""
test_orchestration.py
Unit tests for orchestration modules:
- runtime.orchestration.aggregator
- runtime.orchestration.conflict
- runtime.orchestration.contracts
- runtime.orchestration.planner
- runtime.orchestration.router
- runtime.orchestration.scheduler
- runtime.orchestration.skills
"""

from __future__ import annotations

import asyncio
from datetime import datetime
from typing import Any, Dict, List, Optional, Set
from unittest.mock import MagicMock, Mock

import pytest

from runtime.interfaces import Cluster, Result, SystemId, TaskDefinition, TaskResult
from runtime.orchestration import (
    AgentCapability,
    AgentContract,
    AgentManifest,
    AgentRegistry,
    AggregationStrategy,
    ConflictDetector,
    ConflictResolutionStrategy,
    ConflictResolver,
    DependencyGraph,
    DiscoveredSkill,
    ExecutionDAG,
    ExecutionMode,
    ExecutionNode,
    ExecutionResult,
    ExecutionTrace,
    ParallelScheduler,
    ResultAggregator,
    ResultSynthesis,
    RoutingDecision,
    RoutingEngine,
    RoutingScore,
    SchedulerConfig,
    SkillDiscovery,
    SkillMatcher,
    SkillRegistry,
    TaskConflict,
    TaskContract,
    TaskExecutor,
    TaskPlanner,
)


@pytest.mark.unit
class TestOrchestrationContracts:
    """Tests for runtime.orchestration.contracts module."""

    def test_agent_capability_creation(self):
        """Test creating agent capabilities."""
        cap = AgentCapability(
            skill_id="test_skill",
            confidence=0.95,
            cost_model={"token_estimate": 100},
        )
        assert cap.skill_id == "test_skill"
        assert cap.confidence == 0.95

    def test_agent_contract_creation(self):
        """Test creating agent contracts."""
        contract = AgentContract(
            agent_id="agent-123",
            capabilities=[
                AgentCapability("skill1", 0.9),
                AgentCapability("skill2", 0.8),
            ],
            execution_modes=[ExecutionMode.SYNC, ExecutionMode.ASYNC],
        )
        assert contract.agent_id == "agent-123"
        assert len(contract.capabilities) == 2

    def test_agent_manifest_creation(self):
        """Test creating agent manifests."""
        manifest = AgentManifest(
            agent_id="agent-123",
            name="Test Agent",
            description="A test agent",
            version="1.0.0",
            contracts=[
                AgentContract("agent-123", [AgentCapability("skill1", 0.9)]),
            ],
        )
        assert manifest.name == "Test Agent"
        assert manifest.version == "1.0.0"

    def test_routing_decision_creation(self):
        """Test creating routing decisions."""
        decision = RoutingDecision(
            agent_id="agent-123",
            task_id="task-456",
            confidence=0.92,
            estimated_cost=150,
            estimated_latency_ms=500,
        )
        assert decision.agent_id == "agent-123"
        assert decision.confidence == 0.92

    def test_task_contract_creation(self):
        """Test creating task contracts."""
        contract = TaskContract(
            task_id="task-123",
            required_skills=["skill1", "skill2"],
            execution_mode=ExecutionMode.SYNC,
            deadline_ms=5000,
        )
        assert contract.task_id == "task-123"
        assert "skill1" in contract.required_skills
        assert contract.execution_mode == ExecutionMode.SYNC

    def test_execution_mode_enum(self):
        """Test execution mode enum values."""
        assert ExecutionMode.SYNC.value == "sync"
        assert ExecutionMode.ASYNC.value == "async"
        assert ExecutionMode.BATCH.value == "batch"


@pytest.mark.unit
class TestOrchestrationRouter:
    """Tests for runtime.orchestration.router module."""

    def test_routing_score_creation(self):
        """Test creating routing scores."""
        score = RoutingScore(
            agent_id="agent-123",
            skill_match=0.9,
            cost_score=0.8,
            latency_score=0.7,
            reliability_score=0.95,
            overall_score=0.85,
        )
        assert score.overall_score == 0.85
        assert score.agent_id == "agent-123"

    def test_skill_matcher_match(self):
        """Test skill matching."""
        matcher = SkillMatcher()
        agent_caps = [AgentCapability("python", 0.9), AgentCapability("js", 0.8)]
        required = ["python"]
        result = matcher.match_skills(agent_caps, required)
        assert result.matched
        assert result.confidence > 0

    def test_skill_matcher_no_match(self):
        """Test skill matching with no match."""
        matcher = SkillMatcher()
        agent_caps = [AgentCapability("python", 0.9)]
        required = ["rust"]
        result = matcher.match_skills(agent_caps, required)
        assert not result.matched

    def test_agent_registry_register(self):
        """Test registering agents."""
        registry = AgentRegistry()
        contract = AgentContract("agent-1", [AgentCapability("skill1", 0.9)])
        registry.register(contract)
        assert len(registry.list_agents()) == 1

    def test_agent_registry_find_by_skill(self):
        """Test finding agents by skill."""
        registry = AgentRegistry()
        registry.register(AgentContract("agent-1", [AgentCapability("python", 0.9)]))
        registry.register(AgentContract("agent-2", [AgentCapability("js", 0.8)]))
        python_agents = registry.find_by_skill("python")
        assert len(python_agents) == 1
        assert python_agents[0].agent_id == "agent-1"

    def test_agent_registry_unregister(self):
        """Test unregistering agents."""
        registry = AgentRegistry()
        registry.register(AgentContract("agent-1", []))
        registry.unregister("agent-1")
        assert len(registry.list_agents()) == 0

    def test_routing_engine_route(self):
        """Test routing engine task routing."""
        registry = AgentRegistry()
        registry.register(
            AgentContract("agent-1", [AgentCapability("code_review", 0.95)])
        )
        engine = RoutingEngine(registry)

        task = TaskDefinition(
            task_id="task-1",
            task_type="code_review",
            parameters={"file": "test.py"},
            correlation_id="corr-1",
        )

        decision = engine.route(task)
        assert decision.agent_id == "agent-1"
        assert decision.confidence > 0


@pytest.mark.unit
class TestOrchestrationPlanner:
    """Tests for runtime.orchestration.planner module."""

    def test_execution_node_creation(self):
        """Test creating execution nodes."""
        node = ExecutionNode(
            node_id="node-1",
            task_id="task-1",
            agent_id="agent-1",
            dependencies=[],
            estimated_duration_ms=1000,
        )
        assert node.node_id == "node-1"
        assert node.task_id == "task-1"
        assert node.dependencies == []

    def test_dependency_graph_creation(self):
        """Test creating dependency graphs."""
        graph = DependencyGraph()
        graph.add_node("task-1")
        graph.add_node("task-2")
        graph.add_edge("task-1", "task-2")  # task-1 must complete before task-2
        assert graph.has_edge("task-1", "task-2")
        assert "task-2" in graph.get_dependents("task-1")

    def test_dependency_graph_detect_cycle(self):
        """Test cycle detection in dependency graph."""
        graph = DependencyGraph()
        graph.add_node("a")
        graph.add_node("b")
        graph.add_node("c")
        graph.add_edge("a", "b")
        graph.add_edge("b", "c")
        graph.add_edge("c", "a")  # Creates cycle
        assert graph.has_cycle()

    def test_dependency_graph_topological_sort(self):
        """Test topological sorting."""
        graph = DependencyGraph()
        graph.add_node("a")
        graph.add_node("b")
        graph.add_node("c")
        graph.add_edge("a", "b")
        graph.add_edge("b", "c")
        order = graph.topological_sort()
        assert order.index("a") < order.index("b")
        assert order.index("b") < order.index("c")

    def test_execution_dag_creation(self):
        """Test creating execution DAGs."""
        dag = ExecutionDAG(dag_id="dag-1")
        node1 = ExecutionNode("n1", "t1", "a1", [], 100)
        node2 = ExecutionNode("n2", "t2", "a1", ["n1"], 200)
        dag.add_node(node1)
        dag.add_node(node2)
        assert len(dag.nodes) == 2
        assert "n1" in dag.get_ready_nodes()

    def test_task_planner_create_dag(self):
        """Test task planner DAG creation."""
        planner = TaskPlanner()
        tasks = [
            TaskDefinition("t1", "type1", {}, "corr-1"),
            TaskDefinition("t2", "type2", {}, "corr-1"),
        ]
        dag = planner.create_dag(tasks)
        assert dag.dag_id is not None
        assert len(dag.nodes) == 2

    def test_task_planner_with_dependencies(self):
        """Test task planner with task dependencies."""
        planner = TaskPlanner()
        tasks = [
            TaskDefinition("t1", "type1", {"deps": []}, "corr-1"),
            TaskDefinition("t2", "type2", {"deps": ["t1"]}, "corr-1"),
        ]
        dag = planner.create_dag(tasks)
        node2 = dag.get_node("t2")
        assert "t1" in node2.dependencies


@pytest.mark.unit
class TestOrchestrationScheduler:
    """Tests for runtime.orchestration.scheduler module."""

    def test_scheduler_config_creation(self):
        """Test scheduler configuration."""
        config = SchedulerConfig(
            max_parallelism=4,
            default_timeout_ms=30000,
            retry_attempts=3,
            retry_delay_ms=1000,
        )
        assert config.max_parallelism == 4
        assert config.retry_attempts == 3

    def test_execution_result_creation(self):
        """Test execution result creation."""
        result = ExecutionResult(
            node_id="node-1",
            task_id="task-1",
            status="success",
            output={"result": "data"},
            duration_ms=1500,
            attempts=1,
        )
        assert result.status == "success"
        assert result.duration_ms == 1500

    def test_execution_trace_creation(self):
        """Test execution trace creation."""
        trace = ExecutionTrace(
            trace_id="trace-1",
            dag_id="dag-1",
            start_time=datetime.utcnow(),
            results=[],
        )
        assert trace.trace_id == "trace-1"
        assert len(trace.results) == 0

    def test_task_executor_creation(self):
        """Test task executor creation."""
        executor = TaskExecutor()
        assert executor is not None

    def test_parallel_scheduler_creation(self):
        """Test parallel scheduler creation."""
        config = SchedulerConfig(max_parallelism=2)
        scheduler = ParallelScheduler(config)
        assert scheduler.config.max_parallelism == 2


@pytest.mark.unit
class TestOrchestrationAggregator:
    """Tests for runtime.orchestration.aggregator module."""

    def test_result_synthesis_creation(self):
        """Test result synthesis creation."""
        synthesis = ResultSynthesis(
            final_output={"answer": "42"},
            confidence=0.95,
            sources=["agent-1", "agent-2"],
            reasoning="Combined results",
        )
        assert synthesis.confidence == 0.95
        assert synthesis.final_output["answer"] == "42"

    def test_aggregator_voting_strategy(self):
        """Test voting aggregation strategy."""
        aggregator = ResultAggregator(strategy=AggregationStrategy.VOTING)
        results = [
            TaskResult("t1", "success", {"answer": "A"}, 1000),
            TaskResult("t1", "success", {"answer": "A"}, 1000),
            TaskResult("t1", "success", {"answer": "B"}, 1000),
        ]
        synthesis = aggregator.aggregate(results)
        assert synthesis.final_output["answer"] == "A"  # Majority vote

    def test_aggregator_average_strategy(self):
        """Test average aggregation strategy."""
        aggregator = ResultAggregator(strategy=AggregationStrategy.AVERAGE)
        results = [
            TaskResult("t1", "success", {"score": 0.8}, 1000),
            TaskResult("t1", "success", {"score": 0.9}, 1000),
            TaskResult("t1", "success", {"score": 1.0}, 1000),
        ]
        synthesis = aggregator.aggregate(results)
        assert synthesis.final_output["score"] == 0.9  # Average

    def test_aggregator_weighted_strategy(self):
        """Test weighted aggregation strategy."""
        aggregator = ResultAggregator(strategy=AggregationStrategy.WEIGHTED)
        results = [
            TaskResult("t1", "success", {"val": 10}, 1000, weight=0.5),
            TaskResult("t1", "success", {"val": 20}, 1000, weight=0.5),
        ]
        synthesis = aggregator.aggregate(results)
        assert synthesis.final_output["val"] == 15  # Weighted average

    def test_aggregator_best_strategy(self):
        """Test best aggregation strategy."""
        aggregator = ResultAggregator(strategy=AggregationStrategy.BEST)
        results = [
            TaskResult("t1", "success", {"score": 0.7}, 1000),
            TaskResult("t1", "success", {"score": 0.9}, 1000),
            TaskResult("t1", "success", {"score": 0.8}, 1000),
        ]
        synthesis = aggregator.aggregate(results)
        assert synthesis.final_output["score"] == 0.9  # Best score


@pytest.mark.unit
class TestOrchestrationConflict:
    """Tests for runtime.orchestration.conflict module."""

    def test_task_conflict_creation(self):
        """Test task conflict creation."""
        conflict = TaskConflict(
            conflict_id="conflict-1",
            task_id="task-1",
            conflicting_results=[
                TaskResult("t1", "success", {"ans": "A"}, 1000),
                TaskResult("t1", "success", {"ans": "B"}, 1000),
            ],
            conflict_type="divergent_output",
        )
        assert conflict.task_id == "task-1"
        assert len(conflict.conflicting_results) == 2

    def test_conflict_detector_detect(self):
        """Test conflict detection."""
        detector = ConflictDetector()
        results = [
            TaskResult("t1", "success", {"answer": "yes"}, 1000),
            TaskResult("t1", "success", {"answer": "no"}, 1000),
        ]
        conflicts = detector.detect(results)
        assert len(conflicts) > 0

    def test_conflict_detector_no_conflict(self):
        """Test that identical results don't create conflicts."""
        detector = ConflictDetector()
        results = [
            TaskResult("t1", "success", {"answer": "yes"}, 1000),
            TaskResult("t1", "success", {"answer": "yes"}, 1000),
        ]
        conflicts = detector.detect(results)
        assert len(conflicts) == 0

    def test_conflict_resolver_consensus(self):
        """Test consensus resolution strategy."""
        resolver = ConflictResolver(strategy=ConflictResolutionStrategy.CONSENSUS)
        conflict = TaskConflict(
            "c1",
            "t1",
            [
                TaskResult("t1", "success", {"ans": "A"}, 1000),
                TaskResult("t1", "success", {"ans": "A"}, 1000),
                TaskResult("t1", "success", {"ans": "B"}, 1000),
            ],
            "divergent",
        )
        resolution = resolver.resolve(conflict)
        assert resolution.result["ans"] == "A"  # Consensus

    def test_conflict_resolver_authoritative(self):
        """Test authoritative resolution strategy."""
        resolver = ConflictResolver(strategy=ConflictResolutionStrategy.AUTHORITATIVE)
        conflict = TaskConflict(
            "c1",
            "t1",
            [
                TaskResult("t1", "success", {"ans": "A"}, 1000, agent_id="expert"),
                TaskResult("t1", "success", {"ans": "B"}, 1000, agent_id="novice"),
            ],
            "divergent",
        )
        resolution = resolver.resolve(conflict, authoritative_agent="expert")
        assert resolution.result["ans"] == "A"


@pytest.mark.unit
class TestOrchestrationSkills:
    """Tests for runtime.orchestration.skills module."""

    def test_discovered_skill_creation(self):
        """Test discovered skill creation."""
        skill = DiscoveredSkill(
            skill_id="skill-1",
            name="Code Review",
            description="Reviews code for quality",
            capabilities=["python", "javascript"],
            input_schema={"type": "object"},
            output_schema={"type": "object"},
        )
        assert skill.skill_id == "skill-1"
        assert "python" in skill.capabilities

    def test_skill_registry_register(self):
        """Test skill registration."""
        registry = SkillRegistry()
        skill = DiscoveredSkill(
            "skill-1", "Test Skill", "Description", [], {}, {}
        )
        registry.register(skill)
        assert len(registry.list_skills()) == 1

    def test_skill_registry_find_by_capability(self):
        """Test finding skills by capability."""
        registry = SkillRegistry()
        registry.register(
            DiscoveredSkill("s1", "Skill 1", "Desc", ["python"], {}, {})
        )
        registry.register(
            DiscoveredSkill("s2", "Skill 2", "Desc", ["rust"], {}, {})
        )
        python_skills = registry.find_by_capability("python")
        assert len(python_skills) == 1
        assert python_skills[0].skill_id == "s1"

    def test_skill_registry_search(self):
        """Test skill search by name/description."""
        registry = SkillRegistry()
        registry.register(
            DiscoveredSkill("s1", "Code Review", "Reviews code", [], {}, {})
        )
        registry.register(
            DiscoveredSkill("s2", "Code Generate", "Generates code", [], {}, {})
        )
        results = registry.search("review")
        assert len(results) == 1
        assert results[0].skill_id == "s1"

    def test_skill_discovery_scan(self):
        """Test skill discovery scanning."""
        discovery = SkillDiscovery()
        # Mock agent manifest
        manifest = AgentManifest(
            agent_id="agent-1",
            name="Test Agent",
            description="Test",
            version="1.0.0",
            contracts=[
                AgentContract(
                    "agent-1",
                    [
                        AgentCapability("code_review", 0.9),
                        AgentCapability("testing", 0.8),
                    ],
                )
            ],
        )
        skills = discovery.scan(manifest)
        assert len(skills) == 2
