"""
tests/unit/test_system_22_kernel.py
Unit tests for System 22 — Runtime Kernel.
"""

import asyncio
import pytest

from runtime.kernel.kernel import (
    ExecutionLifecycle,
    ExecutionRequest,
    KernelConfig,
    KernelState,
    LifecycleState,
    RuntimeKernel,
)
from runtime.kernel.policy import (
    PolicyAction,
    PolicyRule,
    ToolPolicy,
    ToolPolicyRegistry,
)
from runtime.kernel.quota import (
    QuotaRegistry,
    QuotaSpec,
    QuotaViolation,
)
from runtime.kernel.supervisor import (
    ProcessSupervisor,
    SupervisionStrategy,
    WatchdogConfig,
)
from runtime.kernel.telemetry import (
    ExecutionTelemetry,
    InMemoryTelemetrySink,
    TelemetryRecord,
)
from runtime.interfaces import Result


def _run(coro):
    loop = asyncio.new_event_loop()
    try:
        return loop.run_until_complete(coro)
    finally:
        loop.close()


# =============================================================================
# Lifecycle FSM Tests
# =============================================================================

class TestExecutionLifecycle:

    def test_valid_transition_pending_to_queued(self):
        lc = ExecutionLifecycle(execution_id="exec-1")
        result = lc.transition(LifecycleState.QUEUED)
        assert result.is_ok
        assert lc.state == LifecycleState.QUEUED

    def test_valid_full_path(self):
        lc = ExecutionLifecycle(execution_id="exec-2")
        for state in [LifecycleState.QUEUED, LifecycleState.RUNNING, LifecycleState.COMPLETED]:
            assert lc.transition(state).is_ok
        assert lc.is_terminal

    def test_invalid_transition_completed_to_running(self):
        lc = ExecutionLifecycle(execution_id="exec-3")
        lc.transition(LifecycleState.QUEUED)
        lc.transition(LifecycleState.RUNNING)
        lc.transition(LifecycleState.COMPLETED)
        result = lc.transition(LifecycleState.RUNNING)
        assert not result.is_ok
        assert isinstance(result.error, ValueError)

    def test_duration_ms_set_after_completion(self):
        lc = ExecutionLifecycle(execution_id="exec-4")
        lc.transition(LifecycleState.QUEUED)
        lc.transition(LifecycleState.RUNNING)
        lc.transition(LifecycleState.COMPLETED)
        assert lc.duration_ms is not None
        assert lc.duration_ms >= 0


# =============================================================================
# Policy Tests
# =============================================================================

class TestToolPolicy:

    def test_allow_rule_matches(self):
        policy = ToolPolicy(
            policy_id="test",
            description="test",
            default_action=PolicyAction.DENY,
            rules=[
                PolicyRule(
                    rule_id="allow-read",
                    description="allow reads",
                    priority=10,
                    action=PolicyAction.ALLOW,
                    tool_pattern=r"read_file",
                )
            ],
        )
        decision = policy.evaluate("read_file", "agent-1", 5)
        assert decision.is_allowed

    def test_deny_by_default(self):
        policy = ToolPolicy(
            policy_id="test",
            description="test",
            default_action=PolicyAction.DENY,
        )
        decision = policy.evaluate("rm_rf", "agent-1", 1)
        assert not decision.is_allowed

    def test_registry_default_policy_allows_reads(self):
        registry = ToolPolicyRegistry()
        decision = registry.evaluate("read_file", "agent-1", 5)
        assert decision.is_allowed

    def test_registry_deny_destructive(self):
        registry = ToolPolicyRegistry()
        decision = registry.evaluate("rm -rf /", "agent-1", 5)
        assert not decision.is_allowed


# =============================================================================
# Quota Tests
# =============================================================================

class TestQuota:

    def test_quota_allows_within_limit(self):
        async def _():
            registry = QuotaRegistry()
            await registry.acquire(system_id=5, agent_id="agent-1")
            await registry.release(system_id=5, agent_id="agent-1")
        _run(_())

    def test_quota_violation_on_concurrent_limit(self):
        async def _():
            registry = QuotaRegistry()
            spec = QuotaSpec(max_concurrent_executions=1)
            registry.configure_system(5, spec)
            await registry.acquire(system_id=5, agent_id="agent-1")
            with pytest.raises(QuotaViolation):
                await registry.acquire(system_id=5, agent_id="agent-2")
        _run(_())

    def test_release_restores_quota(self):
        async def _():
            registry = QuotaRegistry()
            spec = QuotaSpec(max_concurrent_executions=1)
            registry.configure_system(5, spec)
            await registry.acquire(system_id=5, agent_id="agent-1")
            await registry.release(system_id=5, agent_id="agent-1")
            await registry.acquire(system_id=5, agent_id="agent-1")
        _run(_())


# =============================================================================
# Telemetry Tests
# =============================================================================

class TestExecutionTelemetry:

    def test_records_emitted_to_sink(self):
        async def _():
            sink = InMemoryTelemetrySink()
            telemetry = ExecutionTelemetry()
            telemetry.add_sink(sink)
            record = TelemetryRecord(
                execution_id="exec-1",
                tool_name="read_file",
                agent_id="agent-1",
                system_id=5,
                success=True,
                duration_ms=42,
                queue_depth_at_start=0,
            )
            await telemetry.record(record)
            assert len(sink.get_all()) == 1
            assert sink.get_all()[0].duration_ms == 42
        _run(_())

    def test_metrics_computed(self):
        async def _():
            telemetry = ExecutionTelemetry()
            for i, ms in enumerate([10, 20, 30, 40, 50]):
                await telemetry.record(TelemetryRecord(
                    execution_id=f"exec-{i}",
                    tool_name="read_file",
                    agent_id="agent-1",
                    system_id=5,
                    success=True,
                    duration_ms=ms,
                    queue_depth_at_start=0,
                ))
            metrics = await telemetry.get_metrics()
            assert metrics.total_executions == 5
            assert metrics.avg_latency_ms == 30.0
        _run(_())


# =============================================================================
# Supervisor Tests
# =============================================================================

class TestProcessSupervisor:

    def test_register_and_heartbeat(self):
        async def _():
            sup = ProcessSupervisor(WatchdogConfig(stall_timeout_seconds=100))
            sup.register("exec-1", "agent-1")
            sup.heartbeat("exec-1")
            sup.unregister("exec-1")
        _run(_())

    def test_abort_callback_fires_on_stall(self):
        async def _():
            aborted = []
            config = WatchdogConfig(
                check_interval_seconds=0.05,
                stall_timeout_seconds=0.01,
                strategy=SupervisionStrategy.ABORT,
            )
            sup = ProcessSupervisor(config)
            sup.on_abort(lambda eid: aborted.append(eid))
            sup.register("exec-stall", "agent-1")
            await sup.start()
            await asyncio.sleep(0.2)
            await sup.stop()
            assert "exec-stall" in aborted
        _run(_())
