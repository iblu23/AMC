"""
growth/__init__.py
The Revenue & Engagement Layer — Systems 9, 12, 13, 14, 15, 20.

Provides SEO intelligence, structured data generation, internal linking,
CRO, E-E-A-T, personalization, and engagement tracking.
"""

from growth.seo_engine import (
    detect_page_schemas,
    analyse_internal_linking,
    build_internal_link_graph,
    StructuredDataResult,
    InternalLinkingResult,
)
from growth.cro_system import (
    _CRO_SUB_AGENTS,
    _EEAT_SUB_AGENTS,
    _TRUST_SIGNAL_SUB_AGENTS,
)
from growth.personalization import PersonalizationEngine, PersonalizationResult
from growth.engagement_tracker import EngagementTracker, EngagementTrackerResult

__all__ = [
    # System 9 — SEO Intelligence
    "detect_page_schemas",
    "analyse_internal_linking",
    "build_internal_link_graph",
    "StructuredDataResult",
    "InternalLinkingResult",
    # Systems 12, 13, 20 — CRO / E-E-A-T / Trust
    "_CRO_SUB_AGENTS",
    "_EEAT_SUB_AGENTS",
    "_TRUST_SIGNAL_SUB_AGENTS",
    # System 15 — Personalization
    "PersonalizationEngine",
    "PersonalizationResult",
    # System 20 — Engagement Tracking
    "EngagementTracker",
    "EngagementTrackerResult",
]
