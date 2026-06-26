"""
E2E Test: Validation Gating

Scenario 5: Validation gating
Tests validation pipeline blocking execution on critical issues.
"""

from __future__ import annotations

import pytest

from runtime.validation.pipeline import ValidationPipeline
from runtime.validation.security import SecurityReview
from runtime.validation.pipeline import StageStatus


@pytest.mark.asyncio
class TestValidationGating:
    """Validation gating E2E tests."""

    async def test_critical_issues_block_execution(self):
        """Test that critical security issues block execution."""
        pipeline = ValidationPipeline.create_default("test-pipeline")

        # Code with critical security issue
        dangerous_code = """
import os
user_input = input("Enter command: ")
os.system(user_input)  # Critical: command injection
"""

        result = pipeline.validate_before_execution(
            code=dangerous_code,
            file_path="test.py",
        )

        # Should detect critical issues
        assert result.overall_status == StageStatus.FAILED
        assert result.summary.get("critical_findings", 0) > 0

    async def test_clean_code_passes_validation(self):
        """Test that clean code passes validation."""
        pipeline = ValidationPipeline.create_default("test-pipeline")

        # Clean code
        clean_code = """
def add(a: int, b: int) -> int:
    return a + b
"""

        result = pipeline.validate_before_execution(
            code=clean_code,
            file_path="test.py",
        )

        # Should pass
        assert result.overall_status == StageStatus.PASSED

    async def test_can_execute_method(self):
        """Test can_execute convenience method."""
        pipeline = ValidationPipeline.create_default("test-pipeline")

        # Should block dangerous code
        dangerous_code = "import os; os.system('rm -rf /')"
        can_run = pipeline.can_execute(dangerous_code, "test.py")
        assert not can_run

        # Should allow safe code
        safe_code = "print('Hello World')"
        can_run = pipeline.can_execute(safe_code, "test.py")
        assert can_run
