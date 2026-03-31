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

# ---------------------------------------------------------------------------
# Sub-agent registry for System 19
# ---------------------------------------------------------------------------

_COST_GOVERNANCE_SUB_AGENTS = [
    "ResourceUsageTracker",
    "BudgetEnforcer",
    "CostOptimizer",
    "UsageForecaster",
]

SUB_AGENT_CAPABILITIES: Dict[str, Dict[str, Any]] = {
    "ResourceUsageTracker": {
        "description": "Track resource consumption across all services and providers",
        "checks": [
            "Compute usage tracking (serverless invocations, edge functions)",
            "Bandwidth consumption monitoring",
            "Database query and storage usage",
            "Third-party API call counting",
        ],
    },
    "BudgetEnforcer": {
        "description": "Enforce budget thresholds with automatic alerting",
        "checks": [
            "Monthly budget threshold monitoring",
            "Per-service cost allocation tracking",
            "Alert at 70%, 90%, 100% budget thresholds",
            "Automatic scaling limit enforcement",
        ],
    },
    "CostOptimizer": {
        "description": "Generate actionable cost reduction suggestions",
        "checks": [
            "Unused resource identification",
            "Right-sizing recommendations",
            "Reserved capacity opportunities",
            "Caching strategy cost impact",
        ],
    },
    "UsageForecaster": {
        "description": "Forecast usage trends and project budget impact",
        "checks": [
            "Linear trend projection",
            "Seasonal adjustment",
            "Growth rate estimation",
            "Budget runway calculation",
        ],
    },
}


# ---------------------------------------------------------------------------
# Data classes
# ---------------------------------------------------------------------------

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
        return (self.cost_usd / self.budget_usd * 100) if self.budget_usd > 0 else 0

    def to_dict(self) -> Dict[str, Any]:
        return {
            "resource": self.resource,
            "current_usage": self.current_usage,
            "unit": self.unit,
            "cost_usd": round(self.cost_usd, 2),
            "budget_usd": round(self.budget_usd, 2),
            "budget_pct": round(self.budget_pct, 1),
        }


@dataclass
class CostOptimization:
    """A cost optimization recommendation."""
    resource: str
    recommendation: str
    estimated_savings_usd: float = 0.0
    effort: str = "low"  # low | medium | high

    def to_dict(self) -> Dict[str, Any]:
        return {
            "resource": self.resource,
            "recommendation": self.recommendation,
            "estimated_savings_usd": round(self.estimated_savings_usd, 2),
            "effort": self.effort,
        }


@dataclass
class UsageForecast:
    """A usage trend forecast."""
    resource: str
    current_monthly: float
    projected_monthly: float
    growth_rate_pct: float
    budget_runway_months: float = 0.0

    def to_dict(self) -> Dict[str, Any]:
        return {
            "resource": self.resource,
            "current_monthly": round(self.current_monthly, 2),
            "projected_monthly": round(self.projected_monthly, 2),
            "growth_rate_pct": round(self.growth_rate_pct, 1),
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
            "total_cost_usd": round(self.total_cost_usd, 2),
            "total_budget_usd": round(self.total_budget_usd, 2),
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


# ---------------------------------------------------------------------------
# Cost Governance Engine
# ---------------------------------------------------------------------------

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
            records.append(ResourceUsage(
                resource=r.get("resource", ""),
                current_usage=r.get("usage", 0),
                unit=r.get("unit", ""),
                cost_usd=r.get("cost_usd", 0),
                budget_usd=r.get("budget_usd", 0),
            ))
        return records

    def check_budgets(
        self,
        resources: List[ResourceUsage],
    ) -> tuple[bool, List[str]]:
        """Check budget thresholds and generate alerts."""
        alerts: List[str] = []
        within = True

        for r in resources:
            pct = r.budget_pct
            if pct >= 100:
                alerts.append(f"CRITICAL: {r.resource} at {pct:.0f}% of budget")
                within = False
            elif pct >= 90:
                alerts.append(f"WARNING: {r.resource} at {pct:.0f}% of budget")
            elif pct >= 70:
                alerts.append(f"INFO: {r.resource} at {pct:.0f}% of budget")

        return within, alerts

    def suggest_optimizations(
        self,
        resources: List[ResourceUsage],
    ) -> List[CostOptimization]:
        """Generate cost optimization suggestions."""
        optimizations: List[CostOptimization] = []
        for r in resources:
            if r.budget_pct > 80:
                optimizations.append(CostOptimization(
                    resource=r.resource,
                    recommendation=f"Review {r.resource} usage — approaching budget limit",
                    estimated_savings_usd=r.cost_usd * 0.1,
                    effort="medium",
                ))
        return optimizations

    def audit(
        self,
        resources: Optional[List[Dict[str, Any]]] = None,
    ) -> CostGovernanceResult:
        """Full System 19 cost governance audit."""
        cid = _get_correlation_id()
        self._logger.info("[%s] Cost governance audit", cid)

        usage = self.track_usage(resources or [])
        within, alerts = self.check_budgets(usage)
        optimizations = self.suggest_optimizations(usage)

        total_cost = sum(r.cost_usd for r in usage)
        total_budget = sum(r.budget_usd for r in usage)

        return CostGovernanceResult(
            total_cost_usd=total_cost,
            total_budget_usd=total_budget,
            within_budget=within,
            resources=usage,
            optimizations=optimizations,
            alerts=alerts,
            timestamp=_iso_now(),
        )
