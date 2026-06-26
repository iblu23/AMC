"""
runtime/validation/
Security and Validation Framework for the 21-System Mesh

Provides:
- Security review and code analysis
- Compliance checking (security, accessibility, brand)
- Validation pipelines with stages
- Quality assurance gates
- Risk analysis and scoring
- Enforcement rules and failure handling

Architecture:
- SecurityReview: Code security analysis
- ComplianceChecker: Multi-dimensional compliance
- ValidationPipeline: Staged validation
- QualityAssurance: Quality gates
- RiskAnalyzer: Risk scoring
- Enforcement: Rule enforcement
"""

from runtime.validation.compliance import (
    AccessibilityCompliance,
    BrandCompliance,
    ComplianceChecker,
    ComplianceReport,
    ComplianceRule,
    ComplianceSeverity,
    SecurityCompliance,
)
from runtime.validation.enforcement import (
    EnforcementAction,
    EnforcementEngine,
    EnforcementRule,
    FailureHandler,
    FailureMode,
)
from runtime.validation.pipeline import (
    PipelineConfig,
    PipelineStage,
    StageResult,
    ValidationPipeline,
    ValidationResult,
)
from runtime.validation.quality import (
    CodeQualityGate,
    CoverageGate,
    DocumentationGate,
    PerformanceGate,
    QualityAssurance,
    QualityGate,
    QualityReport,
)
from runtime.validation.risk import (
    RiskAnalyzer,
    RiskCategory,
    RiskFactor,
    RiskLevel,
    RiskReport,
)
from runtime.validation.security import (
    ASTSecurityAnalyzer,
    FindingSeverity,
    SecurityFinding,
    SecurityReview,
    SecurityRule,
    VulnerabilityType,
)

__all__ = [
    # Security
    "SecurityReview",
    "SecurityFinding",
    "SecurityRule",
    "FindingSeverity",
    "VulnerabilityType",
    "ASTSecurityAnalyzer",
    # Compliance
    "ComplianceChecker",
    "ComplianceReport",
    "ComplianceRule",
    "ComplianceSeverity",
    "SecurityCompliance",
    "AccessibilityCompliance",
    "BrandCompliance",
    # Pipeline
    "ValidationPipeline",
    "ValidationResult",
    "PipelineStage",
    "StageResult",
    "PipelineConfig",
    # Quality
    "QualityAssurance",
    "QualityReport",
    "QualityGate",
    "CodeQualityGate",
    "CoverageGate",
    "PerformanceGate",
    "DocumentationGate",
    # Risk
    "RiskAnalyzer",
    "RiskReport",
    "RiskLevel",
    "RiskCategory",
    "RiskFactor",
    # Enforcement
    "EnforcementEngine",
    "EnforcementRule",
    "EnforcementAction",
    "FailureHandler",
    "FailureMode",
]

__version__ = "2026.06.16"
