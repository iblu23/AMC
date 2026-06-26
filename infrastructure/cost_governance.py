"""
infrastructure/cost_governance.py
System 19 — Resource Usage Tracking & Budget Enforcement

Provides resource consumption tracking, budget threshold enforcement,
cost optimization suggestions, and usage trend forecasting.

Sub-agents:
  • ResourceUsageTracker  — Track resource consumption across services
  • BudgetEnforcer        — Enforce budget thresholds and alerts
  • CostOptimizer         — Generate cost reduction suggestions
  • UsageForecaster       — Forecast usage trends and budget impact
"""

from __future__ import annotations

import logging
import time
from dataclasses import dataclass, field
from typing import Any, Dict, List, Optional

from core.utils import _get_correlation_id, _iso_now, logger


_COST_GOVERNANCE_SUB_AGENTS: List[str] = [
    "ResourceUsageTracker",
    "BudgetEnforcer",
    "CostOptimizer",
    "UsageForecaster",
]

SUB_AGENT_CAPABILITIES: Dict[str, Dict[str, Any]] = {
    "ResourceUsageTracker": {
        "description": "Track resource consumption across all services and providers",
    },
    "BudgetEnforcer": {
        "description": "Enforce budget thresholds with automatic alerting",
    },
    "CostOptimizer": {
        "description": "Generate actionable cost reduction suggestions",
    },
    "UsageForecaster": {
        "description": "Forecast usage trends and project budget impact",
    },
}


@dataclass
class ResourceUsage:
    """Usage record for a single resource."""

    resource: str
    current_usage: float
    unit: str = ""
    cost_usd: float = 0.0
    budget_usd: float = 0.0

    @property
    def budget_pct(self) -> float:
        if self.budget_usd == 0:
            return 0.0
        return self.cost_usd / self.budget_usd

    def to_dict(self) -> Dict[str, Any]:
        return {
            "resource": self.resource,
            "current_usage": round(self.current_usage, 4),
            "unit": self.unit,
            "cost_usd": round(self.cost_usd, 4),
            "budget_usd": round(self.budget_usd, 4),
            "budget_pct": round(self.budget_pct, 4),
        }


@dataclass
class CostOptimization:
    """A cost optimization recommendation."""

    resource: str
    recommendation: str
    estimated_savings_usd: float = 0.0
    effort: str = "low"

    def to_dict(self) -> Dict[str, Any]:
        return {
            "resource": self.resource,
            "recommendation": self.recommendation,
            "estimated_savings_usd": round(self.estimated_savings_usd, 4),
            "effort": self.effort,
        }


@dataclass
class UsageForecast:
    """A usage trend forecast."""

    resource: str
    current_monthly: float
    projected_monthly: float
    growth_rate_pct: float
    budget_runway_months: float

    def to_dict(self) -> Dict[str, Any]:
        return {
            "resource": self.resource,
            "current_monthly": round(self.current_monthly, 4),
            "projected_monthly": round(self.projected_monthly, 4),
            "growth_rate_pct": round(self.growth_rate_pct, 2),
            "budget_runway_months": round(self.budget_runway_months, 1),
        }


@dataclass
class CostGovernanceResult:
    """Complete System 19 cost governance output."""

    total_cost_usd: float = 0.0
    total_budget_usd: float = 0.0
    within_budget: bool = True
    resources: List[ResourceUsage] = field(default_factory=list)
    optimizations: List[CostOptimization] = field(default_factory=list)
    forecasts: List[UsageForecast] = field(default_factory=list)
    alerts: List[str] = field(default_factory=list)
    timestamp: str = ""

    def to_dict(self) -> Dict[str, Any]:
        return {
            "total_cost_usd": round(self.total_cost_usd, 4),
            "total_budget_usd": round(self.total_budget_usd, 4),
            "within_budget": self.within_budget,
            "resources": [r.to_dict() for r in self.resources],
            "optimizations": [o.to_dict() for o in self.optimizations],
            "forecasts": [f.to_dict() for f in self.forecasts],
            "alerts": self.alerts,
            "timestamp": self.timestamp,
        }

    def to_log_block(self) -> str:
        status = "OK" if self.within_budget else "OVER BUDGET"
        lines = [
            f"System 19 (Cost Governance):  {status}",
            f"  Total cost:    ${self.total_cost_usd:.2f} / ${self.total_budget_usd:.2f}",
            f"  Resources:     {len(self.resources)}",
            f"  Optimizations: {len(self.optimizations)}",
            f"  Alerts:        {len(self.alerts)}",
        ]
        return "\n".join(lines)


class CostGovernanceEngine:
    """System 19 — Resource Usage Tracking & Budget Enforcement.

    Tracks costs, enforces budgets, generates optimization
    suggestions, and forecasts usage trends.
    """

    def __init__(self) -> None:
        self._logger = logging.getLogger("infrastructure.CostGovernanceEngine")

    def track_usage(
        self,
        resources: List[Dict[str, Any]],
    ) -> List[ResourceUsage]:
        """Track resource usage from provider data."""
        records: List[ResourceUsage] = []
        for r in resources:
            records.append(
                ResourceUsage(
                    resource=r.get("resource", ""),
                    current_usage=r.get("usage", 0.0),
                    unit=r.get("unit", ""),
                    cost_usd=r.get("cost_usd", 0.0),
                    budget_usd=r.get("budget_usd", 0.0),
                )
            )
        return records

    def check_budgets(
        self,
        resources: List[ResourceUsage],
    ) -> List[str]:
        """Check budget thresholds and generate alerts."""
        alerts: List[str] = []
        within = True
        for r in resources:
            pct = r.budget_pct
            if pct >= 1.0:
                alerts.append(
                    f"CRITICAL: {r.resource} at {pct * 100:.0f}% of budget"
                )
                within = False
            elif pct >= 0.8:
                alerts.append(
                    f"WARNING: {r.resource} at {pct * 100:.0f}% of budget"
                )
            else:
                alerts.append(
                    f"INFO: {r.resource} at {pct * 100:.0f}% of budget"
                )
        return alerts

    def suggest_optimizations(
        self,
        resources: List[ResourceUsage],
    ) -> List[CostOptimization]:
        """Generate cost optimization suggestions."""
        optimizations: List[CostOptimization] = []
        for r in resources:
            if r.budget_pct >= 0.7:
                optimizations.append(
                    CostOptimization(
                        resource=r.resource,
                        recommendation=f"Review {r.resource} usage — approaching budget limit",
                        estimated_savings_usd=round(r.cost_usd * 0.15, 4),
                        effort="medium",
                    )
                )
        return optimizations

    def audit(
        self,
        resources: Optional[List[Dict[str, Any]]] = None,
    ) -> CostGovernanceResult:
        """Full System 19 cost governance audit."""
        cid = _get_correlation_id()
        self._logger.info("[%s] Cost governance audit", cid)

        usage = self.track_usage(resources or [])
        within = True
        alerts = self.check_budgets(usage)
        optimizations = self.suggest_optimizations(usage)

        total_cost = sum(r.cost_usd for r in usage)
        total_budget = sum(r.budget_usd for r in usage)
        within = total_cost <= total_budget if total_budget > 0 else True

        return CostGovernanceResult(
            total_cost_usd=total_cost,
            total_budget_usd=total_budget,
            within_budget=within,
            resources=usage,
            optimizations=optimizations,
            forecasts=[],
            alerts=alerts,
            timestamp=_iso_now(),
        )
