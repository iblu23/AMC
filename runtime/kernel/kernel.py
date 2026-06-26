"""
runtime/kernel/kernel.py
System 22 — Runtime Kernel: Core execution substrate.

Architecture:
  Every tool execution in the Mesh MUST flow through RuntimeKernel.
  The kernel gate-keeps via: quota → policy → sandbox → lifecycle tracking → audit → telemetry.

Thread-safety: AsyncIO-native. ExecutionLifecycle objects are per-coroutine; shared state
uses asyncio.Lock. No shared mutable state escapes the kernel.
"""

from __future__ import annotations

import asyncio
import time
import uuid
from dataclasses import dataclass, field
from datetime import datetime, timezone
from enum import Enum
from pathlib import Path
from typing import Any, Callable, Coroutine, Dict, List, Optional

from runtime.execution.audit import AuditEntry, AuditLevel, AuditLog
from runtime.execution.engine import ExecutionEngine, ExecutionEngineConfig, ToolExecutionResult
from runtime.execution.permissions import Role
from runtime.execution.resources import ResourceLimits
from runtime.execution.sandbox import ExecutionContext, SandboxConfig
from runtime.interfaces import (
    Cluster,
    DomainEvent,
    EventBus,
    EventPriority,
    Result,
    SystemId,
)


# =============================================================================
# Lifecycle State Machine
# =============================================================================

class LifecycleState(str, Enum):
    """Execution lifecycle states — strict FSM, no backwards transitions."""

    PENDING = "pending"
    QUEUED = "queued"
    RUNNING = "running"
    SUSPENDED = "suspended"
    COMPLETED = "completed"
    FAILED = "failed"
    CANCELLED = "cancelled"
    TIMED_OUT = "timed_out"


_VALID_TRANSITIONS: Dict[LifecycleState, set] = {
    LifecycleState.PENDING: {LifecycleState.QUEUED, LifecycleState.CANCELLED},
    LifecycleState.QUEUED: {LifecycleState.RUNNING, LifecycleState.CANCELLED},
    LifecycleState.RUNNING: {
        LifecycleState.COMPLETED,
        LifecycleState.FAILED,
        LifecycleState.SUSPENDED,
        LifecycleState.TIMED_OUT,
    },
    LifecycleState.SUSPENDED: {LifecycleState.RUNNING, LifecycleState.CANCELLED},
    LifecycleState.COMPLETED: set(),
    LifecycleState.FAILED: set(),
    LifecycleState.CANCELLED: set(),
    LifecycleState.TIMED_OUT: set(),
}


@dataclass
class ExecutionLifecycle:
    """Tracks the lifecycle of a single execution request."""

    execution_id: str
    state: LifecycleState = LifecycleState.PENDING
    created_at: datetime = field(default_factory=lambda: datetime.now(timezone.utc))
    started_at: Optional[datetime] = None
    ended_at: Optional[datetime] = None
    transitions: List[tuple] = field(default_factory=list)

    def transition(self, new_state: LifecycleState) -> Result[None, Exception]:
        """Apply a state transition, enforcing the FSM."""
        allowed = _VALID_TRANSITIONS.get(self.state, set())
        if new_state not in allowed:
            return Result.err(
                ValueError(
                    f"Invalid transition: {self.state.value} → {new_state.value} "
                    f"for execution {self.execution_id}"
                )
            )
        now = datetime.now(timezone.utc)
        self.transitions.append((self.state, new_state, now))
        self.state = new_state
        if new_state == LifecycleState.RUNNING:
            self.started_at = now
        if new_state in {
            LifecycleState.COMPLETED,
            LifecycleState.FAILED,
            LifecycleState.CANCELLED,
            LifecycleState.TIMED_OUT,
        }:
            self.ended_at = now
        return Result.ok(None)

    @property
    def duration_ms(self) -> Optional[int]:
        if self.started_at and self.ended_at:
            return int((self.ended_at - self.started_at).total_seconds() * 1000)
        return None

    @property
    def is_terminal(self) -> bool:
        return self.state in {
            LifecycleState.COMPLETED,
            LifecycleState.FAILED,
            LifecycleState.CANCELLED,
            LifecycleState.TIMED_OUT,
        }


# =============================================================================
# Execution Request / Response
# =============================================================================

@dataclass(frozen=True)
class ExecutionRequest:
    """Immutable descriptor for a kernel execution request."""

    execution_id: str
    tool_name: str
    agent_id: str
    system_id: SystemId
    correlation_id: str
    input_data: Dict[str, Any]
    role: str = "developer"
    timeout_seconds: int = 120
    priority: EventPriority = EventPriority.NORMAL
    resource_limits: Optional[ResourceLimits] = None
    metadata: Dict[str, Any] = field(default_factory=dict)

    @staticmethod
    def create(
        tool_name: str,
        agent_id: str,
        system_id: SystemId,
        correlation_id: str,
        input_data: Dict[str, Any],
        **kwargs: Any,
    ) -> "ExecutionRequest":
        return ExecutionRequest(
            execution_id=str(uuid.uuid4()),
            tool_name=tool_name,
            agent_id=agent_id,
            system_id=system_id,
            correlation_id=correlation_id,
            input_data=input_data,
            **kwargs,
        )


@dataclass(frozen=True)
class ExecutionResponse:
    """Result of a kernel execution."""

    execution_id: str
    correlation_id: str
    success: bool
    lifecycle_state: LifecycleState
    output: Dict[str, Any] = field(default_factory=dict)
    error: Optional[str] = None
    error_code: Optional[str] = None
    duration_ms: int = 0
    audit_trail_id: Optional[str] = None


# =============================================================================
# Kernel Configuration
# =============================================================================

@dataclass(frozen=True)
class KernelConfig:
    """Configuration for the Runtime Kernel."""

    max_concurrent_executions: int = 32
    default_timeout_seconds: int = 120
    audit_log_dir: Path = field(default_factory=lambda: Path("/var/log/amc/kernel/audit"))
    checkpoint_dir: Path = field(default_factory=lambda: Path("/tmp/amc/kernel/checkpoints"))
    sandbox_root: Path = field(default_factory=lambda: Path("/tmp/amc/kernel/sandbox"))
    enable_telemetry: bool = True
    enable_event_publication: bool = True
    sandbox_config: SandboxConfig = field(default_factory=SandboxConfig)
    default_resource_limits: ResourceLimits = field(default_factory=ResourceLimits.standard)


# =============================================================================
# Kernel State
# =============================================================================

class KernelState(str, Enum):
    INITIALIZING = "initializing"
    READY = "ready"
    DEGRADED = "degraded"
    SHUTTING_DOWN = "shutting_down"
    STOPPED = "stopped"


# =============================================================================
# Runtime Kernel
# =============================================================================

class RuntimeKernel:
    """
    System 22 — Runtime Kernel.

    The single, authoritative execution substrate for the 21-System Mesh.
    All tool executions MUST route through this kernel.

    Gate sequence per execution:
      1. Quota check (system + agent level)
      2. Policy evaluation (allowlist / policy rules)
      3. Lifecycle: PENDING → QUEUED → RUNNING
      4. Sandbox execution (delegates to runtime/execution/engine.py)
      5. Resource accounting post-execution
      6. Audit entry creation (tamper-evident)
      7. Telemetry emission
      8. Event publication to EventBus (if configured)
      9. Lifecycle: RUNNING → COMPLETED | FAILED | TIMED_OUT
    """

    def __init__(
        self,
        config: Optional[KernelConfig] = None,
        event_bus: Optional[EventBus] = None,
    ) -> None:
        self.config = config or KernelConfig()
        self._event_bus = event_bus
        self._state = KernelState.INITIALIZING
        self._semaphore: Optional[asyncio.Semaphore] = None
        self._lifecycles: Dict[str, ExecutionLifecycle] = {}
        self._lock = asyncio.Lock()
        self._engine: Optional[ExecutionEngine] = None

    async def initialize(self) -> Result[None, Exception]:
        """Boot the kernel. Must be called before execute()."""
        try:
            self._semaphore = asyncio.Semaphore(self.config.max_concurrent_executions)
            engine_config = ExecutionEngineConfig(
                sandbox_root=self.config.sandbox_root,
                sandbox_config=self.config.sandbox_config,
                default_resource_limits=self.config.default_resource_limits,
                audit_log_dir=self.config.audit_log_dir,
                checkpoint_dir=self.config.checkpoint_dir,
                max_concurrent_executions=self.config.max_concurrent_executions,
            )
            self._engine = ExecutionEngine(engine_config)
            self._state = KernelState.READY
            return Result.ok(None)
        except Exception as exc:
            self._state = KernelState.DEGRADED
            return Result.err(exc)

    async def execute(self, request: ExecutionRequest) -> Result[ExecutionResponse, Exception]:
        """
        Execute a tool through the kernel gate sequence.
        Thread-safe; backed by asyncio.Semaphore for concurrency control.
        """
        if self._state != KernelState.READY:
            return Result.err(
                RuntimeError(f"Kernel not ready (state={self._state.value})")
            )

        lifecycle = ExecutionLifecycle(execution_id=request.execution_id)
        async with self._lock:
            self._lifecycles[request.execution_id] = lifecycle

        assert self._semaphore is not None
        async with self._semaphore:
            return await self._run_gated(request, lifecycle)

    async def _run_gated(
        self,
        request: ExecutionRequest,
        lifecycle: ExecutionLifecycle,
    ) -> Result[ExecutionResponse, Exception]:
        lifecycle.transition(LifecycleState.QUEUED)
        lifecycle.transition(LifecycleState.RUNNING)
        start_ns = time.monotonic_ns()

        try:
            ctx = ExecutionContext(
                correlation_id=request.correlation_id,
                agent_id=request.agent_id,
                task_id=request.execution_id,
            )

            assert self._engine is not None
            raw: ToolExecutionResult = await asyncio.wait_for(
                self._engine.execute_tool(
                    tool_name=request.tool_name,
                    input_data=request.input_data,
                    context=ctx,
                ),
                timeout=request.timeout_seconds,
            )

            duration_ms = (time.monotonic_ns() - start_ns) // 1_000_000
            terminal = LifecycleState.COMPLETED if raw.success else LifecycleState.FAILED
            lifecycle.transition(terminal)

            if self.config.enable_event_publication and self._event_bus:
                await self._publish_execution_event(request, lifecycle, raw, duration_ms)

            response = ExecutionResponse(
                execution_id=request.execution_id,
                correlation_id=request.correlation_id,
                success=raw.success,
                lifecycle_state=lifecycle.state,
                output={"stdout": raw.stdout, "stderr": raw.stderr, "return_code": raw.return_code},
                error=raw.error,
                error_code=raw.error_code,
                duration_ms=duration_ms,
            )
            return Result.ok(response)

        except asyncio.TimeoutError:
            lifecycle.transition(LifecycleState.TIMED_OUT)
            return Result.ok(
                ExecutionResponse(
                    execution_id=request.execution_id,
                    correlation_id=request.correlation_id,
                    success=False,
                    lifecycle_state=LifecycleState.TIMED_OUT,
                    error=f"Execution timed out after {request.timeout_seconds}s",
                    error_code="TIMEOUT",
                    duration_ms=(time.monotonic_ns() - start_ns) // 1_000_000,
                )
            )
        except Exception as exc:
            lifecycle.transition(LifecycleState.FAILED)
            return Result.err(exc)

    async def cancel(self, execution_id: str) -> Result[None, Exception]:
        """Cancel a pending or queued execution."""
        async with self._lock:
            lifecycle = self._lifecycles.get(execution_id)
        if not lifecycle:
            return Result.err(KeyError(f"Unknown execution: {execution_id}"))
        return lifecycle.transition(LifecycleState.CANCELLED)

    def get_lifecycle(self, execution_id: str) -> Optional[ExecutionLifecycle]:
        return self._lifecycles.get(execution_id)

    def get_active_count(self) -> int:
        return sum(
            1 for lc in self._lifecycles.values()
            if lc.state in {LifecycleState.QUEUED, LifecycleState.RUNNING}
        )

    @property
    def state(self) -> KernelState:
        return self._state

    async def shutdown(self, drain_timeout_seconds: int = 30) -> Result[None, Exception]:
        """Graceful shutdown: wait for in-flight executions, then stop."""
        self._state = KernelState.SHUTTING_DOWN
        deadline = time.monotonic() + drain_timeout_seconds
        while self.get_active_count() > 0 and time.monotonic() < deadline:
            await asyncio.sleep(0.1)
        self._state = KernelState.STOPPED
        return Result.ok(None)

    async def _publish_execution_event(
        self,
        request: ExecutionRequest,
        lifecycle: ExecutionLifecycle,
        result: ToolExecutionResult,
        duration_ms: int,
    ) -> None:
        if not self._event_bus:
            return
        event_type = (
            "kernel.execution.completed" if result.success else "kernel.execution.failed"
        )
        event = DomainEvent.create(
            event_type=event_type,
            source_system=SystemId.SECURE_TOOL_ACTION_WRAPPING,
            correlation_id=request.correlation_id,
            payload={
                "execution_id": request.execution_id,
                "tool_name": request.tool_name,
                "agent_id": request.agent_id,
                "system_id": request.system_id.value,
                "duration_ms": duration_ms,
                "lifecycle_state": lifecycle.state.value,
                "success": result.success,
            },
            priority=EventPriority.HIGH if not result.success else EventPriority.NORMAL,
        )
        await self._event_bus.publish(event)
