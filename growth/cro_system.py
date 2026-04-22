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
# 12. Conversion Rate Optimization System — Description & Schema
# ---------------------------------------------------------------------------

_CRO_ENGINE_DESCRIPTION = """\
Increase conversion efficiency by improving funnel continuity, CTA placement,
message clarity, and experiment design.

Focus Areas:
  - Funnel drop-off diagnosis and pathway simplification.
  - CTA placement, priority, and message testing.
  - Conversion-focused copy refinement.
  - A/B and multivariate hypothesis generation.
"""

_CRO_OUTPUT_SCHEMA: Dict[str, Any] = {
    "surface": "/feature-x",
    "primary_goal": "consultation_booking",
    "funnel_findings": [
        "Drop-off between hero CTA and form start",
        "Secondary CTA competes with primary booking action",
    ],
    "cta_recommendations": [
        "Reduce CTA variants above the fold to one primary action",
        "Tighten CTA copy to emphasize consultation outcome",
    ],
    "copy_experiments": [
        "Test reassurance-led hero subcopy",
        "Test urgency-neutral consultation CTA wording",
    ],
    "experiment_hypotheses": [
        "Sticky consultation CTA improves mobile form starts",
    ],
    "sub_agent_results": [],
}

_CRO_SUB_AGENTS = [
    "BehaviorAnalyst",
    "CopyOptimizer",
    "FunnelArchitect",
    "ConversionTester",
]

# ---------------------------------------------------------------------------
# 13. Content Quality & E-E-A-T Engine — Description & Schema
# ---------------------------------------------------------------------------

_EEAT_ENGINE_DESCRIPTION = """\
Strengthen content quality, trust, and search readiness by auditing signals of
experience, expertise, authoritativeness, and trustworthiness.

Focus Areas:
  - Author credibility, bios, and expertise signals.
  - Topical authority and content-gap coverage.
  - Content depth compared with leading competitors.
  - Detection of duplicate, thin, or low-value content.
  - Trust-signal continuity for medical and YMYL-style content.
"""

_EEAT_OUTPUT_SCHEMA: Dict[str, Any] = {
    "content_scope": "/feature-x",
    "eeat_score": 88,
    "author_signal_findings": [
        "Author credentials absent from supporting content blocks",
    ],
    "topical_gaps": [
        "Recovery timeline detail is thinner than competitor coverage",
    ],
    "trust_signal_recommendations": [
        "Add source-backed medical review metadata",
        "Strengthen clinic expertise and practitioner signal placement",
    ],
    "content_pruning_flags": [
        "Legacy FAQ variant duplicates core treatment guidance",
    ],
    "sub_agent_results": [],
}

_EEAT_SUB_AGENTS = [
    "ExpertiseValidator",
    "ExperienceAuditor",
    "AuthorityMapper",
    "TrustworthinessChecker",
]

# ---------------------------------------------------------------------------
# 20. Trust Signal Generator — Composite (CRO + E-E-A-T)
# ---------------------------------------------------------------------------

_TRUST_SIGNAL_DESCRIPTION = """\
Generate and validate trust signals by combining Conversion Rate Optimization
funnel data with E-E-A-T content quality audits.

Encompasses:
  - Trust signal continuity across medical/YMYL content.
  - Author credibility and expertise placement.
  - CTA confidence and conversion pathway clarity.
  - Duplicate/thin content detection and remediation.
"""

_TRUST_SIGNAL_SUB_AGENTS = _CRO_SUB_AGENTS + _EEAT_SUB_AGENTS
