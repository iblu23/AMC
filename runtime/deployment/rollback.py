"""
runtime/deployment/rollback.py
Automatic rollback system.

System 19: Deployment Intelligence
"""

from __future__ import annotations

from dataclasses import dataclass, field
from typing import Any, Dict, List, Optional

from runtime.interfaces import Result


@dataclass
class RollbackTrigger:
    """Rollback trigger configuration."""

    metric_name: str
    threshold: float
    comparison: str  # greater_than, less_than, equals
    duration_minutes: int


@dataclass
class RollbackResult:
    """Rollback operation result."""

    success: bool
    previous_version: str
    rollback_duration_seconds: float
    verification_passed: bool
    issues: List[str] = field(default_factory=list)


class RollbackManager:
    """
    Automatic rollback system.

    Manages:
    - Rollback triggers and conditions
    - Version rollback execution
    - Rollback verification
    - Rollback history
    """

    def __init__(self) -> None:
        self._triggers: Dict[str, List[RollbackTrigger]] = {}
        self._rollback_history: List[Dict[str, Any]] = []

    def configure_triggers(
        self,
        release_id: str,
        triggers: List[Dict[str, Any]],
    ) -> Result[bool, Exception]:
        """Configure automatic rollback triggers for a release."""
        try:
            trigger_objects = [
                RollbackTrigger(
                    metric_name=t.get("metric_name", ""),
                    threshold=t.get("threshold", 0),
                    comparison=t.get("comparison", "greater_than"),
                    duration_minutes=t.get("duration_minutes", 5),
                )
                for t in triggers
            ]

            self._triggers[release_id] = trigger_objects

            return Result.ok(True)

        except Exception as e:
            return Result.err(e)

    def check_triggers(
        self,
        release_id: str,
        metrics: Dict[str, float],
    ) -> Result[bool, Exception]:
        """
        Check if rollback triggers are activated.

        Returns True if rollback should be initiated.
        """
        try:
            triggers = self._triggers.get(release_id, [])

            for trigger in triggers:
                current_value = metrics.get(trigger.metric_name)
                if current_value is None:
                    continue

                triggered = False

                if trigger.comparison == "greater_than":
                    triggered = current_value > trigger.threshold
                elif trigger.comparison == "less_than":
                    triggered = current_value < trigger.threshold
                elif trigger.comparison == "equals":
                    triggered = current_value == trigger.threshold

                if triggered:
                    return Result.ok(True)

            return Result.ok(False)

        except Exception as e:
            return Result.err(e)

    def execute_rollback(
        self,
        release_id: str,
        previous_version: str,
        verification_checks: Optional[List[str]] = None,
    ) -> Result[RollbackResult, Exception]:
        """
        Execute rollback to previous version.

        Args:
            release_id: Current release to rollback
            previous_version: Version to rollback to
            verification_checks: List of health checks to run post-rollback
        """
        try:
            import time

            start_time = time.time()
            issues = []

            # Simulate rollback execution
            rollback_duration = time.time() - start_time

            # Verify rollback
            verification_passed = True
            if verification_checks:
                for check in verification_checks:
                    # Simulate check
                    if "fail" in check.lower():
                        verification_passed = False
                        issues.append(f"Verification check failed: {check}")

            result = RollbackResult(
                success=True,
                previous_version=previous_version,
                rollback_duration_seconds=rollback_duration,
                verification_passed=verification_passed,
                issues=issues,
            )

            # Record in history
            self._rollback_history.append({
                "release_id": release_id,
                "rolled_to_version": previous_version,
                "timestamp": time.time(),
                "success": result.success,
                "verification_passed": verification_passed,
            })

            return Result.ok(result)

        except Exception as e:
            return Result.err(e)

    def get_rollback_history(
        self,
        release_id: Optional[str] = None,
        limit: int = 10,
    ) -> List[Dict[str, Any]]:
        """Get rollback history, optionally filtered by release."""
        history = self._rollback_history

        if release_id:
            history = [h for h in history if h["release_id"] == release_id]

        # Sort by timestamp desc
        history.sort(key=lambda h: h["timestamp"], reverse=True)

        return history[:limit]

    def estimate_rollback_impact(
        self,
        current_version: str,
        previous_version: str,
    ) -> Result[Dict[str, Any], Exception]:
        """Estimate impact of a rollback."""
        try:
            # Simulate impact analysis
            impact = {
                "downtime_seconds_estimate": 30,
                "affected_users_estimate": 0,
                "data_loss_risk": "low",
                "recommendation": "Safe to rollback - minimal impact",
            }

            return Result.ok(impact)

        except Exception as e:
            return Result.err(e)

    def should_auto_rollback(
        self,
        release_id: str,
        metrics: Dict[str, Any],
    ) -> Result[Dict[str, Any], Exception]:
        """
        Comprehensive auto-rollback decision.

        Returns: {should_rollback: bool, reason: str, confidence: float}
        """
        try:
            trigger_check = self.check_triggers(release_id, metrics)
            if trigger_check.error:
                return Result.err(trigger_check.error)

            if trigger_check.value:
                return Result.ok({
                    "should_rollback": True,
                    "reason": "Rollback triggers activated",
                    "confidence": 0.9,
                })

            # Additional heuristics
            error_rate = metrics.get("error_rate", 0)
            if error_rate > 5:
                return Result.ok({
                    "should_rollback": True,
                    "reason": f"Error rate critical: {error_rate}%",
                    "confidence": 0.95,
                })

            availability = metrics.get("availability", 100)
            if availability < 95:
                return Result.ok({
                    "should_rollback": True,
                    "reason": f"Availability dropped to {availability}%",
                    "confidence": 0.85,
                })

            return Result.ok({
                "should_rollback": False,
                "reason": "All metrics within acceptable range",
                "confidence": 0.8,
            })

        except Exception as e:
            return Result.err(e)
