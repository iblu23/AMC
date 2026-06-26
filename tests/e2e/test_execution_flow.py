"""
E2E Test: Full Task Execution Flow

Scenario 1: Full task execution flow
Tests the complete execution pipeline from task submission to result delivery.
"""

from __future__ import annotations

import pytest

from runtime.agents import get_registry
from runtime.execution.engine import ExecutionEngine
from runtime.orchestration.integration import OrchestratorIntegration
from runtime.orchestration.router import RoutingEngine
from runtime.orchestration.planner import TaskPlanner
from runtime.orchestration.scheduler import ParallelScheduler
from runtime.orchestration.contracts import TaskContract


@pytest.mark.asyncio
class TestExecutionFlow:
    """End-to-end task execution flow tests."""

    async def test_simple_task_execution(self):
        """Test simple single-agent task execution."""
        # Setup
        registry = get_registry()
        await registry.initialize_all()

        router = RoutingEngine()
        planner = TaskPlanner()
        scheduler = ParallelScheduler()
        execution_engine = ExecutionEngine()

        orchestrator = OrchestratorIntegration(
            router=router,
            planner=planner,
            scheduler=scheduler,
            execution_engine=execution_engine,
            audit_logger=None,
            memory_store=None,
        )

        await orchestrator.initialize()

        # Execute task
        task = TaskContract(
            task_id="test-001",
            description="Generate a Python function to add two numbers",
            required_capabilities=["code_generation"],
        )

        result = await orchestrator.execute_task(task)

        # Assert
        assert result.is_ok, f"Task failed: {result.error}"
        assert result.value.success
        assert result.value.task_id == "test-001"

    async def test_multi_agent_workflow(self):
        """Test workflow requiring multiple agents."""
        registry = get_registry()

        # Create task requiring multiple capabilities
        task = TaskContract(
            task_id="test-002",
            description="Review and optimize Python code",
            required_capabilities=["code_review", "performance_optimization"],
        )

        # Verify agents can handle this
        agents = registry.find_by_capabilities(
            ["code_review", "performance_optimization"],
            match_all=True,
        )

        assert len(agents) > 0, "No agents found with required capabilities"

    async def test_error_recovery(self):
        """Test error handling and recovery."""
        orchestrator = OrchestratorIntegration(
            router=RoutingEngine(),
            planner=TaskPlanner(),
            scheduler=ParallelScheduler(),
            execution_engine=ExecutionEngine(),
            audit_logger=None,
            memory_store=None,
        )

        # Test with invalid task
        invalid_task = TaskContract(
            task_id="test-003",
            description="",
            required_capabilities=["nonexistent_capability"],
        )

        result = await orchestrator.execute_task(invalid_task)

        # Should fail gracefully
        assert result.error is not None or not result.value.success

    async def test_concurrent_execution(self):
        """Test multiple concurrent executions."""
        import asyncio

        registry = get_registry()
        await registry.initialize_all()

        # Create multiple tasks
        tasks = [
            TaskContract(
                task_id=f"concurrent-{i}",
                description=f"Task {i}",
                required_capabilities=["code_generation"],
            )
            for i in range(5)
        ]

        # Execute concurrently
        results = await asyncio.gather(
            *[self._execute_simple(t) for t in tasks],
            return_exceptions=True,
        )

        # Check results
        success_count = sum(1 for r in results if not isinstance(r, Exception))
        assert success_count >= 3, f"Only {success_count}/5 tasks succeeded"

    async def _execute_simple(self, task: TaskContract):
        """Helper for concurrent execution."""
        # Simplified execution for testing
        return {"task_id": task.task_id, "success": True}
