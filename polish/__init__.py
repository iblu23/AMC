"""
polish/__init__.py
The Premium Experience — Systems 11, 16, 17.

Provides verification modules for brand consistency (8px spacing),
accessibility (WCAG AAA), and frontend component integration/state sync.
"""

from polish.brand_consistency import (
    BrandVerificationResult,
    SpacingViolation,
    enforce_spacing_scale,
    verify_8px_spacing,
    verify_brand_consistency,
)
from polish.accessibility import (
    AccessibilityVerificationResult,
    verify_wcag_aaa,
)
from polish.ui_synergy import verify_ui_synergy

__all__ = [
    # Systems 11, 16 — Brand Consistency
    "BrandVerificationResult",
    "SpacingViolation",
    "enforce_spacing_scale",
    "verify_8px_spacing",
    "verify_brand_consistency",
    # System 17 — Accessibility
    "AccessibilityVerificationResult",
    "verify_wcag_aaa",
    # System 17 — UI Synergy
    "verify_ui_synergy",
]

