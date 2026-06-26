"""
test_execution.py
Unit tests for execution modules:
- runtime.execution.audit
- runtime.execution.engine
- runtime.execution.permissions
- runtime.execution.recovery
- runtime.execution.resources
- runtime.execution.sandbox
- infrastructure.safe_tools
"""

from __future__ import annotations

import asyncio
import hashlib
import json
import tempfile
import time
from datetime import datetime
from pathlib import Path
from typing import Any, Dict, List
from unittest.mock import MagicMock, Mock, patch

import pytest

from core.utils import logger, set_correlation_id, stable_text_embedding
from infrastructure.safe_tools import (
    SafeToolError,
    is_allowed_file_type,
    looks_like_patch,
    resolve_sandbox_path,
    safe_apply_patch,
    safe_file_edit,
    safe_write_text,
)
from runtime.execution import (
    AuditEntry,
    AuditLevel,
    AuditLog,
    AuditLogger,
    AuditTrail,
    CANONICAL_ROLES,
    Checkpoint,
    CpuLimit,
    DiskLimit,
    ExecutionContext,
    ExecutionEngine,
    ExecutionEngineConfig,
    FileSystemSandbox,
    MemoryLimit,
    NetworkLimit,
    Permission,
    PermissionDeniedError,
    PermissionSet,
    RecoveryManager,
    ResourceLimits,
    ResourceMonitor,
    ResourceUsage,
    RollbackError,
    RollbackStrategy,
    Role,
    Sandbox,
    SandboxConfig,
    SandboxError,
    TamperEvidentLog,
    ToolExecutionResult,
)
from runtime.interfaces import Cluster, Result, SystemId


@pytest.mark.unit
class TestAuditModule:
    """Tests for runtime.execution.audit module."""

    def test_audit_entry_creation(self):
        """Test creating audit entries."""
        entry = AuditEntry(
            timestamp=datetime.utcnow(),
            level=AuditLevel.INFO,
            system_id=SystemId.FINAL_POLISH_ORCHESTRATOR,
            action="test_action",
            actor="test_actor",
            resource="test_resource",
            result="success",
        )
        assert entry.level == AuditLevel.INFO
        assert entry.action == "test_action"
        assert entry.actor == "test_actor"

    def test_audit_entry_to_dict(self):
        """Test converting audit entry to dictionary."""
        entry = AuditEntry(
            timestamp=datetime.utcnow(),
            level=AuditLevel.WARNING,
            system_id=SystemId.VALIDATION_PIPELINE,
            action="validate",
            actor="validator",
            resource="test.py",
            result="warning",
            details={"line": 42},
        )
        data = entry.to_dict()
        assert data["action"] == "validate"
        assert data["level"] == "WARNING"
        assert data["details"]["line"] == 42

    def test_audit_log_append(self):
        """Test appending to audit log."""
        log = AuditLog(max_entries=10)
        entry = AuditEntry(
            timestamp=datetime.utcnow(),
            level=AuditLevel.INFO,
            system_id=SystemId.FINAL_POLISH_ORCHESTRATOR,
            action="test",
            actor="test",
            resource="test",
            result="success",
        )
        log.append(entry)
        assert len(log.entries) == 1

    def test_audit_log_max_entries(self):
        """Test audit log size limit."""
        log = AuditLog(max_entries=3)
        for i in range(5):
            entry = AuditEntry(
                timestamp=datetime.utcnow(),
                level=AuditLevel.INFO,
                system_id=SystemId.FINAL_POLISH_ORCHESTRATOR,
                action=f"test_{i}",
                actor="test",
                resource="test",
                result="success",
            )
            log.append(entry)
        assert len(log.entries) == 3
        assert log.entries[0].action == "test_2"  # Oldest kept

    def test_audit_logger_logging(self):
        """Test audit logger functionality."""
        logger = AuditLogger(SystemId.FINAL_POLISH_ORCHESTRATOR)
        logger.log(
            level=AuditLevel.INFO,
            action="test_action",
            actor="test_actor",
            resource="test_resource",
            result="success",
        )
        assert len(logger.log.entries) == 1
        assert logger.log.entries[0].action == "test_action"

    def test_audit_logger_context_manager(self):
        """Test audit logger as context manager."""
        with AuditLogger(SystemId.FINAL_POLISH_ORCHESTRATOR) as logger:
            logger.info("action1", "actor1", "res1", "ok")
            logger.warning("action2", "actor2", "res2", "warn")
        assert len(logger.log.entries) == 2

    def test_tamper_evident_log(self):
        """Test tamper-evident logging."""
        log = TamperEvidentLog()
        entry = AuditEntry(
            timestamp=datetime.utcnow(),
            level=AuditLevel.INFO,
            system_id=SystemId.FINAL_POLISH_ORCHESTRATOR,
            action="test",
            actor="test",
            resource="test",
            result="success",
        )
        log.append(entry)
        # Verify hash chain
        assert len(log.entries) == 1
        assert hasattr(log.entries[0], "entry_hash")


@pytest.mark.unit
class TestPermissionsModule:
    """Tests for runtime.execution.permissions module."""

    def test_permission_creation(self):
        """Test creating permissions."""
        perm = Permission("read", "file", "*.py")
        assert perm.action == "read"
        assert perm.resource_type == "file"
        assert perm.resource_pattern == "*.py"

    def test_permission_matches(self):
        """Test permission matching."""
        perm = Permission("read", "file", "*.py")
        assert perm.matches("read", "file", "test.py")
        assert not perm.matches("write", "file", "test.py")
        assert not perm.matches("read", "file", "test.txt")

    def test_permission_set_creation(self):
        """Test creating permission sets."""
        perms = PermissionSet([
            Permission("read", "file", "*.py"),
            Permission("write", "file", "*.py"),
        ])
        assert len(perms.permissions) == 2

    def test_permission_set_allows(self):
        """Test permission set allows checking."""
        perms = PermissionSet([
            Permission("read", "file", "*.py"),
            Permission("write", "file", "test.py"),
        ])
        assert perms.allows("read", "file", "any.py")
        assert perms.allows("write", "file", "test.py")
        assert not perms.allows("write", "file", "other.py")

    def test_role_creation(self):
        """Test creating roles."""
        role = Role(
            name="test_role",
            permissions=PermissionSet([Permission("read", "file", "*")]),
        )
        assert role.name == "test_role"
        assert role.permissions.allows("read", "file", "anything.txt")

    def test_canonical_roles_exist(self):
        """Test that canonical roles are defined."""
        assert "admin" in CANONICAL_ROLES
        assert "developer" in CANONICAL_ROLES
        assert "readonly" in CANONICAL_ROLES

    def test_permission_denied_error(self):
        """Test permission denied error."""
        error = PermissionDeniedError("read", "file", "secret.txt")
        assert "read" in str(error)
        assert "secret.txt" in str(error)


@pytest.mark.unit
class TestRecoveryModule:
    """Tests for runtime.execution.recovery module."""

    def test_checkpoint_creation(self):
        """Test creating checkpoints."""
        checkpoint = Checkpoint(
            checkpoint_id="cp-123",
            timestamp=datetime.utcnow(),
            state={"key": "value"},
            system_id=SystemId.FINAL_POLISH_ORCHESTRATOR,
        )
        assert checkpoint.checkpoint_id == "cp-123"
        assert checkpoint.state["key"] == "value"

    def test_recovery_point_creation(self):
        """Test creating recovery points."""
        rp = RecoveryPoint(
            recovery_id="rp-123",
            checkpoint_id="cp-123",
            created_at=datetime.utcnow(),
            metadata={"reason": "test"},
        )
        assert rp.recovery_id == "rp-123"
        assert rp.checkpoint_id == "cp-123"

    def test_recovery_manager_create_checkpoint(self):
        """Test recovery manager checkpoint creation."""
        manager = RecoveryManager()
        checkpoint = manager.create_checkpoint(
            state={"test": "data"},
            system_id=SystemId.FINAL_POLISH_ORCHESTRATOR,
        )
        assert checkpoint.checkpoint_id is not None
        assert checkpoint.state["test"] == "data"

    def test_recovery_manager_list_checkpoints(self):
        """Test listing checkpoints."""
        manager = RecoveryManager()
        cp1 = manager.create_checkpoint({"a": 1}, SystemId.FINAL_POLISH_ORCHESTRATOR)
        cp2 = manager.create_checkpoint({"b": 2}, SystemId.VALIDATION_PIPELINE)
        checkpoints = manager.list_checkpoints()
        assert len(checkpoints) == 2

    def test_rollback_error(self):
        """Test rollback error creation."""
        error = RollbackError("Checkpoint not found: cp-123")
        assert "cp-123" in str(error)


@pytest.mark.unit
class TestResourcesModule:
    """Tests for runtime.execution.resources module."""

    def test_cpu_limit_creation(self):
        """Test CPU limit creation."""
        limit = CpuLimit(max_percent=50.0, cores=[0, 1])
        assert limit.max_percent == 50.0
        assert limit.cores == [0, 1]

    def test_memory_limit_creation(self):
        """Test memory limit creation."""
        limit = MemoryLimit(max_bytes=1024 * 1024 * 100)  # 100MB
        assert limit.max_bytes == 104857600

    def test_disk_limit_creation(self):
        """Test disk limit creation."""
        limit = DiskLimit(max_bytes=1024 * 1024 * 1024)  # 1GB
        assert limit.max_bytes == 1073741824

    def test_network_limit_creation(self):
        """Test network limit creation."""
        limit = NetworkLimit(
            max_bytes_per_second=1024 * 1024,
            allowed_hosts=["api.example.com"],
        )
        assert limit.max_bytes_per_second == 1048576
        assert "api.example.com" in limit.allowed_hosts

    def test_resource_limits_creation(self):
        """Test combined resource limits."""
        limits = ResourceLimits(
            cpu=CpuLimit(max_percent=75.0),
            memory=MemoryLimit(max_bytes=1024 * 1024 * 512),
            disk=DiskLimit(max_bytes=1024 * 1024 * 1024),
            network=NetworkLimit(max_bytes_per_second=1024 * 1024),
        )
        assert limits.cpu.max_percent == 75.0
        assert limits.memory.max_bytes == 536870912

    def test_resource_usage_creation(self):
        """Test resource usage tracking."""
        usage = ResourceUsage(
            cpu_percent=25.0,
            memory_bytes=1024 * 1024 * 50,
            disk_bytes=1024 * 1024 * 100,
            network_bytes=1024 * 1024,
        )
        assert usage.cpu_percent == 25.0
        assert usage.memory_bytes == 52428800

    def test_resource_monitor_creation(self):
        """Test resource monitor creation."""
        limits = ResourceLimits(
            cpu=CpuLimit(max_percent=50.0),
            memory=MemoryLimit(max_bytes=1024 * 1024 * 100),
        )
        monitor = ResourceMonitor(limits)
        assert monitor.limits.cpu.max_percent == 50.0


@pytest.mark.unit
class TestSandboxModule:
    """Tests for runtime.execution.sandbox module."""

    def test_sandbox_config_creation(self):
        """Test sandbox config creation."""
        config = SandboxConfig(
            root_path=Path("/tmp/sandbox"),
            allowed_extensions={".py", ".txt"},
            max_file_size_bytes=1024 * 1024,
        )
        assert config.root_path == Path("/tmp/sandbox")
        assert ".py" in config.allowed_extensions

    def test_sandbox_error_creation(self):
        """Test sandbox error creation."""
        error = SandboxError("Access denied")
        assert "Access denied" in str(error)

    def test_file_system_sandbox_creation(self):
        """Test file system sandbox creation."""
        config = SandboxConfig(
            root_path=Path("/tmp/sandbox"),
            allowed_extensions={".py"},
            max_file_size_bytes=1024 * 1024,
        )
        sandbox = FileSystemSandbox(config)
        assert sandbox.config == config

    def test_network_sandbox_creation(self):
        """Test network sandbox creation."""
        config = SandboxConfig(
            root_path=Path("/tmp/sandbox"),
            allowed_hosts=["api.example.com"],
        )
        sandbox = NetworkSandbox(config)
        assert sandbox.config.allowed_hosts == ["api.example.com"]

    def test_process_sandbox_creation(self):
        """Test process sandbox creation."""
        config = SandboxConfig(
            root_path=Path("/tmp/sandbox"),
            max_processes=4,
        )
        sandbox = ProcessSandbox(config)
        assert sandbox.config.max_processes == 4


@pytest.mark.unit
class TestSafeToolsModule:
    """Tests for infrastructure.safe_tools module."""

    def test_resolve_sandbox_path_valid(self, temp_directory: Path):
        """Test resolving valid sandbox paths."""
        resolved = resolve_sandbox_path("test.py", temp_directory)
        assert resolved == temp_directory / "test.py"

    def test_resolve_sandbox_path_traversal_blocked(self, temp_directory: Path):
        """Test path traversal is blocked."""
        with pytest.raises(SafeToolError, match="traversal blocked"):
            resolve_sandbox_path("../outside.py", temp_directory)

    def test_is_allowed_file_type(self):
        """Test file type checking."""
        assert is_allowed_file_type(Path("test.py"), {".py", ".txt"})
        assert is_allowed_file_type(Path("test.txt"), {".py", ".txt"})
        assert not is_allowed_file_type(Path("test.exe"), {".py", ".txt"})

    def test_is_allowed_file_type_multiple_suffixes(self):
        """Test file type checking with multiple suffixes."""
        assert is_allowed_file_type(Path("test.d.ts"), {".d.ts"})
        assert is_allowed_file_type(Path("test.spec.ts"), {".spec.ts"})

    def test_looks_like_patch_git_diff(self):
        """Test detecting git diff patches."""
        content = "diff --git a/file.py b/file.py\n--- a/file.py\n+++ b/file.py"
        assert looks_like_patch(content)

    def test_looks_like_patch_unified_diff(self):
        """Test detecting unified diff patches."""
        content = "--- file.py\n+++ file.py\n@@ -1,5 +1,5 @@"
        assert looks_like_patch(content)

    def test_looks_like_patch_not_a_patch(self):
        """Test that plain text is not detected as patch."""
        content = "This is just some plain text content\nNothing to patch here"
        assert not looks_like_patch(content)

    def test_safe_write_text_success(self, temp_directory: Path):
        """Test successful file write."""
        result = safe_write_text(
            "test.txt",
            "Hello, World!",
            sandbox=temp_directory,
            allowed_extensions={".txt"},
            max_file_size_bytes=1024 * 1024,
            backup_dir_name=".backups",
        )
        assert "OK" in result
        assert (temp_directory / "test.txt").exists()
        assert (temp_directory / "test.txt").read_text() == "Hello, World!"

    def test_safe_write_text_empty_content(self, temp_directory: Path):
        """Test that empty content is rejected."""
        with pytest.raises(SafeToolError, match="empty"):
            safe_write_text(
                "test.txt",
                "",
                sandbox=temp_directory,
                allowed_extensions={".txt"},
                max_file_size_bytes=1024 * 1024,
                backup_dir_name=".backups",
            )

    def test_safe_write_text_disallowed_extension(self, temp_directory: Path):
        """Test that disallowed extensions are rejected."""
        with pytest.raises(SafeToolError, match="not allowed"):
            safe_write_text(
                "test.exe",
                "malicious content",
                sandbox=temp_directory,
                allowed_extensions={".txt", ".py"},
                max_file_size_bytes=1024 * 1024,
                backup_dir_name=".backups",
            )

    def test_safe_apply_patch_success(self, temp_directory: Path):
        """Test successful patch application."""
        # Create original file
        original = temp_directory / "test.txt"
        original.write_text("Hello, World!\n")

        # Apply patch
        patch = """--- test.txt
+++ test.txt
@@ -1 +1 @@
-Hello, World!
+Hello, Universe!
"""
        result = safe_apply_patch(
            "test.txt",
            patch,
            sandbox=temp_directory,
            allowed_extensions={".txt"},
            max_file_size_bytes=1024 * 1024,
            backup_dir_name=".backups",
        )
        assert "OK" in result
        assert "Hello, Universe!" in original.read_text()

    def test_safe_file_edit_write_mode(self, temp_directory: Path):
        """Test file edit in write mode."""
        result = safe_file_edit(
            "new.txt",
            "New content",
            sandbox=temp_directory,
            allowed_extensions={".txt"},
            max_file_size_bytes=1024 * 1024,
            backup_dir_name=".backups",
        )
        assert result["mode"] == "write"
        assert "OK" in result["message"]

    def test_safe_file_edit_patch_mode(self, temp_directory: Path):
        """Test file edit in patch mode."""
        # Create original file
        original = temp_directory / "test.txt"
        original.write_text("Hello, World!\n")

        patch = """--- test.txt
+++ test.txt
@@ -1 +1 @@
-Hello, World!
+Hello, Patch!
"""
        result = safe_file_edit(
            "test.txt",
            patch,
            sandbox=temp_directory,
            allowed_extensions={".txt"},
            max_file_size_bytes=1024 * 1024,
            backup_dir_name=".backups",
        )
        assert result["mode"] == "patch"


@pytest.mark.unit
class TestCoreUtils:
    """Tests for core.utils module."""

    def test_iso_now(self):
        """Test ISO timestamp generation."""
        from core.utils import _iso_now
        timestamp = _iso_now()
        assert timestamp.endswith("Z")
        assert len(timestamp) == 20

    def test_truncate(self):
        """Test string truncation."""
        from core.utils import _truncate
        short = "short"
        assert _truncate(short, 100) == "short"

        long = "a" * 200
        truncated = _truncate(long, 100)
        assert len(truncated) <= 115  # 100 + "...[truncated]"
        assert truncated.endswith("...[truncated]")

    def test_sanitize_params(self):
        """Test parameter sanitization."""
        from core.utils import _sanitize_params
        params = {
            "normal": "value",
            "api_key": "secret123",
            "password": "secret456",
            "token": "secret789",
        }
        sanitized = _sanitize_params(params)
        assert sanitized["normal"] == "value"
        assert sanitized["api_key"] == "[REDACTED]"
        assert sanitized["password"] == "[REDACTED]"
        assert sanitized["token"] == "[REDACTED]"

    def test_stable_text_embedding_deterministic(self):
        """Test that embeddings are deterministic."""
        text = "test embedding text"
        emb1 = stable_text_embedding(text, dimensions=32)
        emb2 = stable_text_embedding(text, dimensions=32)
        assert emb1 == emb2

    def test_stable_text_embedding_different_inputs(self):
        """Test that different inputs produce different embeddings."""
        emb1 = stable_text_embedding("hello world", dimensions=32)
        emb2 = stable_text_embedding("goodbye world", dimensions=32)
        assert emb1 != emb2

    def test_stable_text_embedding_dimensions(self):
        """Test that embedding has correct dimensions."""
        emb = stable_text_embedding("test", dimensions=64)
        assert len(emb) == 64

    def test_stable_text_embedding_normalized(self):
        """Test that embedding is normalized."""
        import math
        emb = stable_text_embedding("test normalization check", dimensions=32)
        magnitude = math.sqrt(sum(x * x for x in emb))
        assert abs(magnitude - 1.0) < 0.01

    def test_correlation_id(self):
        """Test correlation ID generation."""
        from core.utils import _get_correlation_id, set_correlation_id

        # Set a specific correlation ID
        set_correlation_id("test-correlation-123")
        cid = _get_correlation_id()
        assert cid == "test-correlation-123"


@pytest.mark.unit
class TestResultType:
    """Tests for Result type."""

    def test_result_ok(self):
        """Test creating OK result."""
        result = Result.ok("success")
        assert result.is_ok
        assert result.value == "success"
        assert result.error is None

    def test_result_err(self):
        """Test creating error result."""
        error = ValueError("test error")
        result = Result.err(error)
        assert not result.is_ok
        assert result.value is None
        assert result.error == error

    def test_result_unwrap_ok(self):
        """Test unwrapping OK result."""
        result = Result.ok("value")
        assert result.unwrap() == "value"

    def test_result_unwrap_err(self):
        """Test unwrapping error result raises."""
        error = ValueError("test error")
        result = Result.err(error)
        with pytest.raises(ValueError, match="test error"):
            result.unwrap()

    def test_result_unwrap_or(self):
        """Test unwrap_or with default."""
        ok_result = Result.ok("value")
        err_result = Result.err(ValueError("error"))
        assert ok_result.unwrap_or("default") == "value"
        assert err_result.unwrap_or("default") == "default"

    def test_result_map(self):
        """Test mapping over result."""
        result = Result.ok(5)
        mapped = result.map(lambda x: x * 2)
        assert mapped.is_ok
        assert mapped.value == 10

    def test_result_map_error(self):
        """Test mapping over error result."""
        error = ValueError("test")
        result = Result.err(error)
        mapped = result.map(lambda x: x * 2)
        assert not mapped.is_ok
        assert mapped.error == error
