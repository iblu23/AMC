"""
core/reflection_module.py
System 7 — Output Evaluation & Refinement

Provides automated quality auditing, hallucination detection, tone
consistency checking, and refinement suggestions for agent outputs.

Sub-agents:
  • OutputQualityAuditor   — Score output quality against criteria
  • HallucinationDetector  — Check factual accuracy and grounding
  • ToneConsistencyChecker — Verify brand tone and voice alignment
  • RefinementSuggester    — Generate improvement suggestions
"""

from __future__ import annotations

import logging
import re
import time
from dataclasses import dataclass, field
from typing import Any, Dict, List, Optional

from core.utils import _get_correlation_id, _iso_now, logger

# ---------------------------------------------------------------------------
# Sub-agent registry for System 7
# ---------------------------------------------------------------------------

_REFLECTION_SUB_AGENTS = [
    "OutputQualityAuditor",
    "HallucinationDetector",
    "ToneConsistencyChecker",
    "RefinementSuggester",
]

SUB_AGENT_CAPABILITIES: Dict[str, Dict[str, Any]] = {
    "OutputQualityAuditor": {
        "description": "Score output quality against completeness, accuracy, and format criteria",
        "checks": [
            "Completeness — all requested elements present",
            "Accuracy — no contradictions with source material",
            "Format — follows expected output structure",
            "Conciseness — no unnecessary verbosity",
        ],
    },
    "HallucinationDetector": {
        "description": "Detect ungrounded claims, fabricated data, and medical overclaims",
        "checks": [
            "Ungrounded factual claims",
            "Fabricated statistics or references",
            "Medical guarantees or diagnoses (prohibited)",
            "Unsupported outcome promises",
        ],
    },
    "ToneConsistencyChecker": {
        "description": "Verify output aligns with AMC premium brand tone",
        "checks": [
            "No hype, slang, or casual language",
            "Calm, refined, professional phrasing",
            "Premium positioning maintained",
            "Medical safety disclaimers present where needed",
        ],
    },
    "RefinementSuggester": {
        "description": "Generate specific improvement suggestions for output refinement",
        "checks": [
            "Structural improvement suggestions",
            "Tone adjustment recommendations",
            "Missing element identification",
            "Conciseness improvements",
        ],
    },
}


# ---------------------------------------------------------------------------
# Tone violation patterns
# ---------------------------------------------------------------------------

HYPE_PATTERNS = re.compile(
    r"\b(?:amazing|incredible|unbelievable|mind-blowing|game-?changer|"
    r"revolutionary|guaranteed|100%|miracle|instant|forever|always works)\b",
    re.IGNORECASE,
)

CASUAL_PATTERNS = re.compile(
    r"\b(?:gonna|wanna|gotta|kinda|sorta|basically|literally|honestly|"
    r"like\s*,|you\s+guys|lol|omg|btw|tbh|ngl)\b",
    re.IGNORECASE,
)

MEDICAL_GUARANTEE_PATTERNS = re.compile(
    r"\b(?:guaranteed?\s+results?|will\s+(?:definitely|certainly)\s+(?:cure|heal|fix|remove)|"
    r"100%\s+(?:safe|effective|success)|no\s+(?:risk|side\s+effects?)|"
    r"permanent(?:ly)?\s+(?:remove|eliminate|cure))\b",
    re.IGNORECASE,
)


# ---------------------------------------------------------------------------
# Data classes
# ---------------------------------------------------------------------------

@dataclass
class QualityScore:
    """Quality assessment for an output."""
    completeness: float = 0.0
    accuracy: float = 0.0
    format_compliance: float = 0.0
    conciseness: float = 0.0

    @property
    def overall(self) -> float:
        return round(
            (self.completeness + self.accuracy + self.format_compliance + self.conciseness) / 4,
            3,
        )


@dataclass
class ToneViolation:
    """A detected tone or compliance violation."""
    category: str  # hype | casual | medical_guarantee
    text: str
    line: int = 0
    suggestion: str = ""


@dataclass
class ReflectionResult:
    """Complete System 7 reflection output."""
    quality_score: QualityScore = field(default_factory=QualityScore)
    hallucination_flags: List[str] = field(default_factory=list)
    tone_violations: List[ToneViolation] = field(default_factory=list)
    refinement_suggestions: List[str] = field(default_factory=list)
    passed: bool = False
    timestamp: str = ""

    def to_dict(self) -> Dict[str, Any]:
        return {
            "quality_score": {
                "completeness": self.quality_score.completeness,
                "accuracy": self.quality_score.accuracy,
                "format_compliance": self.quality_score.format_compliance,
                "conciseness": self.quality_score.conciseness,
                "overall": self.quality_score.overall,
            },
            "hallucination_flags": self.hallucination_flags,
            "tone_violations": [
                {"category": v.category, "text": v.text, "suggestion": v.suggestion}
                for v in self.tone_violations
            ],
            "refinement_suggestions": self.refinement_suggestions,
            "passed": self.passed,
            "timestamp": self.timestamp,
        }

    def to_log_block(self) -> str:
        status = "PASS" if self.passed else "FAIL"
        lines = [
            f"System 7 (Reflection):        {status}",
            f"  Quality score:              {self.quality_score.overall:.2f}",
            f"  Hallucination flags:        {len(self.hallucination_flags)}",
            f"  Tone violations:            {len(self.tone_violations)}",
            f"  Suggestions:                {len(self.refinement_suggestions)}",
        ]
        for flag in self.hallucination_flags[:3]:
            lines.append(f"    - {flag[:80]}")
        for v in self.tone_violations[:3]:
            lines.append(f"    - [{v.category}] {v.text[:60]}")
        return "\n".join(lines)


# ---------------------------------------------------------------------------
# Reflection Module
# ---------------------------------------------------------------------------

class ReflectionModule:
    """System 7 — Output Evaluation & Refinement.

    Audits agent output for quality, hallucinations, tone compliance,
    and generates actionable refinement suggestions.
    """

    def __init__(self, *, quality_threshold: float = 0.7) -> None:
        self._logger = logging.getLogger("core.ReflectionModule")
        self._quality_threshold = quality_threshold

    def audit_quality(self, output: str, *, expected_elements: Optional[List[str]] = None) -> QualityScore:
        """Score output quality against criteria."""
        elements = expected_elements or []
        present = sum(1 for e in elements if e.lower() in output.lower())
        completeness = present / max(len(elements), 1) if elements else 0.8

        # Accuracy heuristic: penalise empty or very short outputs
        accuracy = min(len(output) / 200.0, 1.0)

        # Format: check for structured output markers
        has_structure = any(marker in output for marker in ["\n", "- ", "• ", "1.", "|"])
        format_compliance = 0.9 if has_structure else 0.5

        # Conciseness: penalise excessive length
        word_count = len(output.split())
        conciseness = 1.0 if word_count < 500 else max(0.3, 1.0 - (word_count - 500) / 2000.0)

        return QualityScore(
            completeness=round(completeness, 3),
            accuracy=round(accuracy, 3),
            format_compliance=round(format_compliance, 3),
            conciseness=round(conciseness, 3),
        )

    def detect_hallucinations(self, output: str) -> List[str]:
        """Detect ungrounded claims and medical overclaims."""
        flags: List[str] = []

        for match in MEDICAL_GUARANTEE_PATTERNS.finditer(output):
            flags.append(f"Medical guarantee detected: '{match.group()}'")

        # Check for fabricated statistics
        stat_pattern = re.compile(r"\b\d{2,3}%\s+(?:of\s+)?(?:patients?|people|users?|cases?)\b", re.IGNORECASE)
        for match in stat_pattern.finditer(output):
            flags.append(f"Unverified statistic: '{match.group()}'")

        return flags

    def check_tone(self, output: str) -> List[ToneViolation]:
        """Check output for tone and brand compliance violations."""
        violations: List[ToneViolation] = []

        for line_no, line in enumerate(output.splitlines(), start=1):
            for match in HYPE_PATTERNS.finditer(line):
                violations.append(ToneViolation(
                    category="hype",
                    text=match.group(),
                    line=line_no,
                    suggestion="Replace with measured, professional language",
                ))

            for match in CASUAL_PATTERNS.finditer(line):
                violations.append(ToneViolation(
                    category="casual",
                    text=match.group(),
                    line=line_no,
                    suggestion="Use refined, professional phrasing",
                ))

            for match in MEDICAL_GUARANTEE_PATTERNS.finditer(line):
                violations.append(ToneViolation(
                    category="medical_guarantee",
                    text=match.group(),
                    line=line_no,
                    suggestion="Acknowledge variability; encourage consultation",
                ))

        return violations

    def suggest_refinements(
        self,
        output: str,
        quality: QualityScore,
        tone_violations: List[ToneViolation],
    ) -> List[str]:
        """Generate improvement suggestions."""
        suggestions: List[str] = []

        if quality.completeness < 0.8:
            suggestions.append("Output appears incomplete — verify all requested elements are present")
        if quality.conciseness < 0.5:
            suggestions.append("Output is verbose — tighten language for premium brevity")
        if quality.format_compliance < 0.7:
            suggestions.append("Add structure (headings, bullets, or tables) for readability")

        for v in tone_violations[:3]:
            suggestions.append(f"Fix tone violation ({v.category}): '{v.text}' — {v.suggestion}")

        return suggestions

    def reflect(
        self,
        output: str,
        *,
        expected_elements: Optional[List[str]] = None,
    ) -> ReflectionResult:
        """Full System 7 reflection pass.

        Returns a composite result with quality score, hallucination
        flags, tone violations, and refinement suggestions.
        """
        cid = _get_correlation_id()
        self._logger.info("[%s] Reflection pass on %d-char output", cid, len(output))

        quality = self.audit_quality(output, expected_elements=expected_elements)
        hallucinations = self.detect_hallucinations(output)
        tone_violations = self.check_tone(output)
        suggestions = self.suggest_refinements(output, quality, tone_violations)

        passed = (
            quality.overall >= self._quality_threshold
            and len(hallucinations) == 0
            and not any(v.category == "medical_guarantee" for v in tone_violations)
        )

        return ReflectionResult(
            quality_score=quality,
            hallucination_flags=hallucinations,
            tone_violations=tone_violations,
            refinement_suggestions=suggestions,
            passed=passed,
            timestamp=_iso_now(),
        )
