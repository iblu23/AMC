"""
runtime/bootstrap.py
21-System Mesh — Platform Bootstrap

Single entry point that wires every runtime module into a coherent, running system:

  1. AsyncEventBus  (Sys 04 — Structured Operation Logging)    shared event backbone
  2. RuntimeKernel  (Sys 03 — Sub-Agent Orchestration Engine)  execution substrate
  3. SkillRegistry  (Sys 02 — Dynamic Skill Registry)           pre-populated with 16 canonical skills
  4. AgentRegistry  (runtime/agents/registry.py)               all 16 agents registered
  5. TaskExecutor   (Sys 03 — Sub-Agent Orchestration Engine)  kernel + agent registry + security gate
  6. ParallelScheduler (Sys 03)                                wraps TaskExecutor

Usage:
    from runtime.bootstrap import bootstrap_mesh, MeshContext

    async def main():
        ctx = await bootstrap_mesh()
        # ctx.scheduler, ctx.kernel, ctx.event_bus, etc. are all live
        ...
        await ctx.shutdown()
"""

from __future__ import annotations

import asyncio
import tempfile
from dataclasses import dataclass, field
from pathlib import Path
from typing import Optional

from runtime.configuration import ConfigurationValidator, HierarchicalConfigProvider
from runtime.events import AsyncEventBus, ClusterIsolatedEventBus, SystemEventTypes
from runtime.interfaces import DomainEvent, EventPriority, Result, SystemId
from runtime.tool_events import deregister_event_bus, register_event_bus
from runtime.kernel.kernel import KernelConfig, RuntimeKernel
from runtime.orchestration.router import AgentRegistry as RoutingAgentRegistry, RoutingEngine, SkillMatcher
from runtime.orchestration.scheduler import ParallelScheduler, SchedulerConfig, TaskExecutor
from runtime.orchestration.skills import SkillRegistry

from runtime.agents import (
    AgentRegistry as MeshAgentRegistry,
    EngineeringAgent,
    PerformanceAgent,
    PlannerAgent,
    RAGKnowledgeAgent,
    ReviewerAgent,
    ParallelEngine,
    ContentWriterAgent,
    DesignAgent,
    I18nAgent,
    MedicalAgent,
    SecurityAgent,
    UIFigmaAgent,
    ExploreAgent,
    MemoryAgent,
    MonitorAgent,
    ResearcherAgent,
)


# =============================================================================
# Mesh Context
# =============================================================================

@dataclass
class MeshContext:
    """Live platform context — holds all wired subsystem references."""

    event_bus: ClusterIsolatedEventBus
    _raw_event_bus: AsyncEventBus
    kernel: RuntimeKernel
    skill_registry: SkillRegistry
    agent_registry: MeshAgentRegistry
    routing_registry: RoutingAgentRegistry
    scheduler: ParallelScheduler
    _started: bool = field(default=False, init=False)

    async def shutdown(self) -> None:
        """Graceful shutdown of all subsystems."""
        deregister_event_bus()
        await self.kernel.shutdown()
        await self._raw_event_bus.stop()
        self._started = False


# =============================================================================
# Bootstrap
# =============================================================================

async def bootstrap_mesh(
    kernel_config: Optional[KernelConfig] = None,
) -> MeshContext:
    """
    Wire and start the full 21-System Mesh runtime.

    Returns a MeshContext with every subsystem live and connected.
    Idempotent — safe to call once per process lifecycle.
    """

    # -------------------------------------------------------------------------
    # 0. Configuration validation — fail fast if required keys are missing
    # -------------------------------------------------------------------------
    _config = HierarchicalConfigProvider()
    _config_errors = await ConfigurationValidator(_config).validate_all()
    if _config_errors:
        _flat = "; ".join(
            f"[{cluster}] {msg}"
            for cluster, msgs in _config_errors.items()
            for msg in msgs
        )
        raise RuntimeError(f"Configuration validation failed: {_flat}")

    # -------------------------------------------------------------------------
    # 1. Event Bus (Sys 04 — Structured Operation Logging)
    #    AsyncEventBus is the transport layer that implements operation event
    #    schema, correlation ID propagation, and audit traces.
    #    Wrapped with ClusterIsolatedEventBus for boundary enforcement.
    # -------------------------------------------------------------------------
    _raw_event_bus = AsyncEventBus()
    await _raw_event_bus.start()
    event_bus = ClusterIsolatedEventBus(_raw_event_bus)
    register_event_bus(event_bus, asyncio.get_event_loop())

    # -------------------------------------------------------------------------
    # 2. Runtime Kernel (Sys 03 — Sub-Agent Orchestration Engine)
    #    RuntimeKernel is the execution substrate: agent assignment, sandboxed
    #    execution, audit checkpointing, and retry policies.
    # -------------------------------------------------------------------------
    if kernel_config is None:
        _tmp = Path(tempfile.mkdtemp(prefix="mesh_kernel_"))
        kernel_config = KernelConfig(
            audit_log_dir=_tmp / "audit",
            checkpoint_dir=_tmp / "checkpoints",
            sandbox_root=_tmp / "sandbox",
        )
    kernel = RuntimeKernel(
        config=kernel_config,
        event_bus=event_bus,
    )
    kernel_init = await kernel.initialize()
    if kernel_init.error:
        await _raw_event_bus.stop()
        raise RuntimeError(f"Kernel failed to initialise: {kernel_init.error}")

    # -------------------------------------------------------------------------
    # 3. Skill Registry (System 02) — pre-populated
    # -------------------------------------------------------------------------
    skill_registry = SkillRegistry()
    skill_registry.register_defaults()

    # -------------------------------------------------------------------------
    # 4. Agent Registry (runtime/agents/) — all 16 agents
    # -------------------------------------------------------------------------
    agent_registry = MeshAgentRegistry()
    _all_agents = [
        EngineeringAgent(),
        PerformanceAgent(),
        PlannerAgent(),
        RAGKnowledgeAgent(),
        ReviewerAgent(),
        ParallelEngine(),
        ContentWriterAgent(),
        DesignAgent(),
        I18nAgent(),
        MedicalAgent(),
        SecurityAgent(),
        UIFigmaAgent(),
        ExploreAgent(),
        MemoryAgent(),
        MonitorAgent(),
        ResearcherAgent(),
    ]
    for agent in _all_agents:
        await agent.initialize()
        agent_registry.register(agent)

    # -------------------------------------------------------------------------
    # 5. Routing Registry + Engine (System 03 router)
    # -------------------------------------------------------------------------
    routing_registry = RoutingAgentRegistry()
    for agent in _all_agents:
        routing_registry.register(agent.manifest)

    routing_engine = RoutingEngine(
        registry=routing_registry,
        skill_matcher=SkillMatcher(),
    )

    # -------------------------------------------------------------------------
    # 6. Security gate (System 08) — lightweight review callable
    # -------------------------------------------------------------------------
    try:
        from runtime.validation.security import SecurityReview
        security_review = SecurityReview()
    except Exception:
        security_review = None

    # -------------------------------------------------------------------------
    # 7. TaskExecutor (System 03) — fully wired
    # -------------------------------------------------------------------------
    executor = TaskExecutor(
        registry=routing_registry,
        router=routing_engine,
        kernel=kernel,
        agent_registry=agent_registry,
        security_review=security_review,
        event_bus=event_bus,  # ClusterIsolatedEventBus
    )

    # -------------------------------------------------------------------------
    # 8. ParallelScheduler (Sys 03 — Sub-Agent Orchestration Engine)
    # -------------------------------------------------------------------------
    scheduler = ParallelScheduler(
        executor=executor,
        config=SchedulerConfig(),
    )

    # -------------------------------------------------------------------------
    # 9. Emit mesh.started event (Sys 04 — Structured Operation Logging)
    # -------------------------------------------------------------------------
    await event_bus.publish(DomainEvent.create(
        event_type="mesh.started",
        source_system=SystemId.STRUCTURED_OPERATION_LOGGING,
        correlation_id="bootstrap",
        payload={
            "agents_registered": len(_all_agents),
            "skills_registered": len(skill_registry.get_all()),
            "kernel_state": kernel.state.value,
        },
        priority=EventPriority.HIGH,
    ))

    return MeshContext(
        event_bus=event_bus,
        _raw_event_bus=_raw_event_bus,
        kernel=kernel,
        skill_registry=skill_registry,
        agent_registry=agent_registry,
        routing_registry=routing_registry,
        scheduler=scheduler,
    )
