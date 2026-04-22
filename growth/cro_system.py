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
    - Confidence drop-off diagnosis across procedure, physician, pricing,
        and consultation surfaces.
    - Primary private-consultation pathway clarity with concierge-style CTAs
        and privacy-led reassurance.
    - Emotional assurance, surgeon-led authority cues, and expectation-safe
        outcome framing.
    - Subtle, trust-led experimentation for premium medical decision journeys,
        never aggressive consumer CRO patterns.
    - Alignment with affluent domestic and international patient expectations,
        including discretion and travel-planning confidence.
"""

_CRO_OUTPUT_SCHEMA: Dict[str, Any] = {
    "surface": "/zabiegi/rhinoplasty/szczecin",
    "primary_goal": "private_consultation_request",
    "funnel_findings": [
        "Confidence drops between the hero promise and visible surgeon-proof content",
        "The primary CTA feels book-now transactional instead of private-consultation led",
        "Competing actions dilute the discreet, premium decision pathway",
    ],
    "cta_recommendations": [
        "Replace generic CTAs with 'Request a Private Consultation'",
        "Introduce concierge-style microcopy reinforcing discretion and expert guidance",
        "Limit above-the-fold actions to a single high-confidence consultation pathway",
    ],
    "copy_experiments": [
        "Test surgeon-led reassurance messaging in the hero before pricing cues",
        "Test recovery-clarity phrasing versus procedure-only framing",
        "Test discreet private-consultation language versus generic booking language",
    ],
    "experiment_hypotheses": [
        "Introducing a named surgeon in the hero increases consultation intent",
        "Soft, privacy-led CTA language improves high-value lead quality",
        "Reducing visible friction while preserving trust signals increases completion rates",
    ],
    "luxury_positioning_checks": [
        "Avoid price-first messaging above the fold",
        "Keep consultation actions framed around discretion and expertise",
        "Present travel support as reassurance, not discount-driven urgency",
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
    - Surgeon authority prominence with credentials, experience, recognition,
        clinic standards, and visible medical review ownership.
    - Evidence-backed outcomes, medically safe claims, and procedural
        transparency without guarantees.
    - Depth of recovery, safety, aftercare, and expectation-setting content,
        especially for premium and international patients.
    - Removal of generic, commoditized, or SEO-obvious content patterns that
        undermine trust.
    - Reinforcement of exclusivity, privacy, follow-up care, and patient
        support standards expected from a luxury clinic.
"""

_EEAT_OUTPUT_SCHEMA: Dict[str, Any] = {
    "content_scope": "/zabiegi/rhinoplasty/szczecin",
    "eeat_score": 93,
    "author_signal_findings": [
        "Surgeon credentials are introduced once but not reinforced near key decision points",
        "Medical review ownership and accreditation signals remain too implicit",
    ],
    "topical_gaps": [
        "Recovery guidance lacks lifestyle, travel, and aftercare detail expected by premium patients",
        "Personalized treatment-planning depth is weaker than the clinic's luxury positioning",
    ],
    "trust_signal_recommendations": [
        "Integrate surgeon credentials inline with key decision points",
        "Add discreet patient outcome narratives (case-based, not testimonial-heavy)",
        "Highlight clinic standards, certifications, and surgical environment quality",
        "Introduce a 'what to expect' journey with clarity, variability, and reassurance",
    ],
    "content_pruning_flags": [
        "Generic FAQ sections dilute premium positioning",
        "Overly SEO-driven sections reduce perceived authority",
    ],
    "medical_safety_checks": [
        "Avoid absolute outcome language and guarantees",
        "Acknowledge variability in recovery and suitability",
        "Direct treatment decisions toward consultation with the surgeon",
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

# ---------------------------------------------------------------------------
# 20. Reputation & Trust Signal Engine — canonical System-20 sub-agent list
# ---------------------------------------------------------------------------
# These 4 agents are the orchestration-level identities for System 20,
# matching AMC_LangChain._register_default_subagents() and the documented
# AMC sub-agent army.  _TRUST_SIGNAL_SUB_AGENTS above is the combined
# CRO+E-E-A-T blend used internally by the Trust Signal handler; they are
# intentionally separate concepts.
_REPUTATION_TRUST_ENGINE_SUB_AGENTS: list = [
    "TestimonialFormatter",   # Medically safe testimonial formatting
    "TrustBadgeStrategist",   # Verified trust badge placement
    "SocialProofOptimizer",   # Conservative social proof optimisation
    "ReviewSchemaManager",    # Review + aggregate-rating schema governance
]
