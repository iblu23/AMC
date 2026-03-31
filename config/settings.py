"""
config/settings.py
Global Settings & Feature Flags

Centralized configuration for all 21 systems in the AMC mesh.
Provides system-level toggles, thresholds, and runtime constants.
"""

from __future__ import annotations

from dataclasses import dataclass, field
from typing import Any, Dict, List


# ---------------------------------------------------------------------------
# System toggle flags
# ---------------------------------------------------------------------------

@dataclass
class SystemFlags:
    """Master feature flags for each numbered system."""
    system_1_agent_core: bool = True
    system_2_reasoning: bool = True
    system_3_memory: bool = True
    system_4_performance: bool = True
    system_5_analytics: bool = True
    system_7_reflection: bool = True
    system_8_security: bool = True
    system_9_seo: bool = True
    system_10_deployment: bool = True
    system_11_ux_polish: bool = True
    system_12_cro: bool = True
    system_13_eeat: bool = True
    system_14_structured_data: bool = True
    system_15_internal_linking: bool = True
    system_16_brand_consistency: bool = True
    system_17_accessibility: bool = True
    system_18_monitoring: bool = True
    system_19_cost_governance: bool = True
    system_20_trust_signals: bool = True
    system_21_final_polish: bool = True


# ---------------------------------------------------------------------------
# Performance thresholds
# ---------------------------------------------------------------------------

@dataclass
class PerformanceThresholds:
    """Core Web Vitals and performance targets."""
    lcp_target_ms: float = 1800.0
    inp_target_ms: float = 200.0
    cls_target: float = 0.1
    fcp_target_ms: float = 1000.0
    ttfb_target_ms: float = 600.0
    lighthouse_min_score: int = 90
    fps_target: int = 60
    max_bundle_size_kb: int = 250


# ---------------------------------------------------------------------------
# Security settings
# ---------------------------------------------------------------------------

@dataclass
class SecuritySettings:
    """Security layer configuration."""
    pii_redaction_enabled: bool = True
    waf_enabled: bool = True
    max_request_size_bytes: int = 10_485_760  # 10MB
    rate_limit_per_minute: int = 60
    csrf_enabled: bool = True
    content_security_policy: str = "default-src 'self'"
    sensitive_fields: List[str] = field(default_factory=lambda: [
        "password", "secret", "token", "api_key", "ssn", "pesel",
        "credit_card", "card_number",
    ])


# ---------------------------------------------------------------------------
# Orchestration settings
# ---------------------------------------------------------------------------

@dataclass
class OrchestrationSettings:
    """Agent orchestration runtime configuration."""
    max_concurrent_subagents: int = 4
    subagent_timeout_seconds: float = 30.0
    max_retries: int = 3
    retry_backoff_base: float = 1.0
    enable_parallel_execution: bool = True


# ---------------------------------------------------------------------------
# Complete system registry
# ---------------------------------------------------------------------------

SYSTEM_REGISTRY: Dict[int, Dict[str, Any]] = {
    1: {"name": "AgentCore", "module": "core.agent_core", "cluster": "cognitive"},
    2: {"name": "ReasoningEngine", "module": "core.reasoning_engine", "cluster": "cognitive"},
    3: {"name": "MemorySystem", "module": "core.memory_system", "cluster": "cognitive"},
    4: {"name": "PerformanceOptimizer", "module": "infrastructure.performance", "cluster": "operational"},
    5: {"name": "AnalyticsIntelligence", "module": "infrastructure.analytics_intel", "cluster": "operational"},
    7: {"name": "ReflectionModule", "module": "core.reflection_module", "cluster": "cognitive"},
    8: {"name": "SecurityLayer", "module": "infrastructure.security_layer", "cluster": "operational"},
    9: {"name": "SEOIntelligenceEngine", "module": "growth.seo_engine", "cluster": "growth"},
    10: {"name": "DeploymentManager", "module": "infrastructure.deployment_manager", "cluster": "operational"},
    11: {"name": "UXPolishEngine", "module": "polish.brand_consistency", "cluster": "polish"},
    12: {"name": "CROSystem", "module": "growth.cro_system", "cluster": "growth"},
    13: {"name": "EEATEngine", "module": "growth.cro_system", "cluster": "growth"},
    14: {"name": "StructuredDataEngine", "module": "growth.seo_engine", "cluster": "growth"},
    15: {"name": "InternalLinkingOptimizer", "module": "growth.seo_engine", "cluster": "growth"},
    16: {"name": "BrandConsistencyEngine", "module": "polish.brand_consistency", "cluster": "polish"},
    17: {"name": "AccessibilityEnforcementEngine", "module": "polish.accessibility", "cluster": "polish"},
    18: {"name": "MonitoringAlerts", "module": "infrastructure.monitoring_alerts", "cluster": "operational"},
    19: {"name": "CostGovernance", "module": "infrastructure.cost_governance", "cluster": "operational"},
    20: {"name": "ReputationTrustSignalEngine", "module": "growth.cro_system", "cluster": "growth"},
    21: {"name": "FinalPolishOrchestrator", "module": "main", "cluster": "polish"},
}


# ---------------------------------------------------------------------------
# Default settings instance
# ---------------------------------------------------------------------------

@dataclass
class AMCSettings:
    """Top-level settings container."""
    flags: SystemFlags = field(default_factory=SystemFlags)
    performance: PerformanceThresholds = field(default_factory=PerformanceThresholds)
    security: SecuritySettings = field(default_factory=SecuritySettings)
    orchestration: OrchestrationSettings = field(default_factory=OrchestrationSettings)
    system_registry: Dict[int, Dict[str, Any]] = field(default_factory=lambda: dict(SYSTEM_REGISTRY))


def get_default_settings() -> AMCSettings:
    """Return the default AMC settings instance."""
    return AMCSettings()
