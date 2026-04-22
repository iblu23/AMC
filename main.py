"""
main.py
System 21 — FinalPolishOrchestrator

Definitive system completion gatekeeper that enforces a multi-stage
validation protocol before certifying a task as production-ready.

Validates that a code delta has passed through every cluster:
  • Cognitive Cluster   (Systems 1, 2, 3, 7)
  • Growth Cluster      (Systems 9, 12, 13, 14, 15, 20)
  • Polish Cluster      (Systems 11, 16, 17)
  • Operational Cluster  (Systems 4, 5, 8, 10, 18, 19)
and applies task-type-specific enforcement rules (e.g. mandatory
8px grid validation for UI_COMPONENT tasks).

This module wires every sub-agent from the 21-System Mesh into a
single orchestration flow with clear data and control pathways.
"""

from __future__ import annotations

import argparse
import json
import logging
import sys
import time
from dataclasses import dataclass, field
from enum import Enum
from pathlib import Path
from typing import Any, Dict, List, Optional

from core.utils import _get_correlation_id, _iso_now, logger

# ---------------------------------------------------------------------------
# Cognitive Cluster imports (Systems 1, 2, 3, 7)
# ---------------------------------------------------------------------------
from core.agent_core import (
    AgentCore,
    AgentState,
    Phase,
    PHASE_ORDER,
    _AGENT_CORE_SUB_AGENTS,
    SUB_AGENT_CAPABILITIES as CORE_CAPABILITIES,
)
from core.reasoning_engine import (
    ReasoningEngine,
    _REASONING_SUB_AGENTS,
    SUB_AGENT_CAPABILITIES as REASONING_CAPABILITIES,
)
from core.memory_system import (
    MemorySystem,
    _MEMORY_SUB_AGENTS,
    SUB_AGENT_CAPABILITIES as MEMORY_CAPABILITIES,
)
from core.tool_orchestrator import (
    ToolOrchestrator,
    _TOOL_ORCHESTRATOR_SUB_AGENTS,
    SUB_AGENT_CAPABILITIES as TOOL_CAPABILITIES,
)
from core.reflection_module import (
    ReflectionModule,
    _REFLECTION_SUB_AGENTS,
    SUB_AGENT_CAPABILITIES as REFLECTION_CAPABILITIES,
)

# ---------------------------------------------------------------------------
# Growth Cluster imports (Systems 9, 12, 13, 14, 15, 20)
# ---------------------------------------------------------------------------
from growth.seo_engine import (
    _SEO_SUB_AGENTS,
    _STRUCTURED_DATA_SUB_AGENTS,
    _INTERNAL_LINKING_SUB_AGENTS,
    detect_page_schemas,
    analyse_internal_linking,
)
from growth.cro_system import (
    _CRO_SUB_AGENTS,
    _EEAT_SUB_AGENTS,
    _TRUST_SIGNAL_SUB_AGENTS,
    _REPUTATION_TRUST_ENGINE_SUB_AGENTS,
)
from growth.personalization import (
    PersonalizationEngine,
    _PERSONALIZATION_SUB_AGENTS,
    SUB_AGENT_CAPABILITIES as PERSONALIZATION_CAPABILITIES,
)
from growth.engagement_tracker import (
    EngagementTracker,
    _ENGAGEMENT_SUB_AGENTS,
    SUB_AGENT_CAPABILITIES as ENGAGEMENT_CAPABILITIES,
)

# ---------------------------------------------------------------------------
# Polish Cluster imports (Systems 11, 16, 17)
# ---------------------------------------------------------------------------
from polish.brand_consistency import (
    BrandVerificationResult,
    SpacingViolation,
    _BRAND_CONSISTENCY_SUB_AGENTS,
    enforce_spacing_scale,
    verify_8px_spacing,
    verify_brand_consistency,
)
from polish.accessibility import (
    verify_wcag_aaa,
)
from polish.ui_synergy import (
    verify_ui_synergy,
    _UI_SYNERGY_SUB_AGENTS,
    SUB_AGENT_CAPABILITIES as UI_SYNERGY_CAPABILITIES,
)

# ---------------------------------------------------------------------------
# Operational Cluster imports (Systems 4, 5, 8, 10, 18, 19)
# ---------------------------------------------------------------------------
from infrastructure.performance import (
    analyse_performance_patterns,
    PerformanceResult,
    _PERFORMANCE_SUB_AGENTS,
    SUB_AGENT_CAPABILITIES as PERF_CAPABILITIES,
)
from infrastructure.analytics_intel import (
    AnalyticsIntelEngine,
    _ANALYTICS_SUB_AGENTS,
    SUB_AGENT_CAPABILITIES as ANALYTICS_CAPABILITIES,
)
from infrastructure.security_layer import (
    SecurityLayer,
    _SECURITY_SUB_AGENTS,
    SUB_AGENT_CAPABILITIES as SECURITY_CAPABILITIES,
)
from infrastructure.deployment_manager import (
    DeploymentManager,
    _DEPLOYMENT_SUB_AGENTS,
    SUB_AGENT_CAPABILITIES as DEPLOYMENT_CAPABILITIES,
)
from infrastructure.monitoring_alerts import (
    MonitoringEngine,
    _MONITORING_SUB_AGENTS,
    SUB_AGENT_CAPABILITIES as MONITORING_CAPABILITIES,
)
from infrastructure.cost_governance import (
    CostGovernanceEngine,
    _COST_GOVERNANCE_SUB_AGENTS,
    SUB_AGENT_CAPABILITIES as COST_CAPABILITIES,
)

# ---------------------------------------------------------------------------
# Task type classification
# ---------------------------------------------------------------------------


class TaskType(str, Enum):
    UI_COMPONENT = "UI_COMPONENT"
    API_ROUTE = "API_ROUTE"
    DATABASE = "DATABASE"
    CONTENT = "CONTENT"
    SECURITY = "SECURITY"
    PERFORMANCE = "PERFORMANCE"
    INFRASTRUCTURE = "INFRASTRUCTURE"
    GENERAL = "GENERAL"


# ---------------------------------------------------------------------------
# System registry — canonical system IDs for ALL clusters
# ---------------------------------------------------------------------------

# Cognitive Cluster: Systems 1, 2, 3, 6, 7
COGNITIVE_SYSTEMS: Dict[int, str] = {
    1: "SecureToolActionWrapping",
    2: "DynamicSkillRegistry",
    3: "SubAgentOrchestrationEngine",
    6: "StandardizedPromptTemplating",
    7: "PersistentMemoryAndContext",
}

# Growth Cluster: Systems 9, 12, 13, 14, 15, 20
GROWTH_SYSTEMS: Dict[int, str] = {
    9: "SEOIntelligenceEngine",
    12: "ConversionRateOptimizationSystem",
    13: "ContentQualityAndEEAT",
    14: "StructuredDataAndRichSnippetEngine",
    15: "InternalLinkingGraphOptimizer",
    20: "ReputationAndTrustSignalEngine",
}

# Polish Cluster: Systems 11, 16, 17
POLISH_SYSTEMS: Dict[int, str] = {
    11: "UXPolishAndMicrointeractionEngine",
    16: "VisualAndBrandConsistencyEngine",
    17: "AccessibilityEnforcementEngine",
}

# Operational Cluster: Systems 4, 5, 8, 10, 18, 19
OPERATIONAL_SYSTEMS: Dict[int, str] = {
    4: "StructuredOperationLogging",
    5: "ValidationPipeline",
    8: "SecurityAndComplianceEnforcement",
    10: "CoreWebVitalsAndPerformanceOptimizer",
    18: "AnalyticsAndFeedbackIntelligenceLayer",
    19: "DeploymentAndReleaseIntelligenceSystem",
}

# System 21 — this module
ORCHESTRATOR_SYSTEMS: Dict[int, str] = {
    21: "FinalPolishOrchestrator",
}


# ---------------------------------------------------------------------------
# Complete Sub-Agent Registry — every sub-agent mapped to its system
# ---------------------------------------------------------------------------

COMPLETE_SUBAGENT_REGISTRY: Dict[str, Dict[str, Any]] = {}

def _register_subagents(system_id: int, system_name: str, agents: List[str], capabilities: Dict[str, Dict[str, Any]]) -> None:
    """Register sub-agents into the complete registry."""
    for agent_name in agents:
        COMPLETE_SUBAGENT_REGISTRY[agent_name] = {
            "system_id": system_id,
            "system_name": system_name,
            "capabilities": capabilities.get(agent_name, {}),
        }


# ---------------------------------------------------------------------------
# Canonical sub-agent name lists for systems whose Python modules expose only
# implementation-internal agents. These match the documented AMC 21-system
# sub-agent identities. Full capability maps for these agents live in
# AMC_LangChain._register_default_subagents().
# ---------------------------------------------------------------------------

_UX_POLISH_SUB_AGENTS: List[str] = [
    "MicrointeractionOptimizer",     # State machines, timing, spring physics
    "VisualRhythmAuditor",           # 8pt grid, optical alignment, type scale
    "CTAInteractionDesigner",        # Fitts's Law, copy, commitment psychology
    "AccessibilityPolisher",         # WCAG 2.2 AAA conformance and beyond
    "MotionChoreographer",           # Timing family, View Transitions, stagger caps
    "HapticFeedbackDesigner",        # Vibration patterns, restraint enforcement
    "AuditoryDesignCurator",         # Web Audio palette, LUFS discipline
    "GestureVocabularyArchitect",    # Pointer Events, touch targets, long-press
    "CognitiveAccessibilityReviewer",# Reading level, disclosure, remembered state
    "VestibularSafetyAuditor",       # Reduced-motion parity, parallax gating
    "CopyToneCalibrator",            # Privacy-led, locale-warmth, forbidden terms
    "EmptyLoadingErrorChoreographer",# Skeletons, optimistic UI, error patterns
    "TrustSignalPlacementAnalyst",   # Credential weight, CTA adjacency
    "GlassMaterialHonestyReviewer",  # Blur ceilings, shimmer budget, light response
    "LocaleFeelCalibrator",          # PL/DE/EN motion and warmth deltas
    "FocusManagementEngineer",       # Tab order, focus return, skip links
    "KeyboardShortcutArbiter",       # House keymap, conflict detection
    "LoAFInteractionCorrelator",     # Long Animation Frame -> handler attribution
    "CalmModeOrchestrator",          # Low-stimulation toggle, persisted preference
    "ModeratedUsabilitySynthesist",  # Session -> issue -> WCAG/trust impact scoring
]

_ACCESSIBILITY_ENFORCEMENT_SUB_AGENTS: List[str] = [
    "ContrastRatioAuditor",
    "KeyboardNavigationAuditor",
    "ScreenReaderSemanticAnalyzer",
    "AriaComplianceChecker",
]

_ANALYTICS_FEEDBACK_SUB_AGENTS: List[str] = [
    "HeatmapAnalyst",
    "ScrollBehaviorTracker",
    "SessionReplayAnalyst",
    "DropoffDetector",
    "InsightGenerator",
]

_DEPLOYMENT_RELEASE_SUB_AGENTS: List[str] = [
    "CanaryReleaseManager",
    "RollbackDirector",
    "FeatureFlagOrchestrator",
    "PerformanceRegressionSentinel",
]
# System 21 — Final Polish Orchestrator: single conductor sub-agent.
_FINAL_POLISH_SUB_AGENTS: List[str] = [
    "PremiumPolishConductor",   # Post-validation premium-finish coordinator
]

# Canonical 12 orchestration-level performance sub-agents for System 10.
# Replaces the 4-agent internal-monitor list from infrastructure/performance.py
# (WebVitalsMonitor, CacheStrategyOptimizer, LatencyProfiler, BundleSizeAnalyzer)
# to align with AMC_LangChain._register_default_subagents().
_AMC_PERFORMANCE_SUB_AGENTS: List[str] = [
    "CriticalRenderPathAnalyzer",    # Critical CSS, JS deferral, code-splitting
    "AssetCompressor",               # WebP/AVIF, Brotli/Zstd, CDN, srcset
    "LazyLoadController",            # fetchpriority, decoding hints, CLS prevention
    "CacheStrategyManager",          # cache-control, service worker, edge SWR
    "ResourceHintOrchestrator",      # preconnect, preload, modulepreload, 103 hints
    "FontStrategyTuner",             # Font subsetting, size-adjust, display:optional
    "ThirdPartyFacadeBroker",        # Static facades, interaction hydration
    "SpeculationRulesPlanner",       # prerender/prefetch, consultation route prerender
    "LongTaskBudgeter",              # scheduler.yield(), LoAF audit, worker offload
    "BFCacheEligibilityAuditor",     # bfcache eligibility, unload listener audit
    "RUMTelemetryCorrelator",        # Web Vitals attribution, CrUX, p75/p95 analysis
    "ViewTransitionChoreographer",   # View Transitions API, same-origin navigation
]


# --- Cognitive Cluster (Systems 1, 2, 3, 6, 7) ---
# System 3 = SubAgentOrchestrationEngine (ToolOrchestrator wired here);
# System 7 = PersistentMemoryAndContext (MemorySystem module);
# System 6 = StandardizedPromptTemplating (ReasoningEngine prompt-templating);
# ToolOrchestrator was previously orphaned at ID 0 — now correctly placed at 3.
_register_subagents(1, "SecureToolActionWrapping", _AGENT_CORE_SUB_AGENTS, CORE_CAPABILITIES)
_register_subagents(2, "DynamicSkillRegistry", _REASONING_SUB_AGENTS, REASONING_CAPABILITIES)
_register_subagents(3, "SubAgentOrchestrationEngine", _TOOL_ORCHESTRATOR_SUB_AGENTS, TOOL_CAPABILITIES)
_register_subagents(6, "StandardizedPromptTemplating", _REFLECTION_SUB_AGENTS, REFLECTION_CAPABILITIES)
_register_subagents(7, "PersistentMemoryAndContext", _MEMORY_SUB_AGENTS, MEMORY_CAPABILITIES)

# --- Growth Cluster (Systems 9, 12, 13, 14, 15, 20) ---
# System 15: single registration — InternalLinkingGraphOptimizer (deduped).
# System 20: ReputationAndTrustSignalEngine using _TRUST_SIGNAL_SUB_AGENTS
#             (previously incorrectly wired to _ENGAGEMENT_SUB_AGENTS).
_register_subagents(9,  "SEOIntelligenceEngine",              _SEO_SUB_AGENTS,            {})
_register_subagents(12, "ConversionRateOptimizationSystem",   _CRO_SUB_AGENTS,            {})
_register_subagents(13, "ContentQualityAndEEAT",              _EEAT_SUB_AGENTS,           {})
_register_subagents(14, "StructuredDataAndRichSnippetEngine", _STRUCTURED_DATA_SUB_AGENTS,{})
_register_subagents(15, "InternalLinkingGraphOptimizer",      _INTERNAL_LINKING_SUB_AGENTS,{})
# System 20: Use the 4 canonical reputation/trust agents (TestimonialFormatter
# etc.) not the combined CRO+E-E-A-T blend from _TRUST_SIGNAL_SUB_AGENTS.
_register_subagents(20, "ReputationAndTrustSignalEngine",     _REPUTATION_TRUST_ENGINE_SUB_AGENTS, {})

# --- Polish Cluster (Systems 11, 16, 17) ---
_register_subagents(11, "UXPolishAndMicrointeractionEngine",  _UX_POLISH_SUB_AGENTS,                  {})
_register_subagents(16, "VisualAndBrandConsistencyEngine",    _BRAND_CONSISTENCY_SUB_AGENTS,          {})
_register_subagents(17, "AccessibilityEnforcementEngine",     _ACCESSIBILITY_ENFORCEMENT_SUB_AGENTS,  {})

# --- Orchestrator (System 21) ---
_register_subagents(21, "FinalPolishOrchestrator",            _FINAL_POLISH_SUB_AGENTS,   {})

# --- Operational Cluster (Systems 4, 5, 8, 10, 18, 19) ---
_register_subagents(4,  "StructuredOperationLogging",              _ANALYTICS_SUB_AGENTS,          ANALYTICS_CAPABILITIES)
_register_subagents(5,  "ValidationPipeline",                      _DEPLOYMENT_SUB_AGENTS,         DEPLOYMENT_CAPABILITIES)
_register_subagents(8,  "SecurityAndComplianceEnforcement",        _SECURITY_SUB_AGENTS,           SECURITY_CAPABILITIES)
# System 10 uses the orchestration-level agent list (_AMC_PERFORMANCE_SUB_AGENTS)
# so that `python main.py summary` matches AMC_LangChain.py runtime dispatch.
_register_subagents(10, "CoreWebVitalsAndPerformanceOptimizer",    _AMC_PERFORMANCE_SUB_AGENTS,    {})
_register_subagents(18, "AnalyticsAndFeedbackIntelligenceLayer",   _ANALYTICS_FEEDBACK_SUB_AGENTS, {})
_register_subagents(19, "DeploymentAndReleaseIntelligenceSystem",  _DEPLOYMENT_RELEASE_SUB_AGENTS, {})


# ---------------------------------------------------------------------------
# Diagnostic log
# ---------------------------------------------------------------------------


@dataclass
class DiagnosticEntry:
    system_id: int
    system_name: str
    passed: bool
    detail: str


@dataclass
class CompletionDiagnostic:
    task_type: str
    passed: bool
    timestamp: str = ""
    entries: List[DiagnosticEntry] = field(default_factory=list)
    spacing_violations: List[SpacingViolation] = field(default_factory=list)

    def to_dict(self) -> Dict[str, Any]:
        return {
            "task_type": self.task_type,
            "passed": self.passed,
            "timestamp": self.timestamp,
            "entries": [
                {
                    "system_id": e.system_id,
                    "system_name": e.system_name,
                    "passed": e.passed,
                    "detail": e.detail,
                }
                for e in self.entries
            ],
            "spacing_violations": [
                {
                    "file": v.file,
                    "line": v.line,
                    "value": v.value,
                    "context": v.context,
                }
                for v in self.spacing_violations
            ],
        }

    def to_log_block(self) -> str:
        status = "PASS" if self.passed else "FAIL"
        lines = [
            f"FinalPolishOrchestrator:       {status}",
            f"  Task type:                  {self.task_type}",
            f"  Timestamp:                  {self.timestamp}",
        ]
        for entry in self.entries:
            flag = "OK" if entry.passed else "FAIL"
            lines.append(f"  [{flag}] System {entry.system_id} ({entry.system_name}): {entry.detail}")
        if self.spacing_violations:
            lines.append(f"  Spacing violations:         {len(self.spacing_violations)}")
            for v in self.spacing_violations[:10]:
                lines.append(f"    - L{v.line}: {v.value} — {v.context}")
            if len(self.spacing_violations) > 10:
                lines.append(f"    … and {len(self.spacing_violations) - 10} more")
        return "\n".join(lines)


# ---------------------------------------------------------------------------
# FinalPolishOrchestrator — System 21 completion gatekeeper
# ---------------------------------------------------------------------------


class FinalPolishOrchestrator:
    """Definitive system completion gatekeeper (System 21).

    Enforces a multi-stage validation protocol that certifies a task as
    production-ready only when ALL clusters have passed:
      1. Cognitive Cluster  (Systems 1, 2, 3, 7)
      2. Growth Cluster     (Systems 9, 12, 13, 14, 15, 20)
      3. Polish Cluster     (Systems 11, 16, 17)
      4. Operational Cluster (Systems 4, 5, 8, 10, 18, 19)
    and any task-type-specific rules.

    Usage
    -----
    >>> orchestrator = FinalPolishOrchestrator()
    >>> ok, diag = orchestrator.validate_completion(
    ...     task_type=TaskType.UI_COMPONENT,
    ...     code_delta=component_source,
    ...     system_artifacts=artifacts_from_pipeline,
    ... )
    """

    def __init__(self, *, workspace_root: Optional[str] = None) -> None:
        self._workspace_root = workspace_root
        self._logger = logging.getLogger("main.FinalPolishOrchestrator")

        # Instantiate live subsystem engines for fallback verification
        self._reasoning = ReasoningEngine()
        self._memory = MemorySystem()
        self._tool_orchestrator = ToolOrchestrator()
        self._reflection = ReflectionModule()
        self._personalization = PersonalizationEngine()
        self._engagement = EngagementTracker()
        self._analytics = AnalyticsIntelEngine()
        self._security = SecurityLayer()
        self._deployment = DeploymentManager()
        self._monitoring = MonitoringEngine()
        self._cost_governance = CostGovernanceEngine()

    # ------------------------------------------------------------------
    # Public API
    # ------------------------------------------------------------------

    def validate_completion(
        self,
        task_type: TaskType,
        code_delta: str,
        system_artifacts: Optional[Dict[int, Dict[str, Any]]] = None,
    ) -> tuple[bool, CompletionDiagnostic]:
        """Run the full completion gate for *task_type* against *code_delta*.

        Parameters
        ----------
        task_type : TaskType
            Classification of the task being validated.
        code_delta : str
            Source code (diff or full text) produced by the task.
        system_artifacts : dict[int, dict], optional
            Keyed by system number (14–21).  Each value must contain at
            least ``{"status": "passed"}`` for the system to be considered
            complete.  When ``None``, the orchestrator runs live checks
            for the systems it can verify directly.

        Returns
        -------
        tuple[bool, CompletionDiagnostic]
            ``(True, diagnostic)`` when all gates pass, otherwise
            ``(False, diagnostic)`` with failure details.
        """
        cid = _get_correlation_id()
        start = time.monotonic()
        artifacts = system_artifacts or {}
        diagnostic = CompletionDiagnostic(
            task_type=task_type.value,
            passed=False,
            timestamp=_iso_now(),
        )

        self._logger.info(
            "[%s] validate_completion started — task_type=%s", cid, task_type.value,
        )

        # --- Stage 1: Cognitive Cluster verification (Systems 1, 2, 3, 7) ---
        cognitive_ok = self._verify_cluster(
            cluster_name="Cognitive",
            systems=COGNITIVE_SYSTEMS,
            artifacts=artifacts,
            diagnostic=diagnostic,
        )
        if not cognitive_ok:
            self._logger.warning(
                "[%s] Cognitive Cluster gate FAILED (%.3fs)",
                cid, time.monotonic() - start,
            )
            return False, diagnostic

        # --- Stage 2: Growth Cluster verification (Systems 9, 12, 13, 14, 15, 20) ---
        growth_ok = self._verify_cluster(
            cluster_name="Growth",
            systems=GROWTH_SYSTEMS,
            artifacts=artifacts,
            diagnostic=diagnostic,
        )
        if not growth_ok:
            self._logger.warning(
                "[%s] Growth Cluster gate FAILED (%.3fs)",
                cid, time.monotonic() - start,
            )
            return False, diagnostic

        # --- Stage 3: Polish Cluster verification (Systems 11, 16, 17) ---
        polish_ok = self._verify_cluster(
            cluster_name="Polish",
            systems=POLISH_SYSTEMS,
            artifacts=artifacts,
            diagnostic=diagnostic,
        )
        if not polish_ok:
            self._logger.warning(
                "[%s] Polish Cluster gate FAILED (%.3fs)",
                cid, time.monotonic() - start,
            )
            return False, diagnostic

        # --- Stage 4: Operational Cluster verification (Systems 4, 5, 8, 10, 18, 19) ---
        operational_ok = self._verify_cluster(
            cluster_name="Operational",
            systems=OPERATIONAL_SYSTEMS,
            artifacts=artifacts,
            diagnostic=diagnostic,
        )
        if not operational_ok:
            self._logger.warning(
                "[%s] Operational Cluster gate FAILED (%.3fs)",
                cid, time.monotonic() - start,
            )
            return False, diagnostic

        # --- Stage 5: Task-type-specific enforcement ---
        specific_ok = self._apply_task_type_rules(
            task_type=task_type,
            code_delta=code_delta,
            diagnostic=diagnostic,
        )
        if not specific_ok:
            self._logger.warning(
                "[%s] Task-type enforcement FAILED for %s (%.3fs)",
                cid, task_type.value, time.monotonic() - start,
            )
            return False, diagnostic

        # --- All gates passed ---
        diagnostic.passed = True
        elapsed = time.monotonic() - start
        self._logger.info(
            "[%s] validate_completion PASSED — task_type=%s (%.3fs)",
            cid, task_type.value, elapsed,
        )
        return True, diagnostic

    # ------------------------------------------------------------------
    # Internal — cluster verification
    # ------------------------------------------------------------------

    def _verify_cluster(
        self,
        *,
        cluster_name: str,
        systems: Dict[int, str],
        artifacts: Dict[int, Dict[str, Any]],
        diagnostic: CompletionDiagnostic,
    ) -> bool:
        """Check that every system in a cluster has a passing artifact.

        When no pre-computed artifact is provided for a system, the
        orchestrator runs live verification as a fallback for systems
        that support it.

        Returns True only when *every* system in the cluster passes.
        """
        all_ok = True
        for sys_id, sys_name in systems.items():
            artifact = artifacts.get(sys_id)

            # --- Live fallback verification per system ---
            if artifact is None:
                artifact = self._live_verify(sys_id, sys_name)

            if artifact is None:
                diagnostic.entries.append(DiagnosticEntry(
                    system_id=sys_id,
                    system_name=sys_name,
                    passed=False,
                    detail=f"No completion artifact provided for {cluster_name} System {sys_id}",
                ))
                all_ok = False
                continue

            status = str(artifact.get("status", "")).lower()
            passed = status in {"passed", "pass", "ok", "completed", "success"}
            detail = artifact.get("detail", f"status={status}")

            diagnostic.entries.append(DiagnosticEntry(
                system_id=sys_id,
                system_name=sys_name,
                passed=passed,
                detail=str(detail)[:200],
            ))

            if not passed:
                all_ok = False

        return all_ok

    def _live_verify(
        self,
        sys_id: int,
        sys_name: str,
    ) -> Optional[Dict[str, Any]]:
        """Run live fallback verification for a system when no artifact exists.

        Returns a dict with at least {status, detail} or None if the
        system does not support live verification.
        """
        try:
            # System 4 — Performance
            if sys_id == 4:
                result = analyse_performance_patterns(root=self._workspace_root)
                return {"status": "passed" if result.passed else "failed", "detail": result.to_log_block()}

            # System 5 — Analytics Intelligence (no live scan available)
            if sys_id == 5:
                return None

            # System 8 — Security Layer (no live scan without input)
            if sys_id == 8:
                return None

            # System 10 — Deployment (status check)
            if sys_id == 10:
                result = self._deployment.status()
                return {"status": "passed" if result.health_check_passed else "failed", "detail": result.to_log_block()}

            # System 16 — Brand Consistency
            if sys_id == 16:
                live_result = verify_brand_consistency(root=self._workspace_root)
                return {"status": "passed" if live_result.passed else "failed", "detail": live_result.to_log_block()}

            # System 17 — Accessibility + UI Synergy
            if sys_id == 17:
                a11y = verify_wcag_aaa(root=self._workspace_root)
                ui = verify_ui_synergy(root=self._workspace_root)
                both_passed = a11y.passed and ui["passed"]
                return {
                    "status": "passed" if both_passed else "failed",
                    "detail": f"WCAG: {'PASS' if a11y.passed else 'FAIL'}, UI Synergy: {'PASS' if ui['passed'] else 'FAIL'}",
                }

            # System 18 — Monitoring
            if sys_id == 18:
                result = self._monitoring.monitor()
                return {"status": "passed" if result.all_healthy else "failed", "detail": result.to_log_block()}

            # System 19 — Cost Governance (no live scan without data)
            if sys_id == 19:
                return None

        except Exception as exc:
            self._logger.error("Live verify System %d failed: %s", sys_id, exc)
            return {"status": "failed", "detail": f"Live verify error: {exc}"}

        return None

    # ------------------------------------------------------------------
    # Internal — task-type-specific enforcement
    # ------------------------------------------------------------------

    def _apply_task_type_rules(
        self,
        *,
        task_type: TaskType,
        code_delta: str,
        diagnostic: CompletionDiagnostic,
    ) -> bool:
        """Dispatch task-type-specific validation rules.

        For ``UI_COMPONENT``, a mandatory blocking call to
        ``enforce_spacing_scale`` validates all spacing metrics against
        the strict 8px grid.
        """
        if task_type == TaskType.UI_COMPONENT:
            return self._enforce_ui_component_rules(code_delta, diagnostic)

        # Non-UI task types pass the task-specific gate by default.
        # Additional task-type rules can be added here as the platform
        # matures (e.g. API_ROUTE → OpenAPI schema check).
        return True

    def _enforce_ui_component_rules(
        self,
        code_delta: str,
        diagnostic: CompletionDiagnostic,
    ) -> bool:
        """Mandatory, blocking 8px grid enforcement for UI components.

        Calls ``brand_consistency.enforce_spacing_scale`` and records
        every violation in the diagnostic log.
        """
        spacing_ok, violations = enforce_spacing_scale(code_delta)
        diagnostic.spacing_violations = violations

        if not spacing_ok:
            diagnostic.entries.append(DiagnosticEntry(
                system_id=16,
                system_name="BrandConsistencyEngine (8px grid)",
                passed=False,
                detail=(
                    f"enforce_spacing_scale FAILED with {len(violations)} violation(s). "
                    f"All spacing must conform to the 4px/8px grid system."
                ),
            ))
            return False

        diagnostic.entries.append(DiagnosticEntry(
            system_id=16,
            system_name="BrandConsistencyEngine (8px grid)",
            passed=True,
            detail="enforce_spacing_scale PASSED — all spacing values are grid-compliant.",
        ))
        return True


# ---------------------------------------------------------------------------
# Registry introspection utilities
# ---------------------------------------------------------------------------

def get_system_map() -> Dict[int, str]:
    """Return a unified map of all 21 systems."""
    combined: Dict[int, str] = {}
    combined.update(COGNITIVE_SYSTEMS)
    combined.update(GROWTH_SYSTEMS)
    combined.update(POLISH_SYSTEMS)
    combined.update(OPERATIONAL_SYSTEMS)
    combined.update(ORCHESTRATOR_SYSTEMS)
    return dict(sorted(combined.items()))


def get_subagent_count() -> int:
    """Return total number of registered sub-agents."""
    return len(COMPLETE_SUBAGENT_REGISTRY)


def get_subagents_by_system(system_id: int) -> List[str]:
    """Return sub-agent names for a given system ID."""
    return [
        name for name, info in COMPLETE_SUBAGENT_REGISTRY.items()
        if info["system_id"] == system_id
    ]


def print_system_summary() -> None:
    """Print a summary of all 21 systems and their sub-agents."""
    system_map = get_system_map()
    print(f"\n{'='*60}")
    print(f"AMC 21-SYSTEM MESH — {get_subagent_count()} Sub-Agents")
    print(f"{'='*60}")
    for sys_id, sys_name in system_map.items():
        agents = get_subagents_by_system(sys_id)
        print(f"\n  System {sys_id:2d}: {sys_name}")
        for agent in agents:
            print(f"    → {agent}")
    print(f"\n{'='*60}\n")


def _load_completion_artifacts(path: Optional[str]) -> Optional[Dict[int, Dict[str, Any]]]:
    """Load completion artifacts from a JSON file keyed by system id."""
    if not path:
        return None

    artifact_path = Path(path).expanduser().resolve()
    raw = json.loads(artifact_path.read_text(encoding="utf-8"))
    if not isinstance(raw, dict):
        raise SystemExit(f"Artifact JSON must be an object keyed by system id: {artifact_path}")

    normalized: Dict[int, Dict[str, Any]] = {}
    for key, value in raw.items():
        if not isinstance(value, dict):
            raise SystemExit(f"Artifact entry for system {key!r} must be an object")
        normalized[int(key)] = value
    return normalized


def _delegate_to_langchain(langchain_args: List[str]) -> int:
    """Delegate standalone orchestration to AMC_LangChain.py.

    Single-source contract: every prompt is enforced in AMC_LangChain.run_amc_task()
    to route through the full 21-system orchestrator mesh.
    """
    from AMC_LangChain import main as langchain_main

    original_argv = sys.argv[:]
    try:
        sys.argv = ["AMC_LangChain.py", *langchain_args]
        langchain_main()
    finally:
        sys.argv = original_argv

    return 0


def _run_validation(args: argparse.Namespace) -> int:
    """Execute the System 21 completion gate from the CLI."""
    code_path = Path(args.code_file).expanduser().resolve()
    if not code_path.is_file():
        raise SystemExit(f"Code file does not exist: {code_path}")

    workspace_root = (
        str(Path(args.workspace_root).expanduser().resolve())
        if args.workspace_root
        else str(code_path.parent)
    )
    artifacts = _load_completion_artifacts(args.artifacts_json)
    code_delta = code_path.read_text(encoding="utf-8")

    orchestrator = FinalPolishOrchestrator(workspace_root=workspace_root)
    passed, diagnostic = orchestrator.validate_completion(
        task_type=TaskType(args.task_type),
        code_delta=code_delta,
        system_artifacts=artifacts,
    )
    print(diagnostic.to_log_block())
    return 0 if passed else 1


def _build_cli() -> argparse.ArgumentParser:
    """Build the canonical CLI for the AMC subsystem orchestrator."""
    parser = argparse.ArgumentParser(
        description=(
            "AMC subsystem orchestrator entrypoint. "
            "Use 'summary' for the 21-system registry, 'validate' for the "
            "System 21 completion gate, or pass a workspace path to delegate "
            "standalone orchestration to AMC_LangChain.py."
        ),
    )
    subparsers = parser.add_subparsers(dest="command")

    subparsers.add_parser("summary", help="Print the registered 21-system mesh summary.")

    validate_parser = subparsers.add_parser(
        "validate",
        help="Run FinalPolishOrchestrator validation against a source or diff file.",
    )
    validate_parser.add_argument(
        "--task-type",
        choices=[task_type.value for task_type in TaskType],
        default=TaskType.GENERAL.value,
        help="Task classification used for task-specific enforcement.",
    )
    validate_parser.add_argument(
        "--code-file",
        required=True,
        help="Path to the source file or diff text to validate.",
    )
    validate_parser.add_argument(
        "--artifacts-json",
        help="Optional JSON file containing completion artifacts keyed by system id.",
    )
    validate_parser.add_argument(
        "--workspace-root",
        help="Optional workspace root used for live verification fallbacks.",
    )

    langchain_parser = subparsers.add_parser(
        "langchain",
        help="Delegate standalone runtime orchestration to AMC_LangChain.py.",
    )
    langchain_parser.add_argument(
        "langchain_args",
        nargs=argparse.REMAINDER,
        help="Arguments forwarded directly to AMC_LangChain.py.",
    )

    return parser


def run_cli(argv: Optional[List[str]] = None) -> int:
    """Run the main.py command-line interface."""
    raw_args = list(sys.argv[1:] if argv is None else argv)
    known_commands = {"summary", "validate", "langchain", "-h", "--help"}
    cli_args = raw_args if not raw_args or raw_args[0] in known_commands else ["langchain", *raw_args]

    parser = _build_cli()
    args = parser.parse_args(cli_args)

    if args.command == "summary":
        print_system_summary()
        return 0
    if args.command == "validate":
        return _run_validation(args)
    if args.command == "langchain":
        return _delegate_to_langchain(args.langchain_args)

    parser.print_help()
    return 0


if __name__ == "__main__":
    raise SystemExit(run_cli())
