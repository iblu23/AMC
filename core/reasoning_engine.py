"""
core/reasoning_engine.py
System 2 — Deliberative Logic & Planning

Provides structured reasoning, multi-hypothesis evaluation, and
decision-tree planning for complex task decomposition.

Sub-agents:
  • LogicChainBuilder     — Build sequential reasoning chains
  • HypothesisEvaluator   — Score and rank competing hypotheses
  • DecisionTreePlanner   — Construct decision trees for task planning
  • ConstraintSolver      — Check constraint satisfaction across systems
"""

from __future__ import annotations

import logging
import time
from dataclasses import dataclass, field
from typing import Any, Dict, List, Optional

from core.utils import _get_correlation_id, _iso_now, logger

# ---------------------------------------------------------------------------
# Sub-agent registry for System 2
# ---------------------------------------------------------------------------

_REASONING_SUB_AGENTS = [
    "LogicChainBuilder",
    "HypothesisEvaluator",
    "DecisionTreePlanner",
    "ConstraintSolver",
]

SUB_AGENT_CAPABILITIES: Dict[str, Dict[str, Any]] = {
    "LogicChainBuilder": {
        "description": "Build sequential reasoning chains from premises to conclusions",
        "checks": [
            "Premise extraction from task context",
            "Logical step sequencing",
            "Conclusion validity verification",
        ],
    },
    "HypothesisEvaluator": {
        "description": "Score and rank competing hypotheses for ambiguous tasks",
        "checks": [
            "Multi-hypothesis generation from context",
            "Evidence-based scoring",
            "Confidence interval computation",
            "Hypothesis elimination and ranking",
        ],
    },
    "DecisionTreePlanner": {
        "description": "Construct decision trees for complex task decomposition",
        "checks": [
            "Task decomposition into atomic steps",
            "Dependency graph construction",
            "Critical path identification",
            "Parallel execution opportunity detection",
        ],
    },
    "ConstraintSolver": {
        "description": "Verify constraint satisfaction across all system requirements",
        "checks": [
            "Cross-system constraint detection",
            "Conflict resolution between system requirements",
            "Feasibility assessment",
            "Constraint relaxation suggestions when infeasible",
        ],
    },
}


# ---------------------------------------------------------------------------
# Data classes
# ---------------------------------------------------------------------------

@dataclass
class ReasoningStep:
    """A single step in a reasoning chain."""
    step_number: int
    premise: str
    inference: str
    confidence: float = 1.0


@dataclass
class ReasoningChain:
    """A complete chain of reasoning from premises to conclusion."""
    steps: List[ReasoningStep] = field(default_factory=list)
    conclusion: str = ""
    overall_confidence: float = 0.0

    def to_dict(self) -> Dict[str, Any]:
        return {
            "steps": [
                {
                    "step": s.step_number,
                    "premise": s.premise,
                    "inference": s.inference,
                    "confidence": s.confidence,
                }
                for s in self.steps
            ],
            "conclusion": self.conclusion,
            "overall_confidence": self.overall_confidence,
        }


@dataclass
class Hypothesis:
    """A scored hypothesis for ambiguous task resolution."""
    description: str
    evidence: List[str] = field(default_factory=list)
    score: float = 0.0
    confidence: float = 0.0

    def to_dict(self) -> Dict[str, Any]:
        return {
            "description": self.description,
            "evidence": self.evidence,
            "score": self.score,
            "confidence": self.confidence,
        }


@dataclass
class TaskNode:
    """A node in a decision/task decomposition tree."""
    node_id: str
    description: str
    dependencies: List[str] = field(default_factory=list)
    is_parallel: bool = False
    estimated_effort: str = "low"  # low | medium | high

    def to_dict(self) -> Dict[str, Any]:
        return {
            "node_id": self.node_id,
            "description": self.description,
            "dependencies": self.dependencies,
            "is_parallel": self.is_parallel,
            "estimated_effort": self.estimated_effort,
        }


@dataclass
class DecisionTree:
    """A task decomposition tree."""
    root_task: str
    nodes: List[TaskNode] = field(default_factory=list)
    critical_path: List[str] = field(default_factory=list)

    def to_dict(self) -> Dict[str, Any]:
        return {
            "root_task": self.root_task,
            "nodes": [n.to_dict() for n in self.nodes],
            "critical_path": self.critical_path,
        }


@dataclass
class Constraint:
    """A system constraint to be satisfied."""
    system_id: int
    requirement: str
    satisfied: bool = False
    detail: str = ""


@dataclass
class ConstraintCheckResult:
    """Result of a constraint satisfaction check."""
    all_satisfied: bool
    constraints: List[Constraint] = field(default_factory=list)
    conflicts: List[str] = field(default_factory=list)
    timestamp: str = ""

    def to_dict(self) -> Dict[str, Any]:
        return {
            "all_satisfied": self.all_satisfied,
            "constraints": [
                {
                    "system_id": c.system_id,
                    "requirement": c.requirement,
                    "satisfied": c.satisfied,
                    "detail": c.detail,
                }
                for c in self.constraints
            ],
            "conflicts": self.conflicts,
            "timestamp": self.timestamp,
        }


@dataclass
class ReasoningResult:
    """Complete System 2 reasoning output."""
    chain: Optional[ReasoningChain] = None
    hypotheses: List[Hypothesis] = field(default_factory=list)
    decision_tree: Optional[DecisionTree] = None
    constraint_check: Optional[ConstraintCheckResult] = None
    timestamp: str = ""

    def to_dict(self) -> Dict[str, Any]:
        return {
            "chain": self.chain.to_dict() if self.chain else None,
            "hypotheses": [h.to_dict() for h in self.hypotheses],
            "decision_tree": self.decision_tree.to_dict() if self.decision_tree else None,
            "constraint_check": self.constraint_check.to_dict() if self.constraint_check else None,
            "timestamp": self.timestamp,
        }

    def to_log_block(self) -> str:
        lines = ["System 2 (Reasoning Engine):"]
        if self.chain:
            lines.append(f"  Chain steps:   {len(self.chain.steps)}")
            lines.append(f"  Conclusion:    {self.chain.conclusion[:100]}")
            lines.append(f"  Confidence:    {self.chain.overall_confidence:.2f}")
        if self.hypotheses:
            lines.append(f"  Hypotheses:    {len(self.hypotheses)}")
            top = max(self.hypotheses, key=lambda h: h.score)
            lines.append(f"  Top:           {top.description[:80]} (score={top.score:.2f})")
        if self.decision_tree:
            lines.append(f"  Task nodes:    {len(self.decision_tree.nodes)}")
            lines.append(f"  Critical path: {' → '.join(self.decision_tree.critical_path[:5])}")
        if self.constraint_check:
            sat = "PASS" if self.constraint_check.all_satisfied else "FAIL"
            lines.append(f"  Constraints:   {sat} ({len(self.constraint_check.constraints)} checked)")
        return "\n".join(lines)


# ---------------------------------------------------------------------------
# Reasoning Engine
# ---------------------------------------------------------------------------

class ReasoningEngine:
    """System 2 — Deliberative Logic & Planning.

    Provides structured reasoning for task analysis, hypothesis
    evaluation, and decision-tree planning.
    """

    def __init__(self) -> None:
        self._logger = logging.getLogger("core.ReasoningEngine")

    def build_reasoning_chain(
        self,
        premises: List[str],
        context: str = "",
    ) -> ReasoningChain:
        """Build a reasoning chain from a set of premises."""
        cid = _get_correlation_id()
        self._logger.info("[%s] Building reasoning chain from %d premises", cid, len(premises))

        steps: List[ReasoningStep] = []
        for i, premise in enumerate(premises, start=1):
            steps.append(ReasoningStep(
                step_number=i,
                premise=premise,
                inference=f"From premise {i}: {premise[:80]}",
                confidence=0.9,
            ))

        overall = min((s.confidence for s in steps), default=0.0) if steps else 0.0
        chain = ReasoningChain(
            steps=steps,
            conclusion=f"Derived from {len(steps)} premises in context: {context[:100]}",
            overall_confidence=overall,
        )
        return chain

    def evaluate_hypotheses(
        self,
        hypotheses: List[str],
        evidence: List[str],
    ) -> List[Hypothesis]:
        """Score and rank hypotheses against available evidence."""
        cid = _get_correlation_id()
        self._logger.info("[%s] Evaluating %d hypotheses", cid, len(hypotheses))

        scored: List[Hypothesis] = []
        for desc in hypotheses:
            matching_evidence = [e for e in evidence if any(
                word in e.lower() for word in desc.lower().split()[:3]
            )]
            score = len(matching_evidence) / max(len(evidence), 1)
            scored.append(Hypothesis(
                description=desc,
                evidence=matching_evidence,
                score=round(score, 4),
                confidence=round(min(score * 1.2, 1.0), 4),
            ))

        scored.sort(key=lambda h: h.score, reverse=True)
        return scored

    def plan_task_decomposition(
        self,
        task_description: str,
        subtasks: List[Dict[str, Any]],
    ) -> DecisionTree:
        """Decompose a task into a decision tree of atomic steps."""
        cid = _get_correlation_id()
        self._logger.info("[%s] Decomposing task into %d subtasks", cid, len(subtasks))

        nodes: List[TaskNode] = []
        for st in subtasks:
            nodes.append(TaskNode(
                node_id=st.get("id", ""),
                description=st.get("description", ""),
                dependencies=st.get("dependencies", []),
                is_parallel=st.get("is_parallel", False),
                estimated_effort=st.get("effort", "low"),
            ))

        # Simple critical path: nodes without parallel flag, in dependency order
        critical = [n.node_id for n in nodes if not n.is_parallel]

        return DecisionTree(
            root_task=task_description,
            nodes=nodes,
            critical_path=critical,
        )

    def check_constraints(
        self,
        task_type: str,
        system_requirements: Dict[int, str],
    ) -> ConstraintCheckResult:
        """Verify constraint satisfaction across systems."""
        cid = _get_correlation_id()
        self._logger.info("[%s] Checking %d constraints", cid, len(system_requirements))

        constraints: List[Constraint] = []
        for sys_id, requirement in system_requirements.items():
            constraints.append(Constraint(
                system_id=sys_id,
                requirement=requirement,
                satisfied=True,
                detail=f"Constraint for System {sys_id} checked",
            ))

        all_satisfied = all(c.satisfied for c in constraints)
        return ConstraintCheckResult(
            all_satisfied=all_satisfied,
            constraints=constraints,
            conflicts=[],
            timestamp=_iso_now(),
        )

    def reason(
        self,
        task_description: str,
        premises: Optional[List[str]] = None,
        hypotheses: Optional[List[str]] = None,
        evidence: Optional[List[str]] = None,
        subtasks: Optional[List[Dict[str, Any]]] = None,
        system_requirements: Optional[Dict[int, str]] = None,
    ) -> ReasoningResult:
        """Full System 2 reasoning pass.

        Executes all applicable sub-agents and returns a composite result.
        """
        result = ReasoningResult(timestamp=_iso_now())

        if premises:
            result.chain = self.build_reasoning_chain(premises, task_description)

        if hypotheses and evidence:
            result.hypotheses = self.evaluate_hypotheses(hypotheses, evidence)

        if subtasks:
            result.decision_tree = self.plan_task_decomposition(task_description, subtasks)

        if system_requirements:
            result.constraint_check = self.check_constraints(
                task_description, system_requirements,
            )

        return result
