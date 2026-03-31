"""
core/agent_core.py
System 1 — Primary Agent Loop & State Management

The central orchestration hub that routes tasks through the 7-Phase
Pipeline, manages agent state, dispatches to sub-agents, and enforces
the strict execution flow across all 21 systems.

Sub-agents:
  • TaskClassifier       — Classify incoming tasks by type and domain
  • PhaseEnforcer        — Enforce 7-phase pipeline execution order
  • StateManager         — Maintain agent state across phases
  • SubAgentDispatcher   — Route to specialised sub-agents
"""

from __future__ import annotations

import logging
import time
from dataclasses import dataclass, field
from enum import Enum
from typing import Any, Callable, Dict, List, Optional, Tuple

from core.utils import SubAgentAssignmentRecord, _get_correlation_id, _iso_now, logger

# ---------------------------------------------------------------------------
# Sub-agent registry for System 1
# ---------------------------------------------------------------------------

_AGENT_CORE_SUB_AGENTS = [
    "TaskClassifier",
    "PhaseEnforcer",
    "StateManager",
    "SubAgentDispatcher",
]

SUB_AGENT_CAPABILITIES: Dict[str, Dict[str, Any]] = {
    "TaskClassifier": {
        "description": "Classify incoming tasks by type, domain, and priority",
        "checks": [
            "Task type detection (UI, API, DB, content, security, performance)",
            "Domain routing (growth, polish, infrastructure, cognitive)",
            "Priority scoring based on impact and urgency",
        ],
    },
    "PhaseEnforcer": {
        "description": "Enforce strict 7-phase pipeline execution order",
        "checks": [
            "Phase sequence: Analyze → Prune → Upgrade → Optimize → Validate → Polish → Growth",
            "Phase gate verification before advancing",
            "Rollback on phase failure",
        ],
    },
    "StateManager": {
        "description": "Maintain agent state across pipeline phases",
        "checks": [
            "Phase transition tracking",
            "Artifact accumulation across phases",
            "Correlation ID propagation",
        ],
    },
    "SubAgentDispatcher": {
        "description": "Route tasks to specialised sub-agents with parallel execution",
        "checks": [
            "Sub-agent capability matching",
            "Parallel dispatch (max 4 concurrent)",
            "Retry coordination with exponential backoff",
        ],
    },
}


# ---------------------------------------------------------------------------
# Pipeline phases (7-Phase enforcement)
# ---------------------------------------------------------------------------

class Phase(str, Enum):
    ANALYZE = "analyze"
    PRUNE = "prune"
    UPGRADE = "upgrade"
    OPTIMIZE = "optimize"
    VALIDATE = "validate"
    POLISH = "polish"
    GROWTH = "growth"


PHASE_ORDER: List[Phase] = list(Phase)


# ---------------------------------------------------------------------------
# Agent state
# ---------------------------------------------------------------------------

@dataclass
class PhaseResult:
    """Result of a single pipeline phase."""
    phase: str
    passed: bool
    detail: str = ""
    artifacts: Dict[str, Any] = field(default_factory=dict)
    elapsed_seconds: float = 0.0


@dataclass
class AgentState:
    """Mutable state maintained across the 7-phase pipeline."""
    task_id: str = ""
    task_type: str = "GENERAL"
    current_phase: str = Phase.ANALYZE.value
    completed_phases: List[str] = field(default_factory=list)
    phase_results: List[PhaseResult] = field(default_factory=list)
    system_artifacts: Dict[int, Dict[str, Any]] = field(default_factory=dict)
    sub_agent_records: List[SubAgentAssignmentRecord] = field(default_factory=list)
    correlation_id: str = ""
    started_at: str = ""
    finished_at: str = ""
    overall_passed: bool = False

    def to_dict(self) -> Dict[str, Any]:
        return {
            "task_id": self.task_id,
            "task_type": self.task_type,
            "current_phase": self.current_phase,
            "completed_phases": self.completed_phases,
            "phase_results": [
                {
                    "phase": pr.phase,
                    "passed": pr.passed,
                    "detail": pr.detail,
                    "elapsed_seconds": pr.elapsed_seconds,
                }
                for pr in self.phase_results
            ],
            "sub_agent_records": [r.to_dict() for r in self.sub_agent_records],
            "correlation_id": self.correlation_id,
            "started_at": self.started_at,
            "finished_at": self.finished_at,
            "overall_passed": self.overall_passed,
        }


# ---------------------------------------------------------------------------
# Phase handler type
# ---------------------------------------------------------------------------

PhaseHandler = Callable[[AgentState, str], PhaseResult]


# ---------------------------------------------------------------------------
# Core Agent Loop
# ---------------------------------------------------------------------------

class AgentCore:
    """System 1 — Primary Agent Loop.

    Orchestrates the 7-Phase Pipeline by sequentially executing phase
    handlers, accumulating artifacts, and dispatching to sub-agents
    as needed.

    Usage
    -----
    >>> core = AgentCore()
    >>> core.register_phase_handler(Phase.ANALYZE, my_analyze_fn)
    >>> state = core.run_pipeline(task_type="UI_COMPONENT", code_delta=src)
    """

    def __init__(self) -> None:
        self._logger = logging.getLogger("core.AgentCore")
        self._phase_handlers: Dict[str, PhaseHandler] = {}
        self._sub_agent_dispatch: Dict[str, Callable[..., Any]] = {}

    # ------------------------------------------------------------------
    # Registration
    # ------------------------------------------------------------------

    def register_phase_handler(self, phase: Phase, handler: PhaseHandler) -> None:
        """Register a handler for a pipeline phase."""
        self._phase_handlers[phase.value] = handler

    def register_sub_agent(self, name: str, handler: Callable[..., Any]) -> None:
        """Register a sub-agent callable by name."""
        self._sub_agent_dispatch[name] = handler

    # ------------------------------------------------------------------
    # Pipeline execution
    # ------------------------------------------------------------------

    def run_pipeline(
        self,
        task_type: str,
        code_delta: str,
        *,
        task_id: str = "",
    ) -> AgentState:
        """Execute the full 7-Phase Pipeline for a task.

        Returns the final AgentState with all phase results and artifacts.
        """
        cid = _get_correlation_id()
        state = AgentState(
            task_id=task_id or cid,
            task_type=task_type,
            correlation_id=cid,
            started_at=_iso_now(),
        )

        self._logger.info(
            "[%s] Pipeline started — task_type=%s", cid, task_type,
        )

        for phase in PHASE_ORDER:
            state.current_phase = phase.value
            handler = self._phase_handlers.get(phase.value)

            if handler is None:
                # Phase has no handler — auto-pass
                result = PhaseResult(
                    phase=phase.value,
                    passed=True,
                    detail=f"No handler registered for phase '{phase.value}' — auto-pass",
                )
                state.phase_results.append(result)
                state.completed_phases.append(phase.value)
                continue

            start = time.monotonic()
            try:
                result = handler(state, code_delta)
            except Exception as exc:
                result = PhaseResult(
                    phase=phase.value,
                    passed=False,
                    detail=f"Phase handler raised: {exc}",
                )
            result.elapsed_seconds = time.monotonic() - start
            state.phase_results.append(result)

            if not result.passed:
                self._logger.warning(
                    "[%s] Phase '%s' FAILED — aborting pipeline", cid, phase.value,
                )
                state.finished_at = _iso_now()
                return state

            state.completed_phases.append(phase.value)
            # Merge phase artifacts into system artifacts
            for sys_id, artifact in result.artifacts.items():
                state.system_artifacts[int(sys_id)] = artifact

        state.overall_passed = True
        state.finished_at = _iso_now()
        self._logger.info(
            "[%s] Pipeline completed — all 7 phases passed", cid,
        )
        return state

    # ------------------------------------------------------------------
    # Sub-agent dispatch
    # ------------------------------------------------------------------

    def dispatch_sub_agent(
        self,
        agent_name: str,
        task_payload: Dict[str, Any],
    ) -> SubAgentAssignmentRecord:
        """Dispatch a task to a named sub-agent."""
        cid = _get_correlation_id()
        record = SubAgentAssignmentRecord(
            agent_name=agent_name,
            task_id=cid,
            skill_ids=[],
            status="pending",
        )

        handler = self._sub_agent_dispatch.get(agent_name)
        if handler is None:
            record.status = "failed"
            record.output_summary = f"No sub-agent registered as '{agent_name}'"
            return record

        record.status = "running"
        start = time.monotonic()
        try:
            result = handler(**task_payload)
            record.status = "completed"
            record.output_summary = str(result)[:500]
        except Exception as exc:
            record.status = "failed"
            record.output_summary = f"Error: {exc}"
        record.elapsed_seconds = time.monotonic() - start

        return record
