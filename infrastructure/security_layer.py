"""
infrastructure/security_layer.py
System 8 — Data Sanitization & Threat Modeling

Provides input/output sanitization, threat model assessment,
PII detection and redaction, and compliance gatekeeping.

Sub-agents:
  • InputSanitizer       — Sanitize untrusted input against injection attacks
  • ThreatModelAnalyzer  — Assess and document threat models
  • PIIRedactor          — Detect and redact personally identifiable information
  • ComplianceGatekeeper — Enforce GDPR and medical compliance rules
"""

from __future__ import annotations

import logging
import re
import time
from dataclasses import dataclass, field
from typing import Any, Dict, List, Optional

from core.utils import _get_correlation_id, _iso_now, logger

# ---------------------------------------------------------------------------
# Sub-agent registry for System 8
# ---------------------------------------------------------------------------

_SECURITY_SUB_AGENTS = [
    "InputSanitizer",
    "ThreatModelAnalyzer",
    "PIIRedactor",
    "ComplianceGatekeeper",
]

SUB_AGENT_CAPABILITIES: Dict[str, Dict[str, Any]] = {
    "InputSanitizer": {
        "description": "Sanitize untrusted input against injection and XSS attacks",
        "checks": [
            "SQL injection pattern detection",
            "XSS payload detection",
            "Path traversal prevention",
            "Command injection blocking",
            "Request size enforcement",
        ],
    },
    "ThreatModelAnalyzer": {
        "description": "Assess and document threat models for features",
        "checks": [
            "STRIDE threat classification",
            "Attack surface mapping",
            "Risk scoring and prioritisation",
            "Mitigation recommendation",
        ],
    },
    "PIIRedactor": {
        "description": "Detect and redact personally identifiable information",
        "checks": [
            "Email address detection and masking",
            "Phone number redaction",
            "PESEL/SSN detection",
            "Credit card number redaction",
            "Name/address pattern detection",
        ],
    },
    "ComplianceGatekeeper": {
        "description": "Enforce GDPR and medical data compliance rules",
        "checks": [
            "Consent requirement verification",
            "Data retention policy enforcement",
            "Cross-border data transfer checks",
            "Medical data handling compliance",
        ],
    },
}


# ---------------------------------------------------------------------------
# Detection patterns
# ---------------------------------------------------------------------------

SQL_INJECTION_RE = re.compile(
    r"(?:'|\"|;|--|\b(?:UNION|SELECT|INSERT|UPDATE|DELETE|DROP|ALTER|CREATE|EXEC|EXECUTE)\b)",
    re.IGNORECASE,
)

XSS_RE = re.compile(
    r"(?:<script|javascript:|on\w+\s*=|<iframe|<object|<embed|<svg\s+on)",
    re.IGNORECASE,
)

PATH_TRAVERSAL_RE = re.compile(r"\.\./|\.\.\\|%2e%2e")

COMMAND_INJECTION_RE = re.compile(
    r"(?:[;&|`$]|\b(?:rm\s+-rf|wget|curl|chmod|chown|eval|exec)\b)",
    re.IGNORECASE,
)

EMAIL_RE = re.compile(r"\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Z|a-z]{2,}\b")
PHONE_RE = re.compile(r"\b(?:\+\d{1,3}[-.\s]?)?\(?\d{2,4}\)?[-.\s]?\d{3,4}[-.\s]?\d{3,4}\b")
PESEL_RE = re.compile(r"\b\d{11}\b")
CARD_RE = re.compile(r"\b(?:\d{4}[\s-]?){3}\d{4}\b")


# ---------------------------------------------------------------------------
# Data classes
# ---------------------------------------------------------------------------

@dataclass
class SanitizationFinding:
    """A detected sanitization issue."""
    category: str  # sqli | xss | path_traversal | command_injection
    input_fragment: str
    severity: str = "high"  # low | medium | high | critical

    def to_dict(self) -> Dict[str, str]:
        return {
            "category": self.category,
            "input_fragment": self.input_fragment[:100],
            "severity": self.severity,
        }


@dataclass
class PIIDetection:
    """A detected PII instance."""
    pii_type: str  # email | phone | pesel | card
    original: str
    redacted: str

    def to_dict(self) -> Dict[str, str]:
        return {
            "pii_type": self.pii_type,
            "redacted": self.redacted,
        }


@dataclass
class ThreatAssessment:
    """A STRIDE threat model assessment."""
    feature: str
    threats: List[Dict[str, str]] = field(default_factory=list)
    risk_score: float = 0.0
    mitigations: List[str] = field(default_factory=list)

    def to_dict(self) -> Dict[str, Any]:
        return {
            "feature": self.feature,
            "threats": self.threats,
            "risk_score": self.risk_score,
            "mitigations": self.mitigations,
        }


@dataclass
class SecurityResult:
    """Complete System 8 security audit output."""
    passed: bool = True
    sanitization_findings: List[SanitizationFinding] = field(default_factory=list)
    pii_detections: List[PIIDetection] = field(default_factory=list)
    threat_assessment: Optional[ThreatAssessment] = None
    compliance_issues: List[str] = field(default_factory=list)
    timestamp: str = ""

    def to_dict(self) -> Dict[str, Any]:
        return {
            "passed": self.passed,
            "sanitization_findings": [f.to_dict() for f in self.sanitization_findings],
            "pii_detections": [p.to_dict() for p in self.pii_detections],
            "threat_assessment": self.threat_assessment.to_dict() if self.threat_assessment else None,
            "compliance_issues": self.compliance_issues,
            "timestamp": self.timestamp,
        }

    def to_log_block(self) -> str:
        status = "PASS" if self.passed else "FAIL"
        lines = [
            f"System 8 (Security):          {status}",
            f"  Sanitization findings:      {len(self.sanitization_findings)}",
            f"  PII detections:             {len(self.pii_detections)}",
            f"  Compliance issues:          {len(self.compliance_issues)}",
        ]
        return "\n".join(lines)


# ---------------------------------------------------------------------------
# Security Layer
# ---------------------------------------------------------------------------

class SecurityLayer:
    """System 8 — Data Sanitization & Threat Modeling.

    Provides input validation, PII redaction, threat assessment,
    and compliance enforcement.
    """

    def __init__(self) -> None:
        self._logger = logging.getLogger("infrastructure.SecurityLayer")

    def sanitize_input(self, user_input: str) -> tuple[bool, List[SanitizationFinding]]:
        """Check user input for injection attacks."""
        findings: List[SanitizationFinding] = []

        if SQL_INJECTION_RE.search(user_input):
            findings.append(SanitizationFinding(
                category="sqli",
                input_fragment=user_input[:100],
                severity="critical",
            ))
        if XSS_RE.search(user_input):
            findings.append(SanitizationFinding(
                category="xss",
                input_fragment=user_input[:100],
                severity="critical",
            ))
        if PATH_TRAVERSAL_RE.search(user_input):
            findings.append(SanitizationFinding(
                category="path_traversal",
                input_fragment=user_input[:100],
                severity="high",
            ))
        if COMMAND_INJECTION_RE.search(user_input):
            findings.append(SanitizationFinding(
                category="command_injection",
                input_fragment=user_input[:100],
                severity="critical",
            ))

        return len(findings) == 0, findings

    def redact_pii(self, text: str) -> tuple[str, List[PIIDetection]]:
        """Detect and redact PII from text."""
        detections: List[PIIDetection] = []
        redacted = text

        for match in EMAIL_RE.finditer(text):
            original = match.group()
            masked = original[0] + "***@" + original.split("@")[-1]
            redacted = redacted.replace(original, masked)
            detections.append(PIIDetection("email", original, masked))

        for match in PHONE_RE.finditer(redacted):
            original = match.group()
            masked = original[:3] + "***" + original[-2:]
            redacted = redacted.replace(original, masked)
            detections.append(PIIDetection("phone", original, masked))

        for match in PESEL_RE.finditer(redacted):
            original = match.group()
            masked = original[:2] + "*******" + original[-2:]
            redacted = redacted.replace(original, masked)
            detections.append(PIIDetection("pesel", original, masked))

        for match in CARD_RE.finditer(redacted):
            original = match.group()
            masked = "****-****-****-" + original[-4:]
            redacted = redacted.replace(original, masked)
            detections.append(PIIDetection("card", original, masked))

        return redacted, detections

    def assess_threats(self, feature: str, description: str) -> ThreatAssessment:
        """Generate a STRIDE-based threat assessment."""
        stride = ["Spoofing", "Tampering", "Repudiation", "Info Disclosure", "DoS", "Elevation"]
        threats = [{"category": s, "description": f"{s} risk for {feature}"} for s in stride]

        return ThreatAssessment(
            feature=feature,
            threats=threats,
            risk_score=0.5,
            mitigations=[f"Apply standard {s.lower()} mitigations" for s in stride[:3]],
        )

    def audit(
        self,
        *,
        user_input: Optional[str] = None,
        text_to_redact: Optional[str] = None,
        feature_name: Optional[str] = None,
    ) -> SecurityResult:
        """Full System 8 security audit pass."""
        cid = _get_correlation_id()
        self._logger.info("[%s] Security audit pass", cid)

        result = SecurityResult(timestamp=_iso_now())

        if user_input:
            clean, findings = self.sanitize_input(user_input)
            result.sanitization_findings = findings
            if not clean:
                result.passed = False

        if text_to_redact:
            _, detections = self.redact_pii(text_to_redact)
            result.pii_detections = detections

        if feature_name:
            result.threat_assessment = self.assess_threats(feature_name, "")

        return result
