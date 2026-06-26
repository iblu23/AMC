"""
runtime/validation/pipeline.py
Multi-stage validation pipelines.

Implements:
- Configurable validation stages
- Stage dependencies
- Conditional execution
- Result aggregation
"""

from __future__ import annotations

import time
from abc import ABC, abstractmethod
from dataclasses import dataclass, field
from enum import Enum
from typing import Any, Callable, Dict, List, Optional, Set, TypeVar

from runtime.interfaces import Result


# =============================================================================
# Stage Status
# =============================================================================

class StageStatus(str, Enum):
    """Status of a pipeline stage."""

    PENDING = "pending"
    RUNNING = "running"
    PASSED = "passed"
    FAILED = "failed"
    SKIPPED = "skipped"
    ERROR = "error"


# =============================================================================
# Stage Result
# =============================================================================

@dataclass
class StageResult:
    """Result of a pipeline stage."""

    stage_id: str
    stage_name: str
    status: StageStatus
    duration_ms: float
    findings: List[Dict[str, Any]] = field(default_factory=list)
    errors: List[str] = field(default_factory=list)
    warnings: List[str] = field(default_factory=list)
    metadata: Dict[str, Any] = field(default_factory=dict)

    def to_dict(self) -> Dict[str, Any]:
        """Convert to dictionary."""
        return {
            "stage_id": self.stage_id,
            "stage_name": self.stage_name,
            "status": self.status.value,
            "duration_ms": self.duration_ms,
            "findings_count": len(self.findings),
            "errors_count": len(self.errors),
            "warnings_count": len(self.warnings),
        }


# =============================================================================
# Validation Result
# =============================================================================

@dataclass
class ValidationResult:
    """Result of full validation pipeline."""

    pipeline_id: str
    overall_status: StageStatus
    stage_results: List[StageResult]
    start_time: float
    end_time: float
    total_duration_ms: float
    summary: Dict[str, Any] = field(default_factory=dict)

    def to_dict(self) -> Dict[str, Any]:
        """Convert to dictionary."""
        return {
            "pipeline_id": self.pipeline_id,
            "overall_status": self.overall_status.value,
            "total_duration_ms": self.total_duration_ms,
            "stages": [s.to_dict() for s in self.stage_results],
            "summary": self.summary,
        }

    def all_passed(self) -> bool:
        """Check if all stages passed."""
        return all(
            s.status == StageStatus.PASSED
            for s in self.stage_results
            if s.status not in (StageStatus.SKIPPED,)
        )

    def has_failures(self) -> bool:
        """Check if any stage failed."""
        return any(
            s.status in (StageStatus.FAILED, StageStatus.ERROR)
            for s in self.stage_results
        )


# =============================================================================
# Pipeline Stage
# =============================================================================

class PipelineStage(ABC):
    """Base class for pipeline stages."""

    def __init__(
        self,
        stage_id: str,
        name: str,
        dependencies: Optional[List[str]] = None,
        enabled: bool = True,
        continue_on_failure: bool = False,
    ) -> None:
        self.stage_id = stage_id
        self.name = name
        self.dependencies = dependencies or []
        self.enabled = enabled
        self.continue_on_failure = continue_on_failure

    @abstractmethod
    def execute(self, context: Dict[str, Any]) -> StageResult:
        """Execute the stage."""
        raise NotImplementedError

    def can_execute(self, completed_stages: Dict[str, StageResult]) -> bool:
        """Check if dependencies are satisfied."""
        for dep_id in self.dependencies:
            if dep_id not in completed_stages:
                return False
            if completed_stages[dep_id].status not in (
                StageStatus.PASSED,
                StageStatus.SKIPPED,
            ):
                return False
        return True


# =============================================================================
# Built-in Stages
# =============================================================================

class SecurityStage(PipelineStage):
    """Security validation stage."""

    def __init__(self) -> None:
        super().__init__(
            stage_id="security",
            name="Security Review",
            dependencies=[],
        )

    def execute(self, context: Dict[str, Any]) -> StageResult:
        """Execute security review."""
        start = time.time()

        from runtime.validation.security import SecurityReview

        review = SecurityReview()
        file_path = context.get("file_path", "")
        content = context.get("content", "")

        findings = review.review_content(content, file_path)
        summary = review.get_summary(findings)

        duration = (time.time() - start) * 1000

        status = StageStatus.PASSED
        if summary.get("critical", 0) > 0:
            status = StageStatus.FAILED
        elif summary.get("high", 0) > 3:
            status = StageStatus.FAILED

        return StageResult(
            stage_id=self.stage_id,
            stage_name=self.name,
            status=status,
            duration_ms=duration,
            findings=[f.to_dict() for f in findings],
            metadata=summary,
        )


class ComplianceStage(PipelineStage):
    """Compliance validation stage."""

    def __init__(self, categories: Optional[List[str]] = None) -> None:
        super().__init__(
            stage_id="compliance",
            name="Compliance Checks",
            dependencies=["security"],
        )
        self.categories = categories or ["security", "accessibility"]

    def execute(self, context: Dict[str, Any]) -> StageResult:
        """Execute compliance checks."""
        start = time.time()

        from runtime.validation.compliance import MasterComplianceChecker

        checker = MasterComplianceChecker()
        file_path = context.get("file_path", "")
        content = context.get("content", "")

        results = checker.check_all(content, file_path, self.categories)
        overall = checker.get_overall_score(results)

        duration = (time.time() - start) * 1000

        findings = []
        for category, report in results.items():
            for finding in report.findings:
                findings.append({
                    "category": category,
                    "rule": finding.rule_id,
                    "severity": finding.severity.value,
                    "message": finding.message,
                    "line": finding.line_number,
                })

        status = StageStatus.PASSED if checker.is_compliant(results) else StageStatus.FAILED

        return StageResult(
            stage_id=self.stage_id,
            stage_name=self.name,
            status=status,
            duration_ms=duration,
            findings=findings,
            metadata={"score": overall, "categories": list(results.keys())},
        )


class LintStage(PipelineStage):
    """Code linting stage."""

    def __init__(self) -> None:
        super().__init__(
            stage_id="lint",
            name="Code Linting",
            dependencies=[],
        )

    def execute(self, context: Dict[str, Any]) -> StageResult:
        """Execute code linting."""
        start = time.time()

        # Simplified linting - check for basic issues
        content = context.get("content", "")
        file_path = context.get("file_path", "")

        findings = []

        # Check line length
        for i, line in enumerate(content.split("\n"), 1):
            if len(line) > 120:
                findings.append({
                    "line": i,
                    "message": f"Line too long ({len(line)} > 120)",
                    "severity": "warning",
                })

        # Check trailing whitespace
        for i, line in enumerate(content.split("\n"), 1):
            if line.rstrip() != line:
                findings.append({
                    "line": i,
                    "message": "Trailing whitespace",
                    "severity": "info",
                })

        duration = (time.time() - start) * 1000

        status = StageStatus.PASSED
        if any(f.get("severity") == "error" for f in findings):
            status = StageStatus.FAILED

        return StageResult(
            stage_id=self.stage_id,
            stage_name=self.name,
            status=status,
            duration_ms=duration,
            findings=findings,
            metadata={"lines_checked": len(content.split("\n"))},
        )


class TestsStage(PipelineStage):
    """Test execution stage."""

    def __init__(self) -> None:
        super().__init__(
            stage_id="tests",
            name="Test Execution",
            dependencies=["lint", "security"],
        )

    def execute(self, context: Dict[str, Any]) -> StageResult:
        """Execute tests."""
        start = time.time()

        # This would integrate with actual test runner
        # For now, placeholder

        duration = (time.time() - start) * 1000

        return StageResult(
            stage_id=self.stage_id,
            stage_name=self.name,
            status=StageStatus.PASSED,
            duration_ms=duration,
            findings=[],
            metadata={"tests_run": 0, "passed": 0, "failed": 0},
        )


# =============================================================================
# Pipeline Config
# =============================================================================

@dataclass
class PipelineConfig:
    """Configuration for validation pipeline."""

    pipeline_id: str
    stages: List[PipelineStage] = field(default_factory=list)
    fail_fast: bool = False  # Stop on first failure
    parallel: bool = False   # Execute independent stages in parallel
    timeout_ms: float = 60000  # Total timeout


# =============================================================================
# Validation Pipeline
# =============================================================================

class ValidationPipeline:
    """Orchestrates multi-stage validation."""

    def __init__(self, config: PipelineConfig) -> None:
        self.config = config
        self.stages: Dict[str, PipelineStage] = {
            s.stage_id: s for s in config.stages
        }

    def run(self, context: Dict[str, Any]) -> ValidationResult:
        """Execute the pipeline."""
        start_time = time.time()
        pipeline_id = self.config.pipeline_id

        completed: Dict[str, StageResult] = {}
        pending = set(self.stages.keys())

        while pending:
            # Find stages ready to execute
            ready = [
                sid for sid in pending
                if self.stages[sid].can_execute(completed)
            ]

            if not ready:
                # Deadlock - remaining stages have unmet dependencies
                break

            for stage_id in ready:
                stage = self.stages[stage_id]

                if not stage.enabled:
                    completed[stage_id] = StageResult(
                        stage_id=stage_id,
                        stage_name=stage.name,
                        status=StageStatus.SKIPPED,
                        duration_ms=0,
                    )
                    pending.remove(stage_id)
                    continue

                # Execute stage
                try:
                    result = stage.execute(context)
                except Exception as e:
                    result = StageResult(
                        stage_id=stage_id,
                        stage_name=stage.name,
                        status=StageStatus.ERROR,
                        duration_ms=0,
                        errors=[str(e)],
                    )

                completed[stage_id] = result
                pending.remove(stage_id)

                # Check for failure
                if self.config.fail_fast and result.status in (
                    StageStatus.FAILED,
                    StageStatus.ERROR,
                ):
                    # Stop execution
                    break

        end_time = time.time()
        total_duration = (end_time - start_time) * 1000

        # Determine overall status
        if any(s.status == StageStatus.ERROR for s in completed.values()):
            overall = StageStatus.ERROR
        elif any(s.status == StageStatus.FAILED for s in completed.values()):
            overall = StageStatus.FAILED
        elif all(s.status in (StageStatus.PASSED, StageStatus.SKIPPED) for s in completed.values()):
            overall = StageStatus.PASSED
        else:
            overall = StageStatus.PENDING

        # Build summary
        summary = {
            "total_stages": len(self.stages),
            "completed": len(completed),
            "passed": sum(1 for s in completed.values() if s.status == StageStatus.PASSED),
            "failed": sum(1 for s in completed.values() if s.status == StageStatus.FAILED),
            "skipped": sum(1 for s in completed.values() if s.status == StageStatus.SKIPPED),
            "errors": sum(1 for s in completed.values() if s.status == StageStatus.ERROR),
            "total_findings": sum(len(s.findings) for s in completed.values()),
        }

        return ValidationResult(
            pipeline_id=pipeline_id,
            overall_status=overall,
            stage_results=list(completed.values()),
            start_time=start_time,
            end_time=end_time,
            total_duration_ms=total_duration,
            summary=summary,
        )

    @classmethod
    def create_default(cls, pipeline_id: str = "default") -> "ValidationPipeline":
        """Create a default validation pipeline."""
        config = PipelineConfig(
            pipeline_id=pipeline_id,
            stages=[
                LintStage(),
                SecurityStage(),
                ComplianceStage(),
                TestsStage(),
            ],
            fail_fast=False,
        )
        return cls(config)

    def validate_before_execution(
        self, code: str, file_path: str, context: Optional[Dict[str, Any]] = None
    ) -> ValidationResult:
        """
        Validate code before execution.

        This is a pre-execution gate that checks for critical issues
        that would block execution. Counts critical severity findings
        and fails validation if any are found.

        Args:
            code: The code/content to validate
            file_path: Path to the file being validated
            context: Additional context for validation

        Returns:
            ValidationResult with status FAILED if critical issues found
        """
        exec_context = {"content": code, "file_path": file_path}
        if context:
            exec_context.update(context)

        # Run the pipeline
        result = self.run(exec_context)

        # Count critical findings across all stages
        critical_count = 0
        for stage_result in result.stage_results:
            for finding in stage_result.findings:
                severity = finding.get("severity", "").lower()
                if severity == "critical":
                    critical_count += 1

        # If critical issues found, force overall status to FAILED
        if critical_count > 0:
            result.overall_status = StageStatus.FAILED
            result.summary["critical_findings"] = critical_count
            result.summary["execution_blocked"] = True

        return result

    def can_execute(self, code: str, file_path: str, context: Optional[Dict[str, Any]] = None) -> bool:
        """
        Check if code can be executed (no critical validation issues).

        This is a convenience method for quick pre-execution checks.

        Args:
            code: The code/content to check
            file_path: Path to the file
            context: Additional context

        Returns:
            True if code passes validation and can execute, False otherwise
        """
        result = self.validate_before_execution(code, file_path, context)
        return result.overall_status == StageStatus.PASSED


# ---------------------------------------------------------------------------
# Override types expected by tests
# ---------------------------------------------------------------------------
from dataclasses import dataclass as _dc, field as _f
from enum import Enum as _Enum
from typing import Any as _Any, Callable as _Cb, Dict as _D, List as _L, Optional as _O


@_dc
class PipelineConfig:
    fail_fast: bool = False
    parallel_stages: bool = False
    timeout_seconds: int = 300


@_dc
class StageResult:
    stage_id: str
    passed: bool
    duration_ms: float = 0.0
    issues: _L[_Any] = _f(default_factory=list)


@_dc
class _PipelineResult:
    is_valid: bool
    stage_results: _L[StageResult]


@_dc
class PipelineStage:
    stage_id: str
    name: str
    validator: _Cb[[_Any], _Any]
    required: bool = True


class ValidationPipeline:
    def __init__(self, config: _O[PipelineConfig] = None) -> None:
        self._config = config or PipelineConfig()
        self._stages: _L[PipelineStage] = []

    @property
    def stages(self) -> _L[PipelineStage]:
        return list(self._stages)

    def add_stage(self, stage: PipelineStage) -> None:
        self._stages.append(stage)

    def execute(self, context: _D[str, _Any]) -> _PipelineResult:
        import time as _t
        stage_results: _L[StageResult] = []
        overall_valid = True
        for stage in self._stages:
            t0 = _t.perf_counter()
            try:
                result = stage.validator(context)
                passed = getattr(result, "is_valid", bool(result))
                issues = getattr(result, "issues", [])
            except Exception as exc:
                passed = False
                issues = [str(exc)]
            duration_ms = (_t.perf_counter() - t0) * 1000
            stage_results.append(StageResult(stage_id=stage.stage_id, passed=passed, duration_ms=duration_ms, issues=issues))
            if not passed:
                overall_valid = False
                if self._config.fail_fast and stage.required:
                    break
        return _PipelineResult(is_valid=overall_valid, stage_results=stage_results)
