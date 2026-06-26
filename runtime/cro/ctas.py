"""
runtime/cro/ctas.py
Call-to-Action optimization system.

System 12: CRO System
"""

from __future__ import annotations

from dataclasses import dataclass
from typing import Any, Dict, List, Optional

from runtime.interfaces import Result


@dataclass
class CTASpec:
    """CTA specification."""

    cta_id: str
    text: str
    action: str
    urgency_level: str  # low, medium, high
    value_proposition: str


@dataclass
class CTAAnalysis:
    """CTA optimization analysis."""

    cta_id: str
    clarity_score: int  # 0-100
    urgency_score: int  # 0-100
    actionability_score: int  # 0-100
    overall_score: int  # 0-100
    issues: List[str]
    improved_versions: List[str]


class CTAOptimizer:
    """
    Call-to-Action optimization system.

    Analyzes and improves:
    - CTA text clarity
    - Action orientation
    - Urgency/motivation
    - Visual prominence
    - Placement
    """

    # Power words that increase conversion
    POWER_WORDS = {
        "get", "free", "now", "instant", "exclusive", "limited", "save",
        "proven", "guaranteed", "easy", "quick", "new", "best", "top",
        "discover", "unlock", "boost", "transform", "start", "try",
    }

    # Weak words to avoid
    WEAK_WORDS = {
        "submit", "click here", "learn more", "read more", "continue",
        "next", "enter", "go", "ok", "send", "update",
    }

    def __init__(self) -> None:
        pass

    def analyze_cta(
        self,
        cta_id: str,
        text: str,
        context: Optional[str] = None,
    ) -> Result[CTAAnalysis, Exception]:
        """Analyze a Call-to-Action for optimization."""
        try:
            text_lower = text.lower()

            # Calculate scores
            clarity = self._score_clarity(text)
            urgency = self._score_urgency(text)
            actionable = self._score_actionability(text)
            overall = (clarity + urgency + actionable) // 3

            # Identify issues
            issues = self._identify_issues(text)

            # Generate improved versions
            improved = self._generate_alternatives(text, issues)

            return Result.ok(
                CTAAnalysis(
                    cta_id=cta_id,
                    clarity_score=clarity,
                    urgency_score=urgency,
                    actionability_score=actionable,
                    overall_score=overall,
                    issues=issues,
                    improved_versions=improved,
                )
            )

        except Exception as e:
            return Result.err(e)

    def _score_clarity(self, text: str) -> int:
        """Score CTA clarity (0-100)."""
        score = 50

        # Length check
        words = text.split()
        if 2 <= len(words) <= 5:
            score += 20
        elif len(words) > 7:
            score -= 20

        # Action verb at start
        action_verbs = ["get", "start", "try", "discover", "claim", "download", "buy", "join"]
        if any(text.lower().startswith(v) for v in action_verbs):
            score += 20

        # Specific benefit mentioned
        benefit_words = ["free", "save", "off", "discount", "bonus", "gift"]
        if any(w in text.lower() for w in benefit_words):
            score += 10

        return max(0, min(100, score))

    def _score_urgency(self, text: str) -> int:
        """Score CTA urgency (0-100)."""
        score = 30

        urgency_words = ["now", "today", "limited", "hurry", "last chance", "expires", "ends"]
        if any(w in text.lower() for w in urgency_words):
            score += 40

        time_words = ["instant", "immediate", "quick", "fast", "minutes", "seconds"]
        if any(w in text.lower() for w in time_words):
            score += 20

        scarcity_words = ["only", "limited", "exclusive", "spots", "left"]
        if any(w in text.lower() for w in scarcity_words):
            score += 10

        return max(0, min(100, score))

    def _score_actionability(self, text: str) -> int:
        """Score how actionable the CTA is (0-100)."""
        score = 40

        # Starts with verb
        verbs = ["get", "start", "claim", "download", "buy", "join", "save", "try", "create"]
        if any(text.lower().startswith(v) for v in verbs):
            score += 30

        # Personal pronoun
        if "my" in text.lower() or "your" in text.lower():
            score += 15

        # Specific outcome
        outcome_indicators = ["access", "guide", "report", "discount", "trial", "quote"]
        if any(w in text.lower() for w in outcome_indicators):
            score += 15

        # No weak words
        if not any(w in text.lower() for w in self.WEAK_WORDS):
            score += 10
        else:
            score -= 20

        return max(0, min(100, score))

    def _identify_issues(self, text: str) -> List[str]:
        """Identify CTA issues."""
        issues = []
        text_lower = text.lower()

        # Check for weak words
        weak_found = [w for w in self.WEAK_WORDS if w in text_lower]
        if weak_found:
            issues.append(f"Uses weak language: {', '.join(weak_found)}")

        # Too long
        if len(text.split()) > 6:
            issues.append("CTA is too long - keep to 2-5 words")

        # Too short
        if len(text.split()) < 2:
            issues.append("CTA may be too vague")

        # No action verb
        action_verbs = ["get", "start", "try", "claim", "download"]
        if not any(v in text_lower for v in action_verbs):
            issues.append("Missing action verb")

        # Generic text
        generic = ["click here", "learn more", "read more"]
        if any(g in text_lower for g in generic):
            issues.append("CTA is too generic - be specific about the benefit")

        # No benefit
        if not any(w in text_lower for w in self.POWER_WORDS):
            issues.append("No power words or benefit indicators")

        return issues

    def _generate_alternatives(self, text: str, issues: List[str]) -> List[str]:
        """Generate improved CTA versions."""
        alternatives = []
        text_lower = text.lower()

        # Base action detection
        if "submit" in text_lower or "click" in text_lower:
            alternatives.append("Get Started Free")
            alternatives.append("Claim Your Access")

        if "learn" in text_lower or "read" in text_lower:
            alternatives.append("Discover the Guide")
            alternatives.append("Get Free Tips")

        if "buy" in text_lower or "purchase" in text_lower:
            alternatives.append("Start Saving Now")
            alternatives.append("Get Best Price")

        if "download" in text_lower:
            alternatives.append("Download Free")
            alternatives.append("Get Your Copy")

        # Generic improvements
        if not alternatives:
            alternatives.extend([
                "Start Free Trial",
                "Get Instant Access",
                "Claim Your Spot",
            ])

        return alternatives[:3]

    def get_best_practices(self) -> List[str]:
        """Get CTA best practices checklist."""
        return [
            "Use action verbs: Get, Start, Try, Discover, Claim",
            "Keep to 2-5 words maximum",
            "Be specific about the benefit",
            "Create urgency with 'now', 'today', 'limited'",
            "Use first person: 'Get My Guide' vs 'Get Your Guide'",
            "Make it visually prominent (contrasting color)",
            "Place above the fold on key pages",
            "Repeat at bottom of long pages",
            "A/B test button color and text",
            "Ensure mobile-friendly size (min 44x44px)",
        ]
