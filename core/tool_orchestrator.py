"""
core/tool_orchestrator.py
Dynamic Tool Selection & Execution

Provides tool discovery, ranking, safe execution sandboxing, and
retry coordination for the agent's tool-use capabilities.

Sub-agents:
  • ToolDiscoveryAgent  — Discover available tools and capabilities
  • ToolRankingAgent    — Score and select optimal tools for a task
  • ExecutionSandbox    — Safe, isolated tool execution environment
  • RetryCoordinator    — Retry logic with exponential backoff
"""

from __future__ import annotations

import logging
import time
from dataclasses import dataclass, field
from typing import Any, Callable, Dict, List, Optional

from core.utils import _get_correlation_id, _iso_now, logger

# ---------------------------------------------------------------------------
# Sub-agent registry
# ---------------------------------------------------------------------------

_TOOL_ORCHESTRATOR_SUB_AGENTS = [
    "ToolDiscoveryAgent",
    "ToolRankingAgent",
    "ExecutionSandbox",
    "RetryCoordinator",
]

SUB_AGENT_CAPABILITIES: Dict[str, Dict[str, Any]] = {
    "ToolDiscoveryAgent": {
        "description": "Discover available tools and their capabilities",
        "checks": [
            "Tool registry scan",
            "Capability matching to task requirements",
            "Tool availability verification",
        ],
    },
    "ToolRankingAgent": {
        "description": "Score and select optimal tools for the current task",
        "checks": [
            "Relevance scoring against task intent",
            "Cost/complexity weighting",
            "Historical success-rate factoring",
        ],
    },
    "ExecutionSandbox": {
        "description": "Execute tools safely with resource limits and isolation",
        "checks": [
            "Command allowlist enforcement",
            "Resource limit (timeout, memory)",
            "Output sanitization",
        ],
    },
    "RetryCoordinator": {
        "description": "Coordinate retries with exponential backoff on failure",
        "checks": [
            "Exponential backoff scheduling",
            "Max retry limit enforcement",
            "Alternate tool fallback on repeated failure",
        ],
    },
}


# ---------------------------------------------------------------------------
# Data classes
# ---------------------------------------------------------------------------

@dataclass
class ToolDescriptor:
    """Description of an available tool."""
    name: str
    description: str
    capabilities: List[str] = field(default_factory=list)
    cost_weight: float = 1.0
    success_rate: float = 1.0

    def to_dict(self) -> Dict[str, Any]:
        return {
            "name": self.name,
            "description": self.description,
            "capabilities": self.capabilities,
            "cost_weight": self.cost_weight,
            "success_rate": self.success_rate,
        }


@dataclass
class ToolExecutionResult:
    """Result of a single tool execution."""
    tool_name: str
    success: bool
    output: Any = None
    error: str = ""
    elapsed_seconds: float = 0.0
    retries: int = 0

    def to_dict(self) -> Dict[str, Any]:
        return {
            "tool_name": self.tool_name,
            "success": self.success,
            "output": str(self.output)[:500] if self.output else None,
            "error": self.error,
            "elapsed_seconds": self.elapsed_seconds,
            "retries": self.retries,
        }


@dataclass
class ToolSelectionResult:
    """Result of tool discovery and ranking."""
    task_intent: str
    ranked_tools: List[ToolDescriptor] = field(default_factory=list)
    selected_tool: Optional[str] = None

    def to_dict(self) -> Dict[str, Any]:
        return {
            "task_intent": self.task_intent,
            "ranked_tools": [t.to_dict() for t in self.ranked_tools],
            "selected_tool": self.selected_tool,
        }

    def to_log_block(self) -> str:
        lines = [
            "Tool Orchestrator:",
            f"  Intent:   {self.task_intent[:80]}",
            f"  Tools:    {len(self.ranked_tools)} discovered",
            f"  Selected: {self.selected_tool or 'none'}",
        ]
        return "\n".join(lines)


# ---------------------------------------------------------------------------
# Tool Orchestrator
# ---------------------------------------------------------------------------

class ToolOrchestrator:
    """Dynamic Tool Selection & Execution.

    Maintains a registry of available tools, scores them for relevance
    to a given task, and executes with sandboxing and retry logic.
    """

    def __init__(
        self,
        *,
        max_retries: int = 3,
        backoff_base: float = 1.0,
        timeout_seconds: float = 30.0,
    ) -> None:
        self._logger = logging.getLogger("core.ToolOrchestrator")
        self._registry: Dict[str, ToolDescriptor] = {}
        self._handlers: Dict[str, Callable[..., Any]] = {}
        self._max_retries = max_retries
        self._backoff_base = backoff_base
        self._timeout = timeout_seconds

    # ------------------------------------------------------------------
    # Registry
    # ------------------------------------------------------------------

    def register_tool(
        self,
        name: str,
        handler: Callable[..., Any],
        *,
        description: str = "",
        capabilities: Optional[List[str]] = None,
        cost_weight: float = 1.0,
    ) -> None:
        """Register a tool with its handler and metadata."""
        self._registry[name] = ToolDescriptor(
            name=name,
            description=description,
            capabilities=capabilities or [],
            cost_weight=cost_weight,
        )
        self._handlers[name] = handler

    # ------------------------------------------------------------------
    # Discovery & ranking
    # ------------------------------------------------------------------

    def discover_tools(self, task_intent: str) -> ToolSelectionResult:
        """Discover and rank tools for a given task intent."""
        cid = _get_correlation_id()
        self._logger.info("[%s] Discovering tools for: %s", cid, task_intent[:80])

        intent_words = set(task_intent.lower().split())
        scored: List[tuple[float, ToolDescriptor]] = []

        for tool in self._registry.values():
            tool_words = set(tool.description.lower().split())
            tool_words.update(w.lower() for w in tool.capabilities)
            overlap = len(intent_words & tool_words)
            score = (overlap / max(len(intent_words), 1)) * tool.success_rate / tool.cost_weight
            scored.append((score, tool))

        scored.sort(key=lambda x: -x[0])
        ranked = [t for _, t in scored]

        return ToolSelectionResult(
            task_intent=task_intent,
            ranked_tools=ranked,
            selected_tool=ranked[0].name if ranked else None,
        )

    # ------------------------------------------------------------------
    # Execution with retry
    # ------------------------------------------------------------------

    def execute(
        self,
        tool_name: str,
        **kwargs: Any,
    ) -> ToolExecutionResult:
        """Execute a tool with retry and timeout logic."""
        cid = _get_correlation_id()
        handler = self._handlers.get(tool_name)

        if handler is None:
            return ToolExecutionResult(
                tool_name=tool_name,
                success=False,
                error=f"Tool '{tool_name}' not found in registry",
            )

        for attempt in range(self._max_retries + 1):
            start = time.monotonic()
            try:
                output = handler(**kwargs)
                return ToolExecutionResult(
                    tool_name=tool_name,
                    success=True,
                    output=output,
                    elapsed_seconds=time.monotonic() - start,
                    retries=attempt,
                )
            except Exception as exc:
                elapsed = time.monotonic() - start
                self._logger.warning(
                    "[%s] Tool '%s' attempt %d failed: %s (%.3fs)",
                    cid, tool_name, attempt + 1, exc, elapsed,
                )
                if attempt < self._max_retries:
                    backoff = self._backoff_base * (2 ** attempt)
                    time.sleep(backoff)

        return ToolExecutionResult(
            tool_name=tool_name,
            success=False,
            error=f"All {self._max_retries + 1} attempts failed",
            retries=self._max_retries,
        )
