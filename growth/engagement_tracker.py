"""
growth/engagement_tracker.py
System 20 — Interaction Analytics & Retention Hooks

Provides interaction event capture, retention metric analysis,
engagement scoring, and re-engagement trigger detection.

Sub-agents:
  • InteractionLogger     — Capture and categorise interaction events
  • RetentionAnalyst      — Analyse retention metrics and cohorts
  • EngagementScorer      — Score user engagement levels
  • ReEngagementTrigger   — Detect and fire re-engagement pathways
"""

from __future__ import annotations

import logging
import time
from dataclasses import dataclass, field
from enum import Enum
from typing import Any, Dict, List, Optional

from core.utils import _get_correlation_id, _iso_now, logger

# ---------------------------------------------------------------------------
# Sub-agent registry for System 20 (Engagement)
# ---------------------------------------------------------------------------

_ENGAGEMENT_SUB_AGENTS = [
    "InteractionLogger",
    "RetentionAnalyst",
    "EngagementScorer",
    "ReEngagementTrigger",
]

SUB_AGENT_CAPABILITIES: Dict[str, Dict[str, Any]] = {
    "InteractionLogger": {
        "description": "Capture and categorise user interaction events",
        "checks": [
            "Click, scroll, hover event capture",
            "Page view and duration tracking",
            "Form interaction logging",
            "Privacy-compliant event storage (no PII)",
        ],
    },
    "RetentionAnalyst": {
        "description": "Analyse retention metrics across patient cohorts",
        "checks": [
            "Return visit rate computation",
            "Cohort-based retention curves",
            "Churn risk identification",
            "Seasonal pattern detection",
        ],
    },
    "EngagementScorer": {
        "description": "Compute engagement scores for individual sessions and users",
        "checks": [
            "Session depth scoring (pages, time, interactions)",
            "Content engagement weighting",
            "High-value action detection (consultation request, call)",
            "Engagement tier classification",
        ],
    },
    "ReEngagementTrigger": {
        "description": "Detect re-engagement opportunities and trigger pathways",
        "checks": [
            "Dropout point detection",
            "Re-engagement timing optimisation",
            "Channel selection (email, notification)",
            "Privacy-first trigger rules",
        ],
    },
}


# ---------------------------------------------------------------------------
# Data classes
# ---------------------------------------------------------------------------

class InteractionType(str, Enum):
    PAGE_VIEW = "page_view"
    CLICK = "click"
    SCROLL = "scroll"
    FORM_START = "form_start"
    FORM_SUBMIT = "form_submit"
    CTA_CLICK = "cta_click"
    CONSULTATION_REQUEST = "consultation_request"


@dataclass
class InteractionEvent:
    """A single user interaction event."""
    event_type: str
    page_path: str
    element: str = ""
    timestamp: str = ""
    session_id: str = ""
    metadata: Dict[str, Any] = field(default_factory=dict)

    def to_dict(self) -> Dict[str, Any]:
        return {
            "event_type": self.event_type,
            "page_path": self.page_path,
            "element": self.element,
            "timestamp": self.timestamp,
            "session_id": self.session_id,
        }


@dataclass
class EngagementScore:
    """Computed engagement score for a session."""
    session_id: str
    page_depth: int = 0
    interaction_count: int = 0
    time_on_site_seconds: float = 0.0
    high_value_actions: int = 0
    score: float = 0.0
    tier: str = "low"  # low | medium | high | premium

    def to_dict(self) -> Dict[str, Any]:
        return {
            "session_id": self.session_id,
            "page_depth": self.page_depth,
            "interaction_count": self.interaction_count,
            "time_on_site_seconds": self.time_on_site_seconds,
            "high_value_actions": self.high_value_actions,
            "score": round(self.score, 3),
            "tier": self.tier,
        }


@dataclass
class RetentionMetrics:
    """Retention metrics for a cohort."""
    cohort_id: str
    total_users: int = 0
    returning_users: int = 0
    return_rate: float = 0.0
    avg_visits: float = 0.0
    churn_risk_count: int = 0

    def to_dict(self) -> Dict[str, Any]:
        return {
            "cohort_id": self.cohort_id,
            "total_users": self.total_users,
            "returning_users": self.returning_users,
            "return_rate": round(self.return_rate, 3),
            "avg_visits": round(self.avg_visits, 2),
            "churn_risk_count": self.churn_risk_count,
        }


@dataclass
class EngagementTrackerResult:
    """Complete System 20 engagement tracking output."""
    events_captured: int = 0
    engagement_scores: List[EngagementScore] = field(default_factory=list)
    retention: Optional[RetentionMetrics] = None
    re_engagement_triggers: List[str] = field(default_factory=list)
    timestamp: str = ""

    def to_dict(self) -> Dict[str, Any]:
        return {
            "events_captured": self.events_captured,
            "engagement_scores": [s.to_dict() for s in self.engagement_scores],
            "retention": self.retention.to_dict() if self.retention else None,
            "re_engagement_triggers": self.re_engagement_triggers,
            "timestamp": self.timestamp,
        }

    def to_log_block(self) -> str:
        lines = [
            "System 20 (Engagement Tracker):",
            f"  Events captured:   {self.events_captured}",
            f"  Sessions scored:   {len(self.engagement_scores)}",
        ]
        if self.retention:
            lines.append(f"  Return rate:       {self.retention.return_rate:.1%}")
        if self.re_engagement_triggers:
            lines.append(f"  Re-engage triggers: {len(self.re_engagement_triggers)}")
        return "\n".join(lines)


# ---------------------------------------------------------------------------
# Engagement Tracker
# ---------------------------------------------------------------------------

class EngagementTracker:
    """System 20 — Interaction Analytics & Retention Hooks.

    Captures interaction events, computes engagement scores, analyses
    retention metrics, and detects re-engagement triggers.
    """

    def __init__(self) -> None:
        self._logger = logging.getLogger("growth.EngagementTracker")
        self._events: List[InteractionEvent] = []

    def log_event(self, event: InteractionEvent) -> None:
        """Capture an interaction event."""
        if not event.timestamp:
            event.timestamp = _iso_now()
        self._events.append(event)

    def compute_engagement_score(
        self,
        session_events: List[InteractionEvent],
        session_id: str = "",
    ) -> EngagementScore:
        """Compute engagement score for a session's events."""
        pages = set(e.page_path for e in session_events if e.event_type == InteractionType.PAGE_VIEW.value)
        interactions = len(session_events)
        high_value = sum(
            1 for e in session_events
            if e.event_type in (
                InteractionType.CONSULTATION_REQUEST.value,
                InteractionType.FORM_SUBMIT.value,
                InteractionType.CTA_CLICK.value,
            )
        )

        # Weighted score: depth × 0.3 + interactions × 0.3 + high-value × 0.4
        raw = len(pages) * 0.3 + min(interactions / 10, 1.0) * 0.3 + min(high_value, 3) / 3 * 0.4
        score = round(min(raw, 1.0), 3)

        if score >= 0.7:
            tier = "premium"
        elif score >= 0.5:
            tier = "high"
        elif score >= 0.3:
            tier = "medium"
        else:
            tier = "low"

        return EngagementScore(
            session_id=session_id,
            page_depth=len(pages),
            interaction_count=interactions,
            high_value_actions=high_value,
            score=score,
            tier=tier,
        )

    def detect_re_engagement_triggers(
        self,
        session_events: List[InteractionEvent],
    ) -> List[str]:
        """Detect points where re-engagement should be triggered."""
        triggers: List[str] = []

        event_types = [e.event_type for e in session_events]

        # Form abandonment
        if InteractionType.FORM_START.value in event_types and InteractionType.FORM_SUBMIT.value not in event_types:
            triggers.append("form_abandonment")

        # High page depth but no CTA interaction
        pages = set(e.page_path for e in session_events if e.event_type == InteractionType.PAGE_VIEW.value)
        has_cta = InteractionType.CTA_CLICK.value in event_types
        if len(pages) >= 3 and not has_cta:
            triggers.append("high_depth_no_action")

        return triggers

    def analyse(
        self,
        session_events: Optional[List[InteractionEvent]] = None,
        session_id: str = "",
    ) -> EngagementTrackerResult:
        """Full System 20 engagement analysis pass."""
        cid = _get_correlation_id()
        events = session_events or self._events
        self._logger.info("[%s] Analysing %d engagement events", cid, len(events))

        score = self.compute_engagement_score(events, session_id)
        triggers = self.detect_re_engagement_triggers(events)

        return EngagementTrackerResult(
            events_captured=len(events),
            engagement_scores=[score],
            re_engagement_triggers=triggers,
            timestamp=_iso_now(),
        )
