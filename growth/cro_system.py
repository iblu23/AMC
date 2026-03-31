"""
growth/cro_system.py
System 20 (Trust Signal Generator) + System 12 (CRO) + System 13 (E-E-A-T)

Trust Signal Generation, Funnel Logic & Conversion Pathways.

Extracted from AMC_LangChain.py — all CRO System, E-E-A-T Engine,
and Trust Signal logic blocks, descriptions, output schemas, and
sub-agent definitions.
"""

from __future__ import annotations

from typing import Any, Dict, List

from core.utils import (
    SubAgentAssignmentRecord,
    _get_correlation_id,
    logger,
)

# ---------------------------------------------------------------------------
# 12. Conversion Rate Optimization System — Luxury Medical Adaptation
# ---------------------------------------------------------------------------

_CRO_ENGINE_DESCRIPTION = """\
Enhance high-value patient conversion by refining confidence pathways,
minimizing friction, and reinforcing exclusivity and discretion across
the consultation journey.

Focus Areas:
  - Confidence drop-off diagnosis (not just friction).
  - Primary consultation pathway clarity with concierge-style CTAs.
  - Emotional assurance and outcome-oriented messaging.
  - Subtle, trust-led experimentation (not aggressive CRO tactics).
  - Alignment with high-net-worth patient expectations.
"""

_CRO_OUTPUT_SCHEMA: Dict[str, Any] = {
    "surface": "/treatment-page",
    "primary_goal": "private_consultation_request",
    "funnel_findings": [
        "Confidence drop-off between hero section and surgeon credibility proof",
        "Primary CTA lacks exclusivity and feels transactional",
        "Too many competing actions reduce perceived premium experience",
    ],
    "cta_recommendations": [
        "Replace generic CTAs with 'Request a Private Consultation'",
        "Introduce concierge-style microcopy reinforcing discretion",
        "Limit above-the-fold actions to a single, high-confidence pathway",
    ],
    "copy_experiments": [
        "Test surgeon-led reassurance messaging in hero section",
        "Test outcome-focused phrasing vs procedure-focused phrasing",
        "Test discreet luxury tone vs clinical tone in CTA language",
    ],
    "experiment_hypotheses": [
        "Introducing a named surgeon in the hero increases consultation intent",
        "Soft, privacy-led CTA language improves high-value lead quality",
        "Reducing visible friction (form steps, fields) increases completion rates",
    ],
    "sub_agent_results": [],
}

_CRO_SUB_AGENTS = [
    "BehaviorAnalyst",
    "LuxuryCopyStrategist",
    "PatientJourneyArchitect",
    "ConversionExperimentDesigner",
]

# ---------------------------------------------------------------------------
# 13. Content Quality & E-E-A-T Engine — Luxury Medical Adaptation
# ---------------------------------------------------------------------------

_EEAT_ENGINE_DESCRIPTION = """\
Strengthen perceived medical authority, discretion, and elite positioning
through surgeon-led credibility signals and high-trust content structures.

Focus Areas:
  - Surgeon authority prominence (credentials, experience, recognition).
  - Evidence-backed outcomes and procedural transparency.
  - Depth of recovery, safety, and expectation-setting content.
  - Removal of generic or commoditized content patterns.
  - Reinforcement of exclusivity, privacy, and patient care standards.
"""

_EEAT_OUTPUT_SCHEMA: Dict[str, Any] = {
    "content_scope": "/treatment-page",
    "eeat_score": 93,
    "author_signal_findings": [
        "Surgeon credentials not consistently reinforced throughout page",
        "Lack of visible medical review or accreditation signals",
    ],
    "topical_gaps": [
        "Recovery experience lacks sensory and lifestyle detail expected by premium patients",
        "Limited emphasis on personalized treatment planning",
    ],
    "trust_signal_recommendations": [
        "Integrate surgeon credentials inline with key decision points",
        "Add discreet patient outcome narratives (case-based, not testimonial-heavy)",
        "Highlight clinic standards, certifications, and surgical environment quality",
        "Introduce 'what to expect' journey with clarity and reassurance",
    ],
    "content_pruning_flags": [
        "Generic FAQ sections dilute premium positioning",
        "Overly SEO-driven sections reduce perceived authority",
    ],
    "sub_agent_results": [],
}

_EEAT_SUB_AGENTS = [
    "SurgeonAuthorityValidator",
    "PatientExperienceAuditor",
    "MedicalAuthorityMapper",
    "TrustSignalContinuityChecker",
]

# ---------------------------------------------------------------------------
# 20. Trust Signal Generator — Luxury Composite System
# ---------------------------------------------------------------------------

_TRUST_SIGNAL_DESCRIPTION = """\
Design and validate high-trust patient acquisition pathways by combining
conversion optimization with elite medical credibility frameworks.

Encompasses:
  - Confidence-first funnel design for high-value patients.
  - Surgeon-led authority and expertise positioning.
  - Discretion, privacy, and exclusivity signaling.
  - Seamless consultation pathways with concierge-level UX.
  - Elimination of low-trust, generic, or commoditized signals.
"""

_TRUST_SIGNAL_SUB_AGENTS = _CRO_SUB_AGENTS + _EEAT_SUB_AGENTS
