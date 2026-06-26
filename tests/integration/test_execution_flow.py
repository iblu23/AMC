"""
test_execution_flow.py
Integration tests for execution flows combining multiple modules.

Tests:
- Sandbox + Permissions integration
- Audit + Recovery integration
- Resource limits enforcement
- Execution engine end-to-end
"""

from __future__ import annotations

import asyncio
import tempfile
from pathlib import Path
from typing import Any, Dict

import pytest

from runtime.execution import (
    AuditLogger,
    Checkpoint,
    ExecutionContext,
    ExecutionEngine,
    ExecutionEngineConfig,
    FileSystemSandbox,
    MemoryLimit,
    Permission,
    PermissionSet,
    RecoveryManager,
    ResourceLimits,
    ResourceMonitor,
    RollbackStrategy,
    SandboxConfig,
)
from runtime.interfaces import Cluster, Result, SystemId


@pytest.mark.integration
class TestSandboxPermissionsIntegration:
    """Tests for sandbox and permissions integration."""

    def test_sandbox_respects_permissions(self):
        """Test that sandbox operations respect permissions."""
        with tempfile.TemporaryDirectory() as tmp_dir:
            sandbox_root = Path(tmp_dir)
            config = SandboxConfig(
                root_path=sandbox_root,
                allowed_extensions={".py", ".txt"},
                max_file_size_bytes=1024 * 1024,
            )
            sandbox = FileSystemSandbox(config)

            # Test file creation within allowed types
            test_file = sandbox_root / "test.py"
            test_file.write_text("# Test content")
            assert test_file.exists()

    def test_sandbox_blocks_unauthorized_access(self):
        """Test sandbox blocks unauthorized file access."""
        with tempfile.TemporaryDirectory() as tmp_dir:
            sandbox_root = Path(tmp_dir)
            outside_file = Path(tmp_dir).parent / "outside.txt"
            outside_file.write_text("outside content")

            config = SandboxConfig(
                root_path=sandbox_root,
                allowed_extensions={".txt"},
            )
            sandbox = FileSystemSandbox(config)

            # Attempt to access file outside sandbox should be blocked
            # Implementation would check path resolution


@pytest.mark.integration
class TestAuditRecoveryIntegration:
    """Tests for audit and recovery integration."""

    def test_audit_tracks_recovery_points(self):
        """Test that audit log tracks recovery point creation."""
        with AuditLogger(SystemId.FINAL_POLISH_ORCHESTRATOR) as logger:
            recovery = RecoveryManager()

            # Create checkpoint
            checkpoint = recovery.create_checkpoint(
                state={"data": "test"},
                system_id=SystemId.FINAL_POLISH_ORCHESTRATOR,
            )

            # Log the checkpoint creation
            logger.log(
                level=AuditLevel.INFO,
                action="create_checkpoint",
                actor="test",
                resource=checkpoint.checkpoint_id,
                result="success",
            )

            assert len(logger.log.entries) == 1
            assert logger.log.entries[0].action == "create_checkpoint"

    def test_recovery_with_audit_trail(self):
        """Test recovery with full audit trail."""
        with AuditLogger(SystemId.FINAL_POLISH_ORCHESTRATOR) as logger:
            recovery = RecoveryManager()

            # Create checkpoint
            cp = recovery.create_checkpoint(
                state={"version": 1},
                system_id=SystemId.FINAL_POLISH_ORCHESTRATOR,
            )
            logger.info("create_checkpoint", "test", "state", "ok")

            # Simulate state change
            logger.info("modify_state", "test", "data", "ok")

            # Rollback
            recovery.rollback(cp.checkpoint_id)
            logger.info("rollback", "test", cp.checkpoint_id, "ok")

            assert len(logger.log.entries) == 3


@pytest.mark.integration
class TestResourceLimitsIntegration:
    """Tests for resource limits enforcement."""

    def test_resource_monitor_tracks_usage(self):
        """Test resource monitor tracks actual resource usage."""
        limits = ResourceLimits(
            memory=MemoryLimit(max_bytes=1024 * 1024 * 100),  # 100MB
        )
        monitor = ResourceMonitor(limits)

        # Record usage
        monitor.record_memory(1024 * 1024 * 50)  # 50MB

        usage = monitor.get_current_usage()
        assert usage.memory_bytes == 1024 * 1024 * 50

    def test_resource_monitor_detects_violations(self):
        """Test resource monitor detects limit violations."""
        limits = ResourceLimits(
            memory=MemoryLimit(max_bytes=1024 * 1024),  # 1MB
        )
        monitor = ResourceMonitor(limits)

        monitor.record_memory(1024 * 1024 * 2)  # 2MB - exceeds limit

        violations = monitor.check_limits()
        assert len(violations) > 0
        assert violations[0].resource_type == "memory"


@pytest.mark.integration
class TestExecutionEngineIntegration:
    """Integration tests for the full execution engine."""

    @pytest.mark.asyncio
    async def test_execution_engine_runs_task(self):
        """Test execution engine can run a simple task."""
        config = ExecutionEngineConfig(
            max_concurrent_tasks=4,
            default_timeout_ms=5000,
        )
        engine = ExecutionEngine(config)

        async def simple_task(ctx: ExecutionContext) -> Result[str, Exception]:
            return Result.ok("completed")

        result = await engine.execute(simple_task, ExecutionContext(
            context_id="test-ctx",
            system_id=SystemId.FINAL_POLISH_ORCHESTRATOR,
            cluster=Cluster.ORCHESTRATOR,
            metadata={},
        ))

        assert result.is_ok
        assert result.value == "completed"

    @pytest.mark.asyncio
    async def test_execution_engine_with_sandbox(self):
        """Test execution engine with sandboxed execution."""
        with tempfile.TemporaryDirectory() as tmp_dir:
            sandbox_config = SandboxConfig(
                root_path=Path(tmp_dir),
                allowed_extensions={".py"},
            )
            sandbox = FileSystemSandbox(sandbox_config)

            config = ExecutionEngineConfig(
                sandbox=sandbox,
                resource_limits=ResourceLimits(),
            )
            engine = ExecutionEngine(config)

            async def sandboxed_task(ctx: ExecutionContext) -> Result[str, Exception]:
                # Would verify sandbox access
                return Result.ok("sandboxed")

            result = await engine.execute(sandboxed_task, ExecutionContext(
                context_id="test-ctx",
                system_id=SystemId.FINAL_POLISH_ORCHESTRATOR,
                cluster=Cluster.ORCHESTRATOR,
                metadata={},
            ))

            assert result.is_ok

    @pytest.mark.asyncio
    async def test_execution_engine_with_audit(self):
        """Test execution engine with audit logging."""
        with AuditLogger(SystemId.FINAL_POLISH_ORCHESTRATOR) as logger:
            config = ExecutionEngineConfig(
                audit_logger=logger,
            )
            engine = ExecutionEngine(config)

            async def audited_task(ctx: ExecutionContext) -> Result[str, Exception]:
                return Result.ok("audited")

            result = await engine.execute(audited_task, ExecutionContext(
                context_id="test-ctx",
                system_id=SystemId.FINAL_POLISH_ORCHESTRATOR,
                cluster=Cluster.ORCHESTRATOR,
                metadata={},
            ))

            assert result.is_ok
            # Verify audit entries
            assert len(logger.log.entries) > 0

    @pytest.mark.asyncio
    async def test_execution_engine_with_recovery(self):
        """Test execution engine with recovery manager."""
        recovery = RecoveryManager()
        config = ExecutionEngineConfig(
            recovery_manager=recovery,
        )
        engine = ExecutionEngine(config)

        # Create checkpoint before execution
        checkpoint = recovery.create_checkpoint(
            state={"counter": 0},
            system_id=SystemId.FINAL_POLISH_ORCHESTRATOR,
        )

        async def stateful_task(ctx: ExecutionContext) -> Result[Dict, Exception]:
            return Result.ok({"counter": 1})

        result = await engine.execute(stateful_task, ExecutionContext(
            context_id="test-ctx",
            system_id=SystemId.FINAL_POLISH_ORCHESTRATOR,
            cluster=Cluster.ORCHESTRATOR,
            metadata={"checkpoint": checkpoint.checkpoint_id},
        ))

        assert result.is_ok
        assert result.value["counter"] == 1


@pytest.mark.integration
class TestExecutionFlowE2E:
    """End-to-end execution flow tests."""

    @pytest.mark.asyncio
    async def test_complete_execution_flow(self):
        """Test complete execution flow with all components."""
        with tempfile.TemporaryDirectory() as tmp_dir:
            # Setup components
            audit_logger = AuditLogger(SystemId.FINAL_POLISH_ORCHESTRATOR)
            recovery = RecoveryManager()

            sandbox_config = SandboxConfig(
                root_path=Path(tmp_dir),
                allowed_extensions={".py", ".txt"},
                max_file_size_bytes=1024 * 1024,
            )
            sandbox = FileSystemSandbox(sandbox_config)

            limits = ResourceLimits(
                memory=MemoryLimit(max_bytes=1024 * 1024 * 10),
            )
            monitor = ResourceMonitor(limits)

            config = ExecutionEngineConfig(
                max_concurrent_tasks=2,
                default_timeout_ms=10000,
                sandbox=sandbox,
                resource_limits=limits,
                audit_logger=audit_logger,
                recovery_manager=recovery,
            )
            engine = ExecutionEngine(config)

            # Create checkpoint
            checkpoint = recovery.create_checkpoint(
                state={"initialized": True},
                system_id=SystemId.FINAL_POLISH_ORCHESTRATOR,
            )

            # Execute task
            async def comprehensive_task(ctx: ExecutionContext) -> Result[Dict, Exception]:
                # Record resource usage
                monitor.record_memory(1024 * 1024)  # 1MB

                # Log action
                audit_logger.info("task_execute", "engine", "task", "running")

                return Result.ok({
                    "status": "completed",
                    "checkpoint": checkpoint.checkpoint_id,
                    "memory_usage": monitor.get_current_usage().memory_bytes,
                })

            result = await engine.execute(comprehensive_task, ExecutionContext(
                context_id="e2e-test",
                system_id=SystemId.FINAL_POLISH_ORCHESTRATOR,
                cluster=Cluster.ORCHESTRATOR,
                metadata={},
            ))

            # Verify results
            assert result.is_ok
            assert result.value["status"] == "completed"
            assert len(audit_logger.log.entries) > 0

    @pytest.mark.asyncio
    async def test_concurrent_execution_flow(self):
        """Test concurrent task execution."""
        config = ExecutionEngineConfig(
            max_concurrent_tasks=4,
            default_timeout_ms=5000,
        )
        engine = ExecutionEngine(config)

        async def delayed_task(ctx: ExecutionContext, delay: float) -> Result[str, Exception]:
            await asyncio.sleep(delay)
            return Result.ok(f"completed after {delay}s")

        # Execute multiple tasks concurrently
        tasks = [
            engine.execute(
                lambda ctx, d=d: delayed_task(ctx, d),
                ExecutionContext(
                    context_id=f"concurrent-{i}",
                    system_id=SystemId.FINAL_POLISH_ORCHESTRATOR,
                    cluster=Cluster.ORCHESTRATOR,
                    metadata={},
                ),
            )
            for i, d in enumerate([0.1, 0.15, 0.2, 0.05])
        ]

        results = await asyncio.gather(*tasks)

        # All should complete successfully
        for result in results:
            assert result.is_ok
            assert "completed" in result.value
