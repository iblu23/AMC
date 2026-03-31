"""
core/__init__.py
The Cognitive Engine — Systems 1, 2, 3, 7.

Provides the primary agent loop, reasoning engine, memory system,
tool orchestration, and reflection/refinement modules.
"""

from core.agent_core import AgentCore, AgentState, Phase, PHASE_ORDER, PhaseResult
from core.reasoning_engine import ReasoningEngine, ReasoningResult
from core.memory_system import MemorySystem, MemoryEntry, MemorySearchResult
from core.tool_orchestrator import ToolOrchestrator, ToolDescriptor, ToolExecutionResult
from core.reflection_module import ReflectionModule, ReflectionResult
from core.utils import (
    SubAgentAssignmentRecord,
    _get_correlation_id,
    _iso_now,
    logger,
    set_correlation_id,
    stable_text_embedding,
)

__all__ = [
    # System 1 — Agent Core
    "AgentCore",
    "AgentState",
    "Phase",
    "PHASE_ORDER",
    "PhaseResult",
    # System 2 — Reasoning Engine
    "ReasoningEngine",
    "ReasoningResult",
    # System 3 — Memory System
    "MemorySystem",
    "MemoryEntry",
    "MemorySearchResult",
    # Tool Orchestrator
    "ToolOrchestrator",
    "ToolDescriptor",
    "ToolExecutionResult",
    # System 7 — Reflection Module
    "ReflectionModule",
    "ReflectionResult",
    # Utilities
    "SubAgentAssignmentRecord",
    "_get_correlation_id",
    "_iso_now",
    "logger",
    "set_correlation_id",
    "stable_text_embedding",
]
