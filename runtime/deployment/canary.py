"""
runtime/deployment/canary.py
Canary deployment system.

System 19: Deployment Intelligence
"""

from __future__ import annotations

from dataclasses import dataclass, field
from typing import Any, Dict, List, Optional

from runtime.interfaces import Result


@dataclass
class CanaryConfig:
    """Canary deployment configuration."""

    initial_percentage: float = 5.0
    increment_percentage: float = 25.0
    error_threshold: float = 1.0  # Error rate % to halt
    latency_threshold_ms: float = 500  # Latency threshold
    evaluation_window_minutes: int = 10


@dataclass
class CanaryStatus:
    """Canary deployment status."""

    canary_id: str
    release_id: str
    current_percentage: float
    stage: str  # init, ramping, monitoring, completed, rolled_back
    metrics: Dict[str, Any] = field(default_factory=dict)
    issues: List[str] = field(default_factory=list)


class CanaryDeployer:
    """
    Canary deployment system for gradual rollouts.

    Manages:
    - Traffic splitting
    - Health monitoring
    - Automatic rollback triggers
    - Gradual rollout progression
    """

    def __init__(self) -> None:
        self._canaries: Dict[str, CanaryStatus] = {}

    def start_canary(
        self,
        release_id: str,
        config: Optional[CanaryConfig] = None,
    ) -> Result[CanaryStatus, Exception]:
        """Start a canary deployment."""
        try:
            cfg = config or CanaryConfig()

            canary_id = f"canary-{release_id}"

            status = CanaryStatus(
                canary_id=canary_id,
                release_id=release_id,
                current_percentage=cfg.initial_percentage,
                stage="init",
                metrics={
                    "errors": 0,
                    "requests": 0,
                    "avg_latency_ms": 0,
                },
            )

            self._canaries[canary_id] = status

            return Result.ok(status)

        except Exception as e:
            return Result.err(e)

    def evaluate_metrics(
        self,
        canary_id: str,
        metrics: Dict[str, Any],
    ) -> Result[Dict[str, Any], Exception]:
        """
        Evaluate canary metrics and recommend action.

        Returns: {action: continue|pause|rollback, reason: str}
        """
        try:
            canary = self._canaries.get(canary_id)
            if not canary:
                return Result.err(ValueError(f"Canary not found: {canary_id}"))

            config = CanaryConfig()  # Use default config

            issues = []
            action = "continue"

            # Check error rate
            errors = metrics.get("errors", 0)
            requests = metrics.get("requests", 1)
            error_rate = (errors / requests) * 100 if requests > 0 else 0

            if error_rate > config.error_threshold:
                issues.append(
                    f"Error rate {error_rate:.2f}% exceeds threshold {config.error_threshold}%"
                )
                action = "rollback"

            # Check latency
            avg_latency = metrics.get("avg_latency_ms", 0)
            if avg_latency > config.latency_threshold_ms:
                issues.append(
                    f"Latency {avg_latency:.0f}ms exceeds threshold {config.latency_threshold_ms}ms"
                )
                if action != "rollback":
                    action = "pause"

            # Check for other anomalies
            p99_latency = metrics.get("p99_latency_ms", 0)
            if p99_latency > config.latency_threshold_ms * 3:
                issues.append(f"P99 latency spike: {p99_latency:.0f}ms")

            canary.metrics.update(metrics)
            canary.issues = issues

            return Result.ok({
                "action": action,
                "reason": "; ".join(issues) if issues else "Metrics healthy",
                "error_rate": round(error_rate, 2),
                "avg_latency_ms": round(avg_latency, 2),
            })

        except Exception as e:
            return Result.err(e)

    def promote_canary(
        self,
        canary_id: str,
        new_percentage: Optional[float] = None,
    ) -> Result[CanaryStatus, Exception]:
        """Promote canary to higher traffic percentage."""
        try:
            canary = self._canaries.get(canary_id)
            if not canary:
                return Result.err(ValueError(f"Canary not found: {canary_id}"))

            config = CanaryConfig()

            if new_percentage is None:
                new_percentage = min(
                    canary.current_percentage + config.increment_percentage,
                    100.0,
                )

            canary.current_percentage = new_percentage

            if new_percentage >= 100:
                canary.stage = "completed"
            else:
                canary.stage = "ramping"

            return Result.ok(canary)

        except Exception as e:
            return Result.err(e)

    def rollback_canary(
        self,
        canary_id: str,
        reason: str,
    ) -> Result[bool, Exception]:
        """Rollback canary deployment."""
        try:
            canary = self._canaries.get(canary_id)
            if not canary:
                return Result.err(ValueError(f"Canary not found: {canary_id}"))

            canary.stage = "rolled_back"
            canary.issues.append(f"Rolled back: {reason}")
            canary.current_percentage = 0

            return Result.ok(True)

        except Exception as e:
            return Result.err(e)

    def get_canary(self, canary_id: str) -> Optional[CanaryStatus]:
        """Get canary status by ID."""
        return self._canaries.get(canary_id)

    def get_traffic_split(self, canary_id: str) -> Result[Dict[str, float], Exception]:
        """Get traffic split between canary and stable."""
        try:
            canary = self._canaries.get(canary_id)
            if not canary:
                return Result.err(ValueError(f"Canary not found: {canary_id}"))

            return Result.ok({
                "canary_percentage": canary.current_percentage,
                "stable_percentage": 100 - canary.current_percentage,
            })

        except Exception as e:
            return Result.err(e)
