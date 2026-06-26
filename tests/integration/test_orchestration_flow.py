"""
test_orchestration_flow.py
Integration tests for orchestration flows combining multiple modules.

Tests:
- Router + Planner + Scheduler integration
- Conflict detection and resolution flow
- Result aggregation flow
- Multi-agent task coordination
"""

from __future__ import annotations

import asyncio
from typing import Any, Dict, List

import pytest

from runtime.interfaces import Cluster, Result, SystemId, TaskDefinition, TaskResult
from runtime.orchestration import (
    AgentCapability,
    AgentContract,
    AggregationStrategy,
    ConflictDetector,
    ConflictResolutionStrategy,
    ConflictResolver,
    DependencyGraph,
    ExecutionDAG,
    ExecutionNode,
    ExecutionResult,
    ParallelScheduler,
    ResultAggregator,
    RoutingDecision,
    RoutingEngine,
    SchedulerConfig,
    SkillMatcher,
    TaskConflict,
    TaskContract,
    TaskExecutor,
    TaskPlanner,
)


@pytest.mark.integration
class TestRouterPlannerIntegration:
    """Tests for router and planner integration."""

    def test_router_planner_task_decomposition(self):
        """Test router and planner decompose tasks correctly."""
        from runtime.orchestration.router import AgentRegistry

        # Setup registry with agents
        registry = AgentRegistry()
        registry.register(AgentContract(
            agent_id="agent-1",
            capabilities=[AgentCapability("code_review", 0.95)],
        ))
        registry.register(AgentContract(
            agent_id="agent-2",
            capabilities=[AgentCapability("testing", 0.90)],
        ))

        # Create router
        router = RoutingEngine(registry)

        # Create planner
        planner = TaskPlanner()

        # Define tasks
        tasks = [
            TaskDefinition("t1", "code_review", {"file": "src/main.py"}, "corr-1"),
            TaskDefinition("t2", "testing", {"module": "tests/"}, "corr-1"),
        ]

        # Route tasks to agents
        decisions = [router.route(t) for t in tasks]
        assert len(decisions) == 2
        assert all(d.confidence > 0 for d in decisions)

        # Create execution DAG
        dag = planner.create_dag(tasks)
        assert len(dag.nodes) == 2

    def test_skill_matcher_with_planner(self):
        """Test skill matcher informs planning decisions."""
        matcher = SkillMatcher()

        # Define agent capabilities
        agent_caps = [
            AgentCapability("python", 0.95),
            AgentCapability("javascript", 0.85),
            AgentCapability("rust", 0.70),
        ]

        # Match against required skills
        python_match = matcher.match_skills(agent_caps, ["python"])
        assert python_match.matched
        assert python_match.confidence > 0.9

        rust_match = matcher.match_skills(agent_caps, ["rust", "python"])
        assert rust_match.matched
        assert rust_match.confidence > 0.7

        # No match case
        no_match = matcher.match_skills(agent_caps, ["go", "kotlin"])
        assert not no_match.matched


@pytest.mark.integration
class TestSchedulerExecutionIntegration:
    """Tests for scheduler and execution integration."""

    @pytest.mark.asyncio
    async def test_scheduler_executes_dag(self):
        """Test scheduler executes DAG nodes in order."""
        config = SchedulerConfig(
            max_parallelism=2,
            default_timeout_ms=5000,
        )
        scheduler = ParallelScheduler(config)
        executor = TaskExecutor()

        # Create simple DAG
        dag = ExecutionDAG(dag_id="test-dag")
        dag.add_node(ExecutionNode("n1", "t1", "agent-1", [], 100))
        dag.add_node(ExecutionNode("n2", "t2", "agent-1", ["n1"], 100))
        dag.add_node(ExecutionNode("n3", "t3", "agent-1", ["n1"], 100))

        # Execute
        trace = await scheduler.execute(dag, executor)

        assert trace is not None
        assert len(trace.results) == 3

    @pytest.mark.asyncio
    async def test_scheduler_respects_dependencies(self):
        """Test scheduler respects node dependencies."""
        config = SchedulerConfig(max_parallelism=4)
        scheduler = ParallelScheduler(config)
        executor = TaskExecutor()

        # Create DAG with dependencies
        dag = ExecutionDAG(dag_id="dep-dag")
        dag.add_node(ExecutionNode("n1", "t1", "agent-1", [], 100))
        dag.add_node(ExecutionNode("n2", "t2", "agent-1", ["n1"], 100))
        dag.add_node(ExecutionNode("n3", "t3", "agent-1", ["n2"], 100))

        trace = await scheduler.execute(dag, executor)

        # Verify execution order respects dependencies
        # n1 must complete before n2, n2 before n3
        results = {r.node_id: r for r in trace.results}
        if all(r.status == "success" for r in trace.results):
            assert results["n1"].completed_at <= results["n2"].started_at
            assert results["n2"].completed_at <= results["n3"].started_at


@pytest.mark.integration
class TestConflictResolutionIntegration:
    """Tests for conflict detection and resolution integration."""

    def test_conflict_detector_identifies_conflicts(self):
        """Test conflict detector identifies conflicting results."""
        detector = ConflictDetector()

        results = [
            TaskResult("t1", "success", {"decision": "approach_a"}, 1000, agent_id="agent-1"),
            TaskResult("t1", "success", {"decision": "approach_b"}, 1000, agent_id="agent-2"),
            TaskResult("t1", "success", {"decision": "approach_a"}, 1000, agent_id="agent-3"),
        ]

        conflicts = detector.detect(results)
        assert len(conflicts) > 0
        assert conflicts[0].conflict_type == "divergent_output"

    def test_conflict_detector_no_conflict_on_agreement(self):
        """Test no conflicts when agents agree."""
        detector = ConflictDetector()

        results = [
            TaskResult("t1", "success", {"decision": "approach_a"}, 1000, agent_id="agent-1"),
            TaskResult("t1", "success", {"decision": "approach_a"}, 1000, agent_id="agent-2"),
            TaskResult("t1", "success", {"decision": "approach_a"}, 1000, agent_id="agent-3"),
        ]

        conflicts = detector.detect(results)
        assert len(conflicts) == 0

    def test_conflict_resolver_consensus_strategy(self):
        """Test consensus resolution strategy."""
        detector = ConflictDetector()
        resolver = ConflictResolver(strategy=ConflictResolutionStrategy.CONSENSUS)

        results = [
            TaskResult("t1", "success", {"decision": "approach_a"}, 1000, agent_id="a1"),
            TaskResult("t1", "success", {"decision": "approach_a"}, 1000, agent_id="a2"),
            TaskResult("t1", "success", {"decision": "approach_b"}, 1000, agent_id="a3"),
        ]

        conflicts = detector.detect(results)
        assert len(conflicts) > 0

        resolution = resolver.resolve(conflicts[0])
        assert resolution.result["decision"] == "approach_a"  # Consensus

    def test_conflict_resolver_authoritative_strategy(self):
        """Test authoritative resolution strategy."""
        detector = ConflictDetector()
        resolver = ConflictResolver(strategy=ConflictResolutionStrategy.AUTHORITATIVE)

        results = [
            TaskResult("t1", "success", {"decision": "senior_choice"}, 1000, agent_id="senior"),
            TaskResult("t1", "success", {"decision": "junior_choice"}, 1000, agent_id="junior"),
        ]

        conflicts = detector.detect(results)
        resolution = resolver.resolve(conflicts[0], authoritative_agent="senior")
        assert resolution.result["decision"] == "senior_choice"


@pytest.mark.integration
class TestAggregationIntegration:
    """Tests for result aggregation integration."""

    def test_aggregator_with_router_results(self):
        """Test aggregator processes routed task results."""
        from runtime.orchestration.router import AgentRegistry

        registry = AgentRegistry()
        registry.register(AgentContract("agent-1", [AgentCapability("analysis", 0.9)]))
        registry.register(AgentContract("agent-2", [AgentCapability("analysis", 0.85)]))

        router = RoutingEngine(registry)

        # Simulate task routing and results
        task = TaskDefinition("t1", "analysis", {"data": "test"}, "corr-1")
        decision = router.route(task)

        # Create mock results from multiple agents
        results = [
            TaskResult("t1", "success", {"score": 0.8}, 1000, agent_id="agent-1"),
            TaskResult("t1", "success", {"score": 0.85}, 1000, agent_id="agent-2"),
        ]

        # Aggregate
        aggregator = ResultAggregator(strategy=AggregationStrategy.AVERAGE)
        synthesis = aggregator.aggregate(results)

        assert synthesis is not None
        assert synthesis.confidence > 0

    def test_aggregation_strategies_integration(self):
        """Test different aggregation strategies."""
        results = [
            TaskResult("t1", "success", {"value": 10}, 1000, weight=0.3),
            TaskResult("t1", "success", {"value": 20}, 1000, weight=0.7),
        ]

        # Average strategy
        avg_agg = ResultAggregator(AggregationStrategy.AVERAGE)
        avg_result = avg_agg.aggregate(results)

        # Weighted strategy
        weighted_agg = ResultAggregator(AggregationStrategy.WEIGHTED)
        weighted_result = weighted_agg.aggregate(results)

        # Weighted should favor the higher-weighted result
        assert weighted_result.final_output["value"] != avg_result.final_output["value"]


@pytest.mark.integration
class TestMultiAgentCoordination:
    """Tests for multi-agent task coordination."""

    @pytest.mark.asyncio
    async def test_multi_agent_task_distribution(self):
        """Test distributing tasks to multiple agents."""
        from runtime.orchestration.router import AgentRegistry

        # Setup multi-agent registry
        registry = AgentRegistry()
        for i in range(3):
            registry.register(AgentContract(
                agent_id=f"agent-{i}",
                capabilities=[AgentCapability(f"skill-{i}", 0.9)],
            ))

        router = RoutingEngine(registry)
        planner = TaskPlanner()
        config = SchedulerConfig(max_parallelism=3)
        scheduler = ParallelScheduler(config)
        executor = TaskExecutor()

        # Create tasks for different skills
        tasks = [
            TaskDefinition(f"t{i}", f"skill-{i}", {}, "corr-1")
            for i in range(3)
        ]

        # Route each task
        decisions = [router.route(t) for t in tasks]
        assert len(decisions) == 3
        assert len(set(d.agent_id for d in decisions)) == 3  # Different agents

        # Create and execute DAG
        dag = planner.create_dag(tasks)
        trace = await scheduler.execute(dag, executor)

        assert len(trace.results) == 3

    def test_task_contract_integration(self):
        """Test task contracts with routing and scheduling."""
        from runtime.orchestration.router import AgentRegistry

        registry = AgentRegistry()
        registry.register(AgentContract(
            "qualified-agent",
            [AgentCapability("specialized_task", 0.95)],
            execution_modes=["sync"],
        ))

        router = RoutingEngine(registry)

        # Create task with specific requirements
        task = TaskDefinition(
            task_id="special-task",
            task_type="specialized_task",
            parameters={"complex": True},
            correlation_id="corr-1",
        )
        contract = TaskContract(
            task_id="special-task",
            required_skills=["specialized_task"],
            execution_mode="sync",
            deadline_ms=5000,
        )

        # Route based on contract requirements
        decision = router.route(task, contract=contract)
        assert decision.agent_id == "qualified-agent"
        assert decision.confidence > 0.9


@pytest.mark.integration
class TestOrchestrationFlowE2E:
    """End-to-end orchestration flow tests."""

    @pytest.mark.asyncio
    async def test_complete_orchestration_flow(self):
        """Test complete orchestration from task to result."""
        from runtime.orchestration.router import AgentRegistry

        # Setup
        registry = AgentRegistry()
        registry.register(AgentContract("analyzer", [AgentCapability("analyze", 0.92)]))
        registry.register(AgentContract("validator", [AgentCapability("validate", 0.88)]))

        router = RoutingEngine(registry)
        planner = TaskPlanner()
        scheduler = ParallelScheduler(SchedulerConfig(max_parallelism=2))
        executor = TaskExecutor()
        detector = ConflictDetector()
        resolver = ConflictResolver(ConflictResolutionStrategy.CONSENSUS)
        aggregator = ResultAggregator(AggregationStrategy.WEIGHTED)

        # Define workflow tasks
        tasks = [
            TaskDefinition("t1", "analyze", {"content": "test data"}, "workflow-1"),
            TaskDefinition("t2", "validate", {"target": "t1"}, "workflow-1"),
        ]

        # Route tasks
        routes = [router.route(t) for t in tasks]
        assert len(routes) == 2

        # Create DAG with dependencies
        dag = planner.create_dag(tasks, dependencies={"t2": ["t1"]})
        assert dag.has_dependency("t2", "t1")

        # Execute
        trace = await scheduler.execute(dag, executor)
        assert len(trace.results) == 2

        # Check for conflicts
        results = [r for r in trace.results if hasattr(r, "output")]
        conflicts = detector.detect(results)

        if conflicts:
            for conflict in conflicts:
                resolution = resolver.resolve(conflict)
                # Apply resolution

        # Aggregate successful results
        successful = [r for r in trace.results if r.status == "success"]
        if len(successful) > 1:
            synthesis = aggregator.aggregate([
                TaskResult(r.node_id, r.status, r.output or {}, r.duration_ms)
                for r in successful
            ])
            assert synthesis is not None
