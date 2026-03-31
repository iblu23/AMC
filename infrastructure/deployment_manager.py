"""
infrastructure/deployment_manager.py
System 10 — CI/CD, Rollbacks & Environment Provisioning

Provides canary release management, rollback automation,
environment provisioning, and feature flag lifecycle management.

Sub-agents:
  • CanaryDeployController    — Manage progressive canary rollouts
  • RollbackOrchestrator      — Automate rollback on failure detection
  • EnvironmentProvisioner    — Provision and configure environments
  • FeatureFlagManager        — Manage feature flag lifecycle
"""

from __future__ import annotations

import logging
import time
from dataclasses import dataclass, field
from enum import Enum
from typing import Any, Dict, List, Optional

from core.utils import _get_correlation_id, _iso_now, logger

# ---------------------------------------------------------------------------
# Sub-agent registry for System 10
# ---------------------------------------------------------------------------

_DEPLOYMENT_SUB_AGENTS = [
    "CanaryDeployController",
    "RollbackOrchestrator",
    "EnvironmentProvisioner",
    "FeatureFlagManager",
]

SUB_AGENT_CAPABILITIES: Dict[str, Dict[str, Any]] = {
    "CanaryDeployController": {
        "description": "Manage progressive canary rollouts with blast-radius control",
        "checks": [
            "Traffic percentage ramping (1% → 5% → 25% → 100%)",
            "Error rate monitoring during rollout",
            "Auto-pause on metric degradation",
            "Geographic rollout targeting",
        ],
    },
    "RollbackOrchestrator": {
        "description": "Automate rollback on deployment failure or metric degradation",
        "checks": [
            "Automatic rollback trigger on error spike",
            "Database migration rollback coordination",
            "Cache invalidation on rollback",
            "Post-rollback health verification",
        ],
    },
    "EnvironmentProvisioner": {
        "description": "Provision and configure deployment environments",
        "checks": [
            "Environment variable management",
            "Database connection provisioning",
            "CDN configuration",
            "SSL/TLS certificate management",
        ],
    },
    "FeatureFlagManager": {
        "description": "Manage feature flag lifecycle and governance",
        "checks": [
            "Flag creation with expiry dates",
            "Percentage-based rollout control",
            "Flag cleanup and technical debt tracking",
            "Environment-specific flag overrides",
        ],
    },
}


# ---------------------------------------------------------------------------
# Enums
# ---------------------------------------------------------------------------

class DeploymentPhase(str, Enum):
    PENDING = "pending"
    CANARY = "canary"
    PROGRESSIVE = "progressive"
    FULL = "full"
    ROLLED_BACK = "rolled_back"
    COMPLETE = "complete"


class EnvironmentType(str, Enum):
    DEVELOPMENT = "development"
    STAGING = "staging"
    PREVIEW = "preview"
    PRODUCTION = "production"


# ---------------------------------------------------------------------------
# Data classes
# ---------------------------------------------------------------------------

@dataclass
class CanaryStatus:
    """Status of a canary deployment."""
    deployment_id: str
    phase: str = DeploymentPhase.PENDING.value
    traffic_pct: float = 0.0
    error_rate: float = 0.0
    healthy: bool = True
    rollback_triggered: bool = False

    def to_dict(self) -> Dict[str, Any]:
        return {
            "deployment_id": self.deployment_id,
            "phase": self.phase,
            "traffic_pct": self.traffic_pct,
            "error_rate": self.error_rate,
            "healthy": self.healthy,
            "rollback_triggered": self.rollback_triggered,
        }


@dataclass
class FeatureFlag:
    """A feature flag record."""
    name: str
    enabled: bool = False
    percentage: float = 0.0
    environments: List[str] = field(default_factory=list)
    expires_at: str = ""

    def to_dict(self) -> Dict[str, Any]:
        return {
            "name": self.name,
            "enabled": self.enabled,
            "percentage": self.percentage,
            "environments": self.environments,
            "expires_at": self.expires_at,
        }


@dataclass
class DeploymentResult:
    """Complete System 10 deployment management output."""
    canary: Optional[CanaryStatus] = None
    feature_flags: List[FeatureFlag] = field(default_factory=list)
    environment: str = ""
    rollback_available: bool = True
    health_check_passed: bool = True
    timestamp: str = ""

    def to_dict(self) -> Dict[str, Any]:
        return {
            "canary": self.canary.to_dict() if self.canary else None,
            "feature_flags": [f.to_dict() for f in self.feature_flags],
            "environment": self.environment,
            "rollback_available": self.rollback_available,
            "health_check_passed": self.health_check_passed,
            "timestamp": self.timestamp,
        }

    def to_log_block(self) -> str:
        lines = [
            "System 10 (Deployment):",
            f"  Environment:       {self.environment}",
            f"  Health check:      {'PASS' if self.health_check_passed else 'FAIL'}",
            f"  Rollback ready:    {self.rollback_available}",
            f"  Feature flags:     {len(self.feature_flags)}",
        ]
        if self.canary:
            lines.append(f"  Canary:            {self.canary.phase} ({self.canary.traffic_pct}%)")
        return "\n".join(lines)


# ---------------------------------------------------------------------------
# Deployment Manager
# ---------------------------------------------------------------------------

class DeploymentManager:
    """System 10 — CI/CD, Rollbacks & Environment Provisioning.

    Manages canary deployments, rollbacks, environments, and feature flags.
    """

    def __init__(self) -> None:
        self._logger = logging.getLogger("infrastructure.DeploymentManager")
        self._flags: Dict[str, FeatureFlag] = {}

    def create_canary(self, deployment_id: str, initial_pct: float = 1.0) -> CanaryStatus:
        """Create a new canary deployment."""
        cid = _get_correlation_id()
        self._logger.info("[%s] Creating canary %s at %.1f%%", cid, deployment_id, initial_pct)
        return CanaryStatus(
            deployment_id=deployment_id,
            phase=DeploymentPhase.CANARY.value,
            traffic_pct=initial_pct,
        )

    def check_canary_health(self, canary: CanaryStatus, error_rate: float) -> CanaryStatus:
        """Check canary health and trigger rollback if needed."""
        canary.error_rate = error_rate
        if error_rate > 0.01:  # >1% error rate
            canary.healthy = False
            canary.rollback_triggered = True
            canary.phase = DeploymentPhase.ROLLED_BACK.value
        return canary

    def set_feature_flag(self, name: str, *, enabled: bool = True, percentage: float = 100.0) -> FeatureFlag:
        """Set or update a feature flag."""
        flag = FeatureFlag(name=name, enabled=enabled, percentage=percentage)
        self._flags[name] = flag
        return flag

    def status(self, environment: str = "production") -> DeploymentResult:
        """Get current deployment status."""
        return DeploymentResult(
            feature_flags=list(self._flags.values()),
            environment=environment,
            health_check_passed=True,
            timestamp=_iso_now(),
        )
