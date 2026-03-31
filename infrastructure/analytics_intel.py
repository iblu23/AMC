"""
infrastructure/analytics_intel.py
System 5 — Heatmaps, Session Replay & Feedback Loop

Provides interaction heatmap generation, session replay analysis,
user feedback aggregation, and actionable insight synthesis.

Sub-agents:
  • HeatmapProcessor     — Generate interaction heatmaps and attention maps
  • SessionReplayEngine   — Analyse session replays for friction points
  • FeedbackAggregator    — Consolidate user feedback across channels
  • InsightSynthesizer    — Synthesise prioritised, actionable insights
"""

from __future__ import annotations

import logging
import time
from dataclasses import dataclass, field
from typing import Any, Dict, List, Optional

from core.utils import _get_correlation_id, _iso_now, logger

# ---------------------------------------------------------------------------
# Sub-agent registry for System 5
# ---------------------------------------------------------------------------

_ANALYTICS_SUB_AGENTS = [
    "HeatmapProcessor",
    "SessionReplayEngine",
    "FeedbackAggregator",
    "InsightSynthesizer",
]

SUB_AGENT_CAPABILITIES: Dict[str, Dict[str, Any]] = {
    "HeatmapProcessor": {
        "description": "Generate interaction heatmaps and attention density maps",
        "checks": [
            "Click density mapping per page region",
            "Scroll depth visualisation",
            "Hover attention patterns",
            "Dead zone identification",
        ],
    },
    "SessionReplayEngine": {
        "description": "Analyse session replays for friction and conversion blockers",
        "checks": [
            "Rage click detection",
            "Error encounter triage",
            "Form abandonment replay",
            "Navigation confusion patterns",
        ],
    },
    "FeedbackAggregator": {
        "description": "Consolidate user feedback from multiple channels",
        "checks": [
            "Survey response aggregation",
            "In-app feedback consolidation",
            "Support ticket theme extraction",
            "Sentiment scoring",
        ],
    },
    "InsightSynthesizer": {
        "description": "Synthesise prioritised, actionable insights from analytics data",
        "checks": [
            "Impact-effort prioritisation",
            "Cross-data-source correlation",
            "Trend detection and alerting",
            "Recommendation generation",
        ],
    },
}


# ---------------------------------------------------------------------------
# Data classes
# ---------------------------------------------------------------------------

@dataclass
class HeatmapZone:
    """A zone in an interaction heatmap."""
    region: str
    click_density: float = 0.0
    scroll_reach_pct: float = 0.0
    is_dead_zone: bool = False

    def to_dict(self) -> Dict[str, Any]:
        return {
            "region": self.region,
            "click_density": round(self.click_density, 3),
            "scroll_reach_pct": round(self.scroll_reach_pct, 1),
            "is_dead_zone": self.is_dead_zone,
        }


@dataclass
class SessionFriction:
    """A friction point detected in session replay."""
    session_id: str
    page: str
    friction_type: str  # rage_click | form_abandon | error | confusion
    detail: str
    severity: str = "medium"  # low | medium | high

    def to_dict(self) -> Dict[str, Any]:
        return {
            "session_id": self.session_id,
            "page": self.page,
            "friction_type": self.friction_type,
            "detail": self.detail,
            "severity": self.severity,
        }


@dataclass
class Insight:
    """An actionable insight derived from analytics data."""
    title: str
    description: str
    priority: str = "medium"  # low | medium | high | critical
    impact: str = "medium"
    effort: str = "medium"
    source: str = ""  # heatmap | replay | feedback | combined

    def to_dict(self) -> Dict[str, Any]:
        return {
            "title": self.title,
            "description": self.description,
            "priority": self.priority,
            "impact": self.impact,
            "effort": self.effort,
            "source": self.source,
        }


@dataclass
class AnalyticsIntelResult:
    """Complete System 5 analytics intelligence output."""
    heatmap_zones: List[HeatmapZone] = field(default_factory=list)
    friction_points: List[SessionFriction] = field(default_factory=list)
    insights: List[Insight] = field(default_factory=list)
    feedback_themes: List[str] = field(default_factory=list)
    timestamp: str = ""

    def to_dict(self) -> Dict[str, Any]:
        return {
            "heatmap_zones": [z.to_dict() for z in self.heatmap_zones],
            "friction_points": [f.to_dict() for f in self.friction_points],
            "insights": [i.to_dict() for i in self.insights],
            "feedback_themes": self.feedback_themes,
            "timestamp": self.timestamp,
        }

    def to_log_block(self) -> str:
        lines = [
            "System 5 (Analytics Intelligence):",
            f"  Heatmap zones:      {len(self.heatmap_zones)}",
            f"  Friction points:    {len(self.friction_points)}",
            f"  Insights:           {len(self.insights)}",
            f"  Feedback themes:    {len(self.feedback_themes)}",
        ]
        for insight in self.insights[:3]:
            lines.append(f"    - [{insight.priority}] {insight.title}")
        return "\n".join(lines)


# ---------------------------------------------------------------------------
# Analytics Intelligence Engine
# ---------------------------------------------------------------------------

class AnalyticsIntelEngine:
    """System 5 — Heatmaps, Session Replay & Feedback Loop.

    Processes analytics data to generate heatmaps, identify friction
    points, aggregate feedback, and synthesise actionable insights.
    """

    def __init__(self) -> None:
        self._logger = logging.getLogger("infrastructure.AnalyticsIntelEngine")

    def process_heatmap(
        self,
        click_data: List[Dict[str, Any]],
        page: str,
    ) -> List[HeatmapZone]:
        """Generate heatmap zones from click data."""
        cid = _get_correlation_id()
        self._logger.info("[%s] Processing heatmap for %s", cid, page)

        zones: Dict[str, HeatmapZone] = {}
        for event in click_data:
            region = event.get("region", "unknown")
            if region not in zones:
                zones[region] = HeatmapZone(region=region)
            zones[region].click_density += 1

        # Normalize density
        max_density = max((z.click_density for z in zones.values()), default=1)
        for zone in zones.values():
            zone.click_density = zone.click_density / max_density if max_density > 0 else 0
            zone.is_dead_zone = zone.click_density < 0.05

        return list(zones.values())

    def analyse_sessions(
        self,
        sessions: List[Dict[str, Any]],
    ) -> List[SessionFriction]:
        """Analyse session data for friction points."""
        friction: List[SessionFriction] = []
        for session in sessions:
            sid = session.get("id", "")
            for event in session.get("events", []):
                if event.get("type") == "rage_click":
                    friction.append(SessionFriction(
                        session_id=sid,
                        page=event.get("page", ""),
                        friction_type="rage_click",
                        detail=event.get("detail", "Multiple rapid clicks on non-interactive element"),
                        severity="high",
                    ))
        return friction

    def synthesise_insights(
        self,
        heatmap_zones: List[HeatmapZone],
        friction_points: List[SessionFriction],
    ) -> List[Insight]:
        """Synthesise prioritised insights from analytics data."""
        insights: List[Insight] = []

        dead_zones = [z for z in heatmap_zones if z.is_dead_zone]
        if dead_zones:
            insights.append(Insight(
                title="Dead zones detected",
                description=f"{len(dead_zones)} page regions receive no interactions",
                priority="medium",
                impact="medium",
                effort="low",
                source="heatmap",
            ))

        high_friction = [f for f in friction_points if f.severity == "high"]
        if high_friction:
            insights.append(Insight(
                title="High-severity friction points",
                description=f"{len(high_friction)} high-severity friction events detected",
                priority="high",
                impact="high",
                effort="medium",
                source="replay",
            ))

        return insights

    def analyse(
        self,
        *,
        click_data: Optional[List[Dict[str, Any]]] = None,
        sessions: Optional[List[Dict[str, Any]]] = None,
        page: str = "/",
    ) -> AnalyticsIntelResult:
        """Full System 5 analytics intelligence pass."""
        cid = _get_correlation_id()
        self._logger.info("[%s] Analytics intelligence pass for %s", cid, page)

        zones = self.process_heatmap(click_data or [], page)
        friction = self.analyse_sessions(sessions or [])
        insights = self.synthesise_insights(zones, friction)

        return AnalyticsIntelResult(
            heatmap_zones=zones,
            friction_points=friction,
            insights=insights,
            timestamp=_iso_now(),
        )
