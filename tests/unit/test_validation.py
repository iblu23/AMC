"""
test_validation.py
Unit tests for validation modules:
- runtime.validation.compliance
- runtime.validation.enforcement
- runtime.validation.pipeline
- runtime.validation.quality
- runtime.validation.risk
- runtime.validation.security
- infrastructure.compliance
"""

from __future__ import annotations

from datetime import datetime
from typing import Any, Dict, List, Set
from unittest.mock import MagicMock, Mock

import pytest

from infrastructure.compliance import (
    ComplianceChecker,
    ComplianceRule,
    GDPRCompliance,
    HIPAACompliance,
    SecurityCompliance,
)
from runtime.interfaces import Result, ValidationIssue, ValidationResult
from runtime.validation import (
    ASTSecurityAnalyzer,
    AccessibilityCompliance,
    BrandCompliance,
    CodeQualityGate,
    ComplianceChecker as RuntimeComplianceChecker,
    ComplianceReport,
    ComplianceRule as RuntimeComplianceRule,
    ComplianceSeverity,
    CoverageGate,
    DocumentationGate,
    EnforcementAction,
    EnforcementEngine,
    EnforcementRule,
    FailureHandler,
    FailureMode,
    FindingSeverity,
    PerformanceGate,
    PipelineConfig,
    PipelineStage,
    QualityAssurance,
    QualityGate,
    QualityReport,
    RiskAnalyzer,
    RiskCategory,
    RiskFactor,
    RiskLevel,
    RiskReport,
    SecurityFinding,
    SecurityReview,
    SecurityRule,
    StageResult,
    ValidationPipeline,
    VulnerabilityType,
)


@pytest.mark.unit
class TestSecurityValidation:
    """Tests for runtime.validation.security module."""

    def test_security_finding_creation(self):
        """Test creating security findings."""
        finding = SecurityFinding(
            finding_id="find-123",
            title="SQL Injection Risk",
            description="Potential SQL injection vulnerability",
            severity=FindingSeverity.HIGH,
            vulnerability_type=VulnerabilityType.SQL_INJECTION,
            file_path="src/api.py",
            line_number=42,
            code_snippet="query = f\"SELECT * FROM users WHERE id = {user_id}\"",
            remediation="Use parameterized queries",
        )
        assert finding.finding_id == "find-123"
        assert finding.severity == FindingSeverity.HIGH

    def test_finding_severity_enum(self):
        """Test finding severity enum values."""
        assert FindingSeverity.CRITICAL.value == "critical"
        assert FindingSeverity.HIGH.value == "high"
        assert FindingSeverity.MEDIUM.value == "medium"
        assert FindingSeverity.LOW.value == "low"
        assert FindingSeverity.INFO.value == "info"

    def test_vulnerability_type_enum(self):
        """Test vulnerability type enum values."""
        assert VulnerabilityType.SQL_INJECTION.value == "sql_injection"
        assert VulnerabilityType.XSS.value == "xss"
        assert VulnerabilityType.CSRF.value == "csrf"
        assert VulnerabilityType.HARDCODED_SECRET.value == "hardcoded_secret"
        assert VulnerabilityType.PATH_TRAVERSAL.value == "path_traversal"

    def test_security_rule_creation(self):
        """Test creating security rules."""
        rule = SecurityRule(
            rule_id="rule-123",
            name="No Hardcoded Secrets",
            description="Detects hardcoded API keys and passwords",
            pattern=r"(api[_-]?key|password|secret)\s*=\s*[\"'][^\"']+[\"']",
            severity=FindingSeverity.CRITICAL,
            vulnerability_type=VulnerabilityType.HARDCODED_SECRET,
        )
        assert rule.name == "No Hardcoded Secrets"
        assert rule.severity == FindingSeverity.CRITICAL

    def test_security_review_creation(self):
        """Test creating security reviews."""
        review = SecurityReview(
            review_id="rev-123",
            target="src/",
            findings=[
                SecurityFinding(
                    "f1",
                    "Issue 1",
                    "Description",
                    FindingSeverity.HIGH,
                    VulnerabilityType.XSS,
                    "file.py",
                    10,
                    "code",
                    "fix it",
                )
            ],
            reviewed_at=datetime.utcnow(),
            summary="Found 1 high severity issue",
        )
        assert len(review.findings) == 1
        assert review.summary == "Found 1 high severity issue"

    def test_ast_security_analyzer_creation(self):
        """Test AST security analyzer creation."""
        analyzer = ASTSecurityAnalyzer()
        assert analyzer is not None

    def test_security_review_score(self):
        """Test security review scoring."""
        review = SecurityReview(
            review_id="rev-1",
            target="src/",
            findings=[
                SecurityFinding(
                    "f1", "Issue", "Desc", FindingSeverity.CRITICAL, VulnerabilityType.XSS, "f.py", 1, "c", "r"
                ),
                SecurityFinding(
                    "f2", "Issue", "Desc", FindingSeverity.HIGH, VulnerabilityType.SQL_INJECTION, "f.py", 2, "c", "r"
                ),
            ],
            reviewed_at=datetime.utcnow(),
            summary="",
        )
        score = review.calculate_score()
        assert score > 0  # Should be some non-zero score

    def test_security_finding_priority_sorting(self):
        """Test that findings are sorted by severity."""
        findings = [
            SecurityFinding(
                "f1", "Low", "Desc", FindingSeverity.LOW, VulnerabilityType.XSS, "f.py", 1, "c", "r"
            ),
            SecurityFinding(
                "f2", "Critical", "Desc", FindingSeverity.CRITICAL, VulnerabilityType.XSS, "f.py", 2, "c", "r"
            ),
            SecurityFinding(
                "f3", "High", "Desc", FindingSeverity.HIGH, VulnerabilityType.XSS, "f.py", 3, "c", "r"
            ),
        ]
        sorted_findings = sorted(findings, key=lambda f: f.severity_priority)
        assert sorted_findings[0].severity == FindingSeverity.CRITICAL
        assert sorted_findings[1].severity == FindingSeverity.HIGH
        assert sorted_findings[2].severity == FindingSeverity.LOW


@pytest.mark.unit
class TestComplianceValidation:
    """Tests for runtime.validation.compliance module."""

    def test_compliance_rule_creation(self):
        """Test creating compliance rules."""
        rule = RuntimeComplianceRule(
            rule_id="rule-123",
            name="WCAG 2.1 AA",
            description="Web Content Accessibility Guidelines",
            category="accessibility",
            severity=ComplianceSeverity.ERROR,
            check_fn=lambda x: True,
        )
        assert rule.name == "WCAG 2.1 AA"
        assert rule.severity == ComplianceSeverity.ERROR

    def test_compliance_severity_enum(self):
        """Test compliance severity enum values."""
        assert ComplianceSeverity.CRITICAL.value == "critical"
        assert ComplianceSeverity.ERROR.value == "error"
        assert ComplianceSeverity.WARNING.value == "warning"
        assert ComplianceSeverity.INFO.value == "info"

    def test_compliance_report_creation(self):
        """Test creating compliance reports."""
        report = ComplianceReport(
            report_id="rep-123",
            target="src/",
            checks=[
                {"rule": "rule-1", "passed": True},
                {"rule": "rule-2", "passed": False, "message": "Failed"},
            ],
            passed_count=1,
            failed_count=1,
            generated_at=datetime.utcnow(),
        )
        assert report.passed_count == 1
        assert report.failed_count == 1

    def test_accessibility_compliance_creation(self):
        """Test accessibility compliance checker."""
        checker = AccessibilityCompliance()
        assert checker is not None

    def test_brand_compliance_creation(self):
        """Test brand compliance checker."""
        checker = BrandCompliance()
        assert checker is not None

    def test_security_compliance_creation(self):
        """Test security compliance checker."""
        checker = SecurityCompliance()
        assert checker is not None

    def test_compliance_checker_check(self):
        """Test running compliance checks."""
        checker = RuntimeComplianceChecker()
        rule = RuntimeComplianceRule(
            "r1",
            "Test Rule",
            "Test",
            "test",
            ComplianceSeverity.ERROR,
            lambda ctx: ctx.get("valid", False),
        )
        checker.register_rule(rule)

        result = checker.check({"valid": True})
        assert result.passed_count == 1
        assert result.failed_count == 0


@pytest.mark.unit
class TestEnforcement:
    """Tests for runtime.validation.enforcement module."""

    def test_enforcement_action_enum(self):
        """Test enforcement action enum values."""
        assert EnforcementAction.BLOCK.value == "block"
        assert EnforcementAction.WARN.value == "warn"
        assert EnforcementAction.LOG.value == "log"
        assert EnforcementAction.NOTIFY.value == "notify"

    def test_failure_mode_enum(self):
        """Test failure mode enum values."""
        assert FailureMode.FAIL_FAST.value == "fail_fast"
        assert FailureMode.FAIL_SAFE.value == "fail_safe"
        assert FailureMode.CONTINUE.value == "continue"
        assert FailureMode.DEGRADED.value == "degraded"

    def test_enforcement_rule_creation(self):
        """Test creating enforcement rules."""
        rule = EnforcementRule(
            rule_id="rule-123",
            name="Block SQL Injection",
            condition=lambda ctx: VulnerabilityType.SQL_INJECTION in ctx.get("issues", []),
            action=EnforcementAction.BLOCK,
            failure_mode=FailureMode.FAIL_FAST,
        )
        assert rule.name == "Block SQL Injection"
        assert rule.action == EnforcementAction.BLOCK

    def test_failure_handler_creation(self):
        """Test failure handler creation."""
        handler = FailureHandler(mode=FailureMode.FAIL_SAFE)
        assert handler.mode == FailureMode.FAIL_SAFE

    def test_enforcement_engine_creation(self):
        """Test enforcement engine creation."""
        engine = EnforcementEngine()
        assert engine is not None

    def test_enforcement_engine_evaluate(self):
        """Test enforcement engine evaluation."""
        engine = EnforcementEngine()
        rule = EnforcementRule(
            "r1",
            "Test",
            lambda ctx: ctx.get("block", False),
            EnforcementAction.BLOCK,
            FailureMode.FAIL_FAST,
        )
        engine.register_rule(rule)

        result = engine.evaluate({"block": True})
        assert result.action == EnforcementAction.BLOCK


@pytest.mark.unit
class TestValidationPipeline:
    """Tests for runtime.validation.pipeline module."""

    def test_pipeline_stage_creation(self):
        """Test creating pipeline stages."""
        stage = PipelineStage(
            stage_id="stage-1",
            name="Syntax Check",
            validator=lambda x: ValidationResult(True, []),
            required=True,
        )
        assert stage.name == "Syntax Check"
        assert stage.required

    def test_pipeline_config_creation(self):
        """Test creating pipeline configuration."""
        config = PipelineConfig(
            fail_fast=True,
            parallel_stages=False,
            timeout_seconds=300,
        )
        assert config.fail_fast
        assert not config.parallel_stages

    def test_stage_result_creation(self):
        """Test creating stage results."""
        result = StageResult(
            stage_id="stage-1",
            passed=True,
            duration_ms=1500,
            issues=[],
        )
        assert result.passed
        assert result.duration_ms == 1500

    def test_validation_pipeline_creation(self):
        """Test validation pipeline creation."""
        pipeline = ValidationPipeline()
        assert len(pipeline.stages) == 0

    def test_validation_pipeline_add_stage(self):
        """Test adding stages to pipeline."""
        pipeline = ValidationPipeline()
        stage = PipelineStage(
            "s1",
            "Test",
            lambda x: ValidationResult(True, []),
            True,
        )
        pipeline.add_stage(stage)
        assert len(pipeline.stages) == 1

    def test_validation_pipeline_execute(self):
        """Test pipeline execution."""
        pipeline = ValidationPipeline(config=PipelineConfig(fail_fast=False))

        pipeline.add_stage(
            PipelineStage(
                "s1",
                "Always Pass",
                lambda x: ValidationResult(True, []),
                True,
            )
        )
        pipeline.add_stage(
            PipelineStage(
                "s2",
                "Always Fail",
                lambda x: ValidationResult(False, [ValidationIssue("error", "test")]),
                False,
            )
        )

        result = pipeline.execute({"test": True})
        assert not result.is_valid
        assert len(result.stage_results) == 2


@pytest.mark.unit
class TestQualityAssurance:
    """Tests for runtime.validation.quality module."""

    def test_quality_gate_creation(self):
        """Test creating quality gates."""
        gate = QualityGate(
            gate_id="gate-1",
            name="Test Coverage",
            threshold=0.8,
            metric="coverage",
        )
        assert gate.name == "Test Coverage"
        assert gate.threshold == 0.8

    def test_code_quality_gate_creation(self):
        """Test creating code quality gates."""
        gate = CodeQualityGate(
            max_complexity=10,
            max_line_length=100,
            required_docstring=True,
        )
        assert gate.max_complexity == 10
        assert gate.max_line_length == 100

    def test_coverage_gate_creation(self):
        """Test creating coverage gates."""
        gate = CoverageGate(
            min_line_coverage=0.8,
            min_branch_coverage=0.7,
        )
        assert gate.min_line_coverage == 0.8
        assert gate.min_branch_coverage == 0.7

    def test_performance_gate_creation(self):
        """Test creating performance gates."""
        gate = PerformanceGate(
            max_latency_ms=500,
            max_memory_mb=512,
            max_cpu_percent=50.0,
        )
        assert gate.max_latency_ms == 500
        assert gate.max_memory_mb == 512

    def test_documentation_gate_creation(self):
        """Test creating documentation gates."""
        gate = DocumentationGate(
            min_coverage=0.9,
            require_api_docs=True,
            require_readme=True,
        )
        assert gate.min_coverage == 0.9
        assert gate.require_api_docs

    def test_quality_report_creation(self):
        """Test creating quality reports."""
        report = QualityReport(
            report_id="rep-123",
            gates=[
                {"gate": "coverage", "passed": True, "score": 0.85},
                {"gate": "complexity", "passed": False, "score": 0.6},
            ],
            overall_passed=False,
            generated_at=datetime.utcnow(),
        )
        assert not report.overall_passed
        assert len(report.gates) == 2

    def test_quality_assurance_check(self):
        """Test quality assurance checks."""
        qa = QualityAssurance()
        qa.register_gate(CoverageGate(min_line_coverage=0.9))

        # Should fail with low coverage
        result = qa.check({"line_coverage": 0.7})
        assert not result.overall_passed


@pytest.mark.unit
class TestRiskAnalysis:
    """Tests for runtime.validation.risk module."""

    def test_risk_level_enum(self):
        """Test risk level enum values."""
        assert RiskLevel.CRITICAL.value == "critical"
        assert RiskLevel.HIGH.value == "high"
        assert RiskLevel.MEDIUM.value == "medium"
        assert RiskLevel.LOW.value == "low"
        assert RiskLevel.MINIMAL.value == "minimal"

    def test_risk_category_enum(self):
        """Test risk category enum values."""
        assert RiskCategory.SECURITY.value == "security"
        assert RiskCategory.PERFORMANCE.value == "performance"
        assert RiskCategory.COMPLIANCE.value == "compliance"
        assert RiskCategory.OPERATIONAL.value == "operational"
        assert RiskCategory.FINANCIAL.value == "financial"

    def test_risk_factor_creation(self):
        """Test creating risk factors."""
        factor = RiskFactor(
            factor_id="risk-1",
            name="Data Breach",
            description="Potential data breach vulnerability",
            category=RiskCategory.SECURITY,
            level=RiskLevel.HIGH,
            probability=0.3,
            impact=0.9,
            mitigation="Implement encryption",
        )
        assert factor.name == "Data Breach"
        assert factor.score == 0.27  # probability * impact

    def test_risk_report_creation(self):
        """Test creating risk reports."""
        report = RiskReport(
            report_id="rep-123",
            target="System A",
            factors=[
                RiskFactor("r1", "Risk 1", "Desc", RiskCategory.SECURITY, RiskLevel.HIGH, 0.5, 0.8, "Mitigate"),
                RiskFactor("r2", "Risk 2", "Desc", RiskCategory.PERFORMANCE, RiskLevel.MEDIUM, 0.3, 0.5, "Fix"),
            ],
            overall_level=RiskLevel.HIGH,
            generated_at=datetime.utcnow(),
        )
        assert report.overall_level == RiskLevel.HIGH
        assert len(report.factors) == 2

    def test_risk_analyzer_creation(self):
        """Test risk analyzer creation."""
        analyzer = RiskAnalyzer()
        assert analyzer is not None

    def test_risk_analyzer_analyze(self):
        """Test risk analysis."""
        analyzer = RiskAnalyzer()

        def assess_security(ctx):
            return RiskFactor(
                "sec-1",
                "Security Risk",
                "Desc",
                RiskCategory.SECURITY,
                RiskLevel.HIGH if ctx.get("has_vuln") else RiskLevel.LOW,
                0.5,
                0.8,
                "Fix",
            )

        analyzer.register_assessor(assess_security)
        report = analyzer.analyze({"has_vuln": True})
        assert report.overall_level == RiskLevel.HIGH

    def test_risk_factor_sorting(self):
        """Test risk factor sorting by score."""
        factors = [
            RiskFactor("r1", "Low", "Desc", RiskCategory.SECURITY, RiskLevel.LOW, 0.1, 0.1, ""),
            RiskFactor("r2", "High", "Desc", RiskCategory.SECURITY, RiskLevel.HIGH, 0.8, 0.9, ""),
            RiskFactor("r3", "Medium", "Desc", RiskCategory.SECURITY, RiskLevel.MEDIUM, 0.5, 0.5, ""),
        ]
        sorted_factors = sorted(factors, key=lambda f: f.score, reverse=True)
        assert sorted_factors[0].name == "High"
        assert sorted_factors[1].name == "Medium"
        assert sorted_factors[2].name == "Low"


@pytest.mark.unit
class TestInfrastructureCompliance:
    """Tests for infrastructure.compliance module."""

    def test_gdpr_compliance_creation(self):
        """Test GDPR compliance checker creation."""
        gdpr = GDPRCompliance()
        assert gdpr is not None

    def test_hipaa_compliance_creation(self):
        """Test HIPAA compliance checker creation."""
        hipaa = HIPAACompliance()
        assert hipaa is not None

    def test_security_compliance_creation(self):
        """Test security compliance checker creation."""
        sec = SecurityCompliance()
        assert sec is not None

    def test_compliance_checker_rules(self):
        """Test compliance rule management."""
        checker = ComplianceChecker()
        rule = ComplianceRule(
            rule_id="r1",
            name="Test Rule",
            check=lambda ctx: ctx.get("valid", False),
            severity="error",
        )
        checker.add_rule(rule)
        assert len(checker.rules) == 1

    def test_compliance_checker_validate(self):
        """Test compliance validation."""
        checker = ComplianceChecker()
        checker.add_rule(
            ComplianceRule(
                "r1",
                "Required Field",
                lambda ctx: "field" in ctx,
                "error",
            )
        )

        result = checker.validate({"field": "present"})
        assert result.passed

        result = checker.validate({})
        assert not result.passed
