from __future__ import annotations

import logging
import re
import threading
from dataclasses import dataclass
from enum import Enum
from typing import Dict, List, Optional, Tuple

from infrastructure.safe_tools import SafeToolError


class ComplianceTier(str, Enum):
    STANDARD = "standard"
    GDPR = "gdpr"
    HIPAA = "hipaa"


PatternReplacement = Tuple[str, str]
CompiledPatternReplacement = Tuple[re.Pattern[str], str]


_BASE_PII_PATTERNS: List[PatternReplacement] = [
    (r"\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Z|a-z]{2,}\b", "[EMAIL_REDACTED]"),
    (r"\b(?:\+\d{1,3}[-.\s]?)?\(?\d{2,4}\)?[-.\s]?\d{3,4}[-.\s]?\d{3,4}\b", "[PHONE_REDACTED]"),
    (r"\b\d{3}-\d{2}-\d{4}\b", "[SSN_REDACTED]"),
    (r"\b(?:\d{4}[-\s]?){3}\d{4}\b", "[CARD_REDACTED]"),
    (r"\b\d{11}\b", "[PESEL_REDACTED]"),
    (r"(?i)\b(?:dob|date of birth)\s*[:=]?\s*(?:\d{4}-\d{2}-\d{2}|\d{2}[/-]\d{2}[/-]\d{4})\b", "[DOB_REDACTED]"),
    (r"(?i)\b(?:medical record(?: number)?|mrn|insurance(?:[_\s-]?(?:id|number))|policy(?: number)?|member id|diagnosis)\s*[:=]\s*[^\n;,]{3,}", "[MEDICAL_CONTEXT_REDACTED]"),
    (r"\b\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3}\b", "[IP_REDACTED]"),
]

_GDPR_EXTRA_PII_PATTERNS: List[PatternReplacement] = [
    (r"(?i)\b(?:address|street|postcode|postal code|city)\s*[:=]\s*[^\n;,]{3,}", "[ADDRESS_REDACTED]"),
    (r"(?i)\b(?:session[_\s-]?id|cookie[_\s-]?id|visitor[_\s-]?id)\s*[:=]\s*[A-Za-z0-9_-]{6,}", "[SESSION_REDACTED]"),
]

_HIPAA_EXTRA_PII_PATTERNS: List[PatternReplacement] = [
    (r"(?i)\b(?:icd-?10|cpt|rxnorm|prescription|medication|lab result|procedure code)\s*[:=]?\s*[^\n;,]{2,}", "[CLINICAL_CODE_REDACTED]"),
    (r"(?i)\b(?:attending physician|patient name|encounter id|chart id)\s*[:=]\s*[^\n;,]{2,}", "[PHI_REDACTED]"),
]

_SECRET_PATTERNS: List[PatternReplacement] = [
    (r"(?i)(?:api[_-]?key|apikey|secret[_-]?key|access[_-]?token|auth[_-]?token)\s*[:=]\s*['\"]?([A-Za-z0-9_\-/.+=]{20,})['\"]?", "[SECRET_REDACTED]"),
    (r"\b(?:AKIA|ABIA|ACCA|ASIA)[A-Z0-9]{16}\b", "[AWS_KEY_REDACTED]"),
    (r"(?i)aws[_-]?secret[_-]?access[_-]?key\s*[:=]\s*['\"]?([A-Za-z0-9/+=]{40})['\"]?", "[AWS_SECRET_REDACTED]"),
    (r"\b(?:ghp|gho|ghu|ghs|ghr)_[A-Za-z0-9_]{36,}\b", "[GITHUB_TOKEN_REDACTED]"),
    (r"\bsk-[A-Za-z0-9]{20,}\b", "[OPENAI_KEY_REDACTED]"),
    (r"(?i)Bearer\s+[A-Za-z0-9_\-/.+=]{20,}", "[BEARER_TOKEN_REDACTED]"),
    (r"(?i)(?:postgres|mysql|mongodb)://[^:]+:[^@]+@", "[DB_CONN_REDACTED]://"),
    (r"(?i)^(?:DATABASE_URL|OPENAI_API_KEY|SECRET_KEY|JWT_SECRET|API_SECRET|NEON_DATABASE_URL|NEXTAUTH_SECRET|ENCRYPTION_KEY)\s*=\s*.+$", "[ENV_SECRET_REDACTED]"),
]

_DANGEROUS_COMMANDS: List[Tuple[str, str]] = [
    (r"\brm\s+(-[a-zA-Z]*r[a-zA-Z]*f|--recursive)\b", "Recursive delete (rm -rf)"),
    (r"\brm\s+-[a-zA-Z]*f[a-zA-Z]*r\b", "Recursive delete (rm -fr)"),
    (r"\bsudo\b", "Privilege escalation (sudo)"),
    (r"\bchmod\s+777\b", "World-writable permissions"),
    (r"\bcurl\b.*\|\s*(?:ba)?sh\b", "Remote code execution (curl|sh)"),
    (r"\bwget\b.*\|\s*(?:ba)?sh\b", "Remote code execution (wget|sh)"),
    (r"\beval\b", "Dynamic code execution (eval)"),
    (r"\bexec\b", "Process replacement (exec)"),
    (r"\bdd\s+if=", "Low-level disk write (dd)"),
    (r"\bmkfs\b", "Filesystem format (mkfs)"),
    (r":\(\)\s*{\s*:\|:\s*&\s*}\s*;", "Fork bomb"),
    (r"\b>\s*/dev/sd[a-z]", "Direct disk write"),
    (r"\bnc\s+-[a-zA-Z]*l", "Network listener (nc -l)"),
    (r"\bpython[23]?\s+-m\s+http\.server\b", "HTTP server"),
    (r"\bnmap\b", "Port scanning (nmap)"),
    (r"\btcpdump\b", "Network capture (tcpdump)"),
    (r"\biptables\b", "Firewall modification (iptables)"),
    (r"\bsshpass\b", "SSH password bypass"),
    (r"\b/etc/shadow\b", "Shadow file access"),
    (r"\b/etc/passwd\b", "Passwd file access"),
]

_NETWORK_COMMANDS: List[Tuple[str, str]] = [
    (r"\bcurl\b", "curl"),
    (r"\bwget\b", "wget"),
    (r"\bfetch\b", "fetch"),
    (r"\bhttp\b", "httpie"),
    (r"\bnc\b", "netcat"),
    (r"\btelnet\b", "telnet"),
    (r"\bssh\b", "ssh"),
    (r"\bscp\b", "scp"),
    (r"\brsync\b", "rsync"),
    (r"\bftp\b", "ftp"),
    (r"\bgit\s+(?:clone|pull|push|fetch)\b", "git network"),
    (r"\bnpm\s+(?:publish|login|adduser|install|ci)\b", "npm network/install"),
    (r"\bpip\s+install\b", "pip install"),
]


def _compile_patterns(patterns: List[PatternReplacement], flags: int = re.IGNORECASE) -> List[CompiledPatternReplacement]:
    return [(re.compile(pattern, flags), replacement) for pattern, replacement in patterns]


_COMPILED_SECRET_PATTERNS = _compile_patterns(_SECRET_PATTERNS, re.MULTILINE)
_COMPILED_DANGEROUS_COMMANDS = [(re.compile(pattern), desc) for pattern, desc in _DANGEROUS_COMMANDS]
_COMPILED_NETWORK_COMMANDS = [(re.compile(pattern), desc) for pattern, desc in _NETWORK_COMMANDS]


@dataclass(frozen=True)
class CompliancePolicy:
    tier: ComplianceTier
    allow_vectorstore_indexing: bool
    intermediate_scrubbing: bool
    network_allowlist: tuple[str, ...]
    pii_patterns: tuple[CompiledPatternReplacement, ...]


def _policy_for_tier(tier: ComplianceTier) -> CompliancePolicy:
    standard_allowlist = (
        "npm install",
        "npm ci",
        "npm run",
        "npx",
        "git status",
        "git log",
        "git diff",
        "git branch",
    )
    gdpr_allowlist = (
        "npm ci",
        "npm run",
        "npx",
        "git status",
        "git log",
        "git diff",
        "git branch",
    )
    hipaa_allowlist = (
        "npm run",
        "git status",
        "git log",
        "git diff",
        "git branch",
    )

    if tier is ComplianceTier.GDPR:
        return CompliancePolicy(
            tier=tier,
            allow_vectorstore_indexing=False,
            intermediate_scrubbing=True,
            network_allowlist=gdpr_allowlist,
            pii_patterns=tuple(_compile_patterns(_BASE_PII_PATTERNS + _GDPR_EXTRA_PII_PATTERNS)),
        )
    if tier is ComplianceTier.HIPAA:
        return CompliancePolicy(
            tier=tier,
            allow_vectorstore_indexing=False,
            intermediate_scrubbing=True,
            network_allowlist=hipaa_allowlist,
            pii_patterns=tuple(_compile_patterns(_BASE_PII_PATTERNS + _HIPAA_EXTRA_PII_PATTERNS)),
        )
    return CompliancePolicy(
        tier=tier,
        allow_vectorstore_indexing=True,
        intermediate_scrubbing=False,
        network_allowlist=standard_allowlist,
        pii_patterns=tuple(_compile_patterns(_BASE_PII_PATTERNS)),
    )


def parse_compliance_tier(value: str | ComplianceTier) -> ComplianceTier:
    if isinstance(value, ComplianceTier):
        return value
    normalized = (value or ComplianceTier.STANDARD.value).strip().lower()
    return ComplianceTier(normalized)


def allows_vectorstore_indexing(value: str | ComplianceTier) -> bool:
    return _policy_for_tier(parse_compliance_tier(value)).allow_vectorstore_indexing


def scrub_pii(text: str, tier: str | ComplianceTier = ComplianceTier.STANDARD) -> str:
    result = text
    for pattern, replacement in _policy_for_tier(parse_compliance_tier(tier)).pii_patterns:
        result = pattern.sub(replacement, result)
    return result


def scrub_secrets(text: str) -> str:
    result = text
    for pattern, replacement in _COMPILED_SECRET_PATTERNS:
        result = pattern.sub(replacement, result)
    return result


def check_secret_exfiltration(text: str) -> Optional[str]:
    for pattern, label in _COMPILED_SECRET_PATTERNS:
        if pattern.search(text):
            return f"Secret exfiltration blocked: {label} pattern detected"
    return None


def check_dangerous_command(cmd: str) -> Optional[str]:
    for pattern, desc in _COMPILED_DANGEROUS_COMMANDS:
        if pattern.search(cmd):
            return desc
    return None


def check_network_restriction(
    cmd: str,
    tier: str | ComplianceTier = ComplianceTier.STANDARD,
) -> Optional[str]:
    cmd_stripped = cmd.strip()
    policy = _policy_for_tier(parse_compliance_tier(tier))
    for allowed in policy.network_allowlist:
        if cmd_stripped == allowed or cmd_stripped.startswith(allowed + " "):
            return None
    for pattern, desc in _COMPILED_NETWORK_COMMANDS:
        if pattern.search(cmd):
            return f"Network access restricted: {desc}"
    return None


class ComplianceGuard:
    def __init__(
        self,
        tier: str | ComplianceTier = ComplianceTier.STANDARD,
        *,
        logger: Optional[logging.Logger] = None,
    ) -> None:
        self._policy = _policy_for_tier(parse_compliance_tier(tier))
        self._blocked_count = 0
        self._scrubbed_count = 0
        self._lock = threading.Lock()
        self._logger = logger or logging.getLogger("amc.compliance")

    @property
    def compliance_class(self) -> str:
        return self._policy.tier.value

    @property
    def allow_vectorstore_indexing(self) -> bool:
        return self._policy.allow_vectorstore_indexing

    def scrub_output(self, text: str) -> str:
        original = text
        text = scrub_pii(text, self._policy.tier)
        text = scrub_secrets(text)
        if text != original:
            with self._lock:
                self._scrubbed_count += 1
            self._logger.info("ComplianceGuard: scrubbed output for %s tier", self.compliance_class)
        return text

    def scrub_intermediate_output(self, text: str) -> str:
        if not self._policy.intermediate_scrubbing:
            return text
        return self.scrub_output(text)

    def check_command(self, cmd: str) -> None:
        danger = check_dangerous_command(cmd)
        if danger:
            with self._lock:
                self._blocked_count += 1
            self._logger.warning("ComplianceGuard blocked dangerous command: %s — %s", cmd, danger)
            raise SafeToolError(f"Blocked: {danger}")

        net = check_network_restriction(cmd, self._policy.tier)
        if net:
            with self._lock:
                self._blocked_count += 1
            self._logger.warning("ComplianceGuard blocked network command: %s — %s", cmd, net)
            raise SafeToolError(f"Blocked: {net}")

    def check_output_for_secrets(self, text: str) -> str:
        warning = check_secret_exfiltration(text)
        if warning:
            with self._lock:
                self._blocked_count += 1
            self._logger.warning("ComplianceGuard: %s", warning)
            return scrub_secrets(text)
        return text

    def health(self) -> Dict[str, object]:
        with self._lock:
            return {
                "tier": self.compliance_class,
                "blocked_count": self._blocked_count,
                "scrubbed_count": self._scrubbed_count,
                "pii_patterns": len(self._policy.pii_patterns),
                "secret_patterns": len(_COMPILED_SECRET_PATTERNS),
                "dangerous_patterns": len(_COMPILED_DANGEROUS_COMMANDS),
                "network_patterns": len(_COMPILED_NETWORK_COMMANDS),
                "vectorstore_indexing": self._policy.allow_vectorstore_indexing,
            }