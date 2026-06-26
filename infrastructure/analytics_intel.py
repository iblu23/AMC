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


_ANALYTICS_SUB_AGENTS: List[str] = [
    "HeatmapProcessor",
    "SessionReplayEngine",
    "FeedbackAggregator",
    "InsightSynthesizer",
]

SUB_AGENT_CAPABILITIES: Dict[str, Dict[str, Any]] = {
    "HeatmapProcessor": {
        "description": "Generate interaction heatmaps and attention density maps",
    },
    "SessionReplayEngine": {
        "description": "Analyse session replays for friction and conversion blockers",
    },
    "FeedbackAggregator": {
        "description": "Consolidate user feedback from multiple channels",
    },
    "InsightSynthesizer": {
        "description": "Synthesise prioritised, actionable insights from analytics data",
    },
}


@dataclass
class HeatmapZone:
    """A zone in an interaction heatmap."""

    region: str
    click_density: float
    scroll_reach_pct: float
    is_dead_zone: bool

    def to_dict(self) -> Dict[str, Any]:
        return {
            "region": self.region,
            "click_density": round(self.click_density, 4),
            "scroll_reach_pct": round(self.scroll_reach_pct, 2),
            "is_dead_zone": self.is_dead_zone,
        }


@dataclass
class SessionFriction:
    """A friction point detected in session replay."""

    session_id: str
    page: str
    friction_type: str
    detail: str
    severity: str = "medium"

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
    priority: str = "medium"
    impact: str = "medium"
    effort: str = "medium"
    source: str = ""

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
        for insight in self.insights:
            lines.append(f"    - [{insight.priority}] {insight.title}")
        return "\n".join(lines)


class AnalyticsIntelEngine:
    """System 5 — Heatmaps, Session Replay & Feedback Loop.

    Processes analytics data to generate heatmaps, identify friction
    points, aggregate feedback, and synthesise actionable insights.
    """

    def __init__(self) -> None:
        self._logger = logging.getLogger("infrastructure.AnalyticsIntelEngine")

    def process_heatmap(
        self,
        click_data: Dict[str, Any],
        page: str,
    ) -> List[HeatmapZone]:
        """Generate heatmap zones from click data."""
        cid = _get_correlation_id()
        self._logger.info("[%s] Processing heatmap for %s", cid, page)

        zones: List[HeatmapZone] = []
        if not click_data:
            return zones

        max_density = max(click_data.values(), default=1)
        if max_density == 0:
            max_density = 1

        for region, density in click_data.items():
            normalised = density / max_density
            zone = HeatmapZone(
                region=region,
                click_density=normalised,
                scroll_reach_pct=min(normalised * 120, 100.0),
                is_dead_zone=normalised < 0.05,
            )
            zones.append(zone)

        return zones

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
                    friction.append(
                        SessionFriction(
                            session_id=sid,
                            page=event.get("page", ""),
                            friction_type="rage_click",
                            detail=event.get(
                                "detail",
                                "Multiple rapid clicks on non-interactive element",
                            ),
                            severity="high",
                        )
                    )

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
            insights.append(
                Insight(
                    title="Dead zones detected",
                    description=f"{len(dead_zones)} page regions receive no interactions",
                    priority="medium",
                    impact="medium",
                    effort="low",
                    source="heatmap",
                )
            )

        high_friction = [f for f in friction_points if f.severity == "high"]
        if high_friction:
            insights.append(
                Insight(
                    title="High-severity friction points",
                    description=f"{len(high_friction)} high-severity friction events detected",
                    priority="high",
                    impact="high",
                    effort="medium",
                    source="replay",
                )
            )

        return insights

    def analyse(
        self,
        click_data: Dict[str, Any],
        sessions: List[Dict[str, Any]],
        page: str = "/",
    ) -> AnalyticsIntelResult:
        """Full System 5 analytics intelligence pass."""
        cid = _get_correlation_id()
        self._logger.info("[%s] Analytics intelligence pass for %s", cid, page)

        zones = self.process_heatmap(click_data, page)
        friction = self.analyse_sessions(sessions)
        insights = self.synthesise_insights(zones, friction)

        return AnalyticsIntelResult(
            heatmap_zones=zones,
            friction_points=friction,
            insights=insights,
            feedback_themes=[],
            timestamp=_iso_now(),
        )
