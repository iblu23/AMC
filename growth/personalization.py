"""
growth/personalization.py
System 15 — User Modeling & Dynamic Content Tailoring

Provides patient segment classification, dynamic content adaptation,
user preference modeling, and journey stage detection for personalised
premium medical experiences.

Sub-agents:
  • UserSegmentClassifier    — Classify patients by segment and intent
  • ContentTailoringEngine   — Adapt content dynamically per segment
  • PreferenceTracker        — Model and persist user preferences
  • JourneyStageDetector     — Detect patient journey stage
"""

from __future__ import annotations

import logging
import time
from dataclasses import dataclass, field
from enum import Enum
from typing import Any, Dict, List, Optional

from core.utils import _get_correlation_id, _iso_now, logger

# ---------------------------------------------------------------------------
# Sub-agent registry for System 15 (Personalization)
# ---------------------------------------------------------------------------

_PERSONALIZATION_SUB_AGENTS = [
    "UserSegmentClassifier",
    "ContentTailoringEngine",
    "PreferenceTracker",
    "JourneyStageDetector",
]

SUB_AGENT_CAPABILITIES: Dict[str, Dict[str, Any]] = {
    "UserSegmentClassifier": {
        "description": "Classify patients into premium segments by demographics and intent",
        "checks": [
            "Locale-based segmentation (pl, en, de)",
            "Intent classification (informational, consultation, booking)",
            "Value tier assignment (standard, premium, VIP)",
        ],
    },
    "ContentTailoringEngine": {
        "description": "Dynamically adapt page content per patient segment",
        "checks": [
            "CTA language adaptation per segment",
            "Image/hero variant selection",
            "Social proof ordering by relevance",
            "Procedure recommendation personalisation",
        ],
    },
    "PreferenceTracker": {
        "description": "Model and persist user preferences across sessions",
        "checks": [
            "Procedure interest tracking",
            "Language preference detection",
            "Communication channel preference",
            "Privacy-first data handling (no PII in logs)",
        ],
    },
    "JourneyStageDetector": {
        "description": "Detect the patient's position in the consultation journey",
        "checks": [
            "Stage classification: awareness → consideration → decision → booking",
            "Page progression analysis",
            "Engagement signal interpretation",
            "Re-engagement trigger detection",
        ],
    },
}


# ---------------------------------------------------------------------------
# Enums
# ---------------------------------------------------------------------------

class PatientSegment(str, Enum):
    LOCAL_PL = "local_pl"
    INTERNATIONAL_EN = "international_en"
    INTERNATIONAL_DE = "international_de"
    PREMIUM_VIP = "premium_vip"
    RETURNING = "returning"


class JourneyStage(str, Enum):
    AWARENESS = "awareness"
    CONSIDERATION = "consideration"
    DECISION = "decision"
    BOOKING = "booking"
    POST_PROCEDURE = "post_procedure"


# ---------------------------------------------------------------------------
# Data classes
# ---------------------------------------------------------------------------

@dataclass
class UserProfile:
    """A modeled user profile for personalisation."""
    segment: str = PatientSegment.LOCAL_PL.value
    journey_stage: str = JourneyStage.AWARENESS.value
    locale: str = "pl"
    interests: List[str] = field(default_factory=list)
    visit_count: int = 0
    last_visited_pages: List[str] = field(default_factory=list)
    preferences: Dict[str, Any] = field(default_factory=dict)

    def to_dict(self) -> Dict[str, Any]:
        return {
            "segment": self.segment,
            "journey_stage": self.journey_stage,
            "locale": self.locale,
            "interests": self.interests,
            "visit_count": self.visit_count,
            "last_visited_pages": self.last_visited_pages[:5],
        }


@dataclass
class ContentAdaptation:
    """A content adaptation recommendation."""
    element: str
    original: str
    adapted: str
    reason: str

    def to_dict(self) -> Dict[str, Any]:
        return {
            "element": self.element,
            "original": self.original[:100],
            "adapted": self.adapted[:100],
            "reason": self.reason,
        }


@dataclass
class PersonalizationResult:
    """Complete System 15 personalisation output."""
    profile: UserProfile = field(default_factory=UserProfile)
    adaptations: List[ContentAdaptation] = field(default_factory=list)
    recommended_procedures: List[str] = field(default_factory=list)
    cta_variant: str = ""
    timestamp: str = ""

    def to_dict(self) -> Dict[str, Any]:
        return {
            "profile": self.profile.to_dict(),
            "adaptations": [a.to_dict() for a in self.adaptations],
            "recommended_procedures": self.recommended_procedures,
            "cta_variant": self.cta_variant,
            "timestamp": self.timestamp,
        }

    def to_log_block(self) -> str:
        lines = [
            "System 15 (Personalization):",
            f"  Segment:      {self.profile.segment}",
            f"  Stage:        {self.profile.journey_stage}",
            f"  Adaptations:  {len(self.adaptations)}",
            f"  CTA variant:  {self.cta_variant or 'default'}",
        ]
        return "\n".join(lines)


# ---------------------------------------------------------------------------
# Personalization Engine
# ---------------------------------------------------------------------------

class PersonalizationEngine:
    """System 15 — User Modeling & Dynamic Content Tailoring.

    Classifies users, detects journey stage, and generates content
    adaptations for premium patient experiences.
    """

    def __init__(self) -> None:
        self._logger = logging.getLogger("growth.PersonalizationEngine")

    def classify_segment(
        self,
        locale: str = "pl",
        visit_count: int = 0,
        referrer: str = "",
    ) -> str:
        """Classify a user into a patient segment."""
        if visit_count > 3:
            return PatientSegment.RETURNING.value
        if locale == "de":
            return PatientSegment.INTERNATIONAL_DE.value
        if locale == "en":
            return PatientSegment.INTERNATIONAL_EN.value
        return PatientSegment.LOCAL_PL.value

    def detect_journey_stage(
        self,
        pages_visited: List[str],
        visit_count: int = 0,
    ) -> str:
        """Detect patient journey stage from navigation patterns."""
        if not pages_visited:
            return JourneyStage.AWARENESS.value

        has_pricing = any("/cennik" in p or "/pricing" in p for p in pages_visited)
        has_booking = any("/rezerwacja" in p or "/booking" in p for p in pages_visited)
        has_procedure = any("/zabiegi/" in p or "/procedures/" in p for p in pages_visited)

        if has_booking:
            return JourneyStage.BOOKING.value
        if has_pricing and has_procedure:
            return JourneyStage.DECISION.value
        if has_procedure:
            return JourneyStage.CONSIDERATION.value
        return JourneyStage.AWARENESS.value

    def generate_adaptations(
        self,
        profile: UserProfile,
        page_path: str,
    ) -> List[ContentAdaptation]:
        """Generate content adaptations for a user profile and page."""
        adaptations: List[ContentAdaptation] = []

        # CTA adaptation based on journey stage
        if profile.journey_stage == JourneyStage.DECISION.value:
            adaptations.append(ContentAdaptation(
                element="primary_cta",
                original="Learn More",
                adapted="Request a Private Consultation",
                reason="Decision-stage users respond to direct, exclusivity-led CTAs",
            ))
        elif profile.journey_stage == JourneyStage.AWARENESS.value:
            adaptations.append(ContentAdaptation(
                element="primary_cta",
                original="Book Now",
                adapted="Discover Our Approach",
                reason="Awareness-stage users need education before commitment",
            ))

        # Locale adaptation
        if profile.segment == PatientSegment.INTERNATIONAL_EN.value:
            adaptations.append(ContentAdaptation(
                element="trust_signals",
                original="Standard trust badges",
                adapted="International patient programme + travel coordination",
                reason="International patients need logistics reassurance",
            ))

        return adaptations

    def personalize(
        self,
        *,
        locale: str = "pl",
        pages_visited: Optional[List[str]] = None,
        visit_count: int = 0,
        page_path: str = "/",
    ) -> PersonalizationResult:
        """Full System 15 personalisation pass."""
        cid = _get_correlation_id()
        self._logger.info("[%s] Personalizing for locale=%s page=%s", cid, locale, page_path)

        visited = pages_visited or []
        segment = self.classify_segment(locale, visit_count)
        stage = self.detect_journey_stage(visited, visit_count)

        profile = UserProfile(
            segment=segment,
            journey_stage=stage,
            locale=locale,
            visit_count=visit_count,
            last_visited_pages=visited[-5:],
        )

        adaptations = self.generate_adaptations(profile, page_path)

        cta_map = {
            JourneyStage.AWARENESS.value: "Discover Our Approach",
            JourneyStage.CONSIDERATION.value: "Explore Treatment Options",
            JourneyStage.DECISION.value: "Request a Private Consultation",
            JourneyStage.BOOKING.value: "Schedule Your Consultation",
        }

        return PersonalizationResult(
            profile=profile,
            adaptations=adaptations,
            cta_variant=cta_map.get(stage, "Learn More"),
            timestamp=_iso_now(),
        )
