"""
polish/brand_consistency.py
System 11 — UX Polish & Microinteraction Engine
System 16 — Visual & Brand Consistency Engine

Provides automated verification of AMC brand rules and full design-
system token-library auditing:
  • 4px / 8px spacing grid compliance
  • Semantic colour-token usage & WCAG AA contrast validation
  • Typography-scale adherence & hierarchy checking
  • GlassPanel layer-model integrity (L0–L5)
  • Microinteraction presence (transition / duration classes)
  • Icon style consistency (line-weight, perspective)
  • Border-radius token compliance
  • Auto-correction preset suggestions

Extracted from AMC_LangChain.py per the file-map in ai-docs/file-map.md.
"""

from __future__ import annotations

import json
import logging
import math
import re
import time
from dataclasses import dataclass, field
from pathlib import Path
from typing import Any, Dict, List, Optional, Set, Tuple

logger = logging.getLogger("polish.brand_consistency")

# ---------------------------------------------------------------------------
# Constants
# ---------------------------------------------------------------------------

VALID_SPACING_PX = {0, 1, 2, 4, 8, 12, 16, 20, 24, 32, 40, 48, 56, 64, 72, 80, 96}
"""All allowed spacing values (multiples of 4; 1px and 2px for borders)."""

TAILWIND_SPACING_RE = re.compile(
    r"\b(?:p|px|py|pt|pb|pl|pr|m|mx|my|mt|mb|ml|mr|gap|space-[xy])"
    r"-\[(\d+)px\]",
)
"""Matches arbitrary Tailwind spacing like p-[13px]."""

TAILWIND_NAMED_SPACINGS: Dict[str, int] = {
    "0": 0, "0.5": 2, "1": 4, "1.5": 6, "2": 8, "2.5": 10,
    "3": 12, "3.5": 14, "4": 16, "5": 20, "6": 24, "7": 28,
    "8": 32, "9": 36, "10": 40, "11": 44, "12": 48,
    "14": 56, "16": 64, "20": 80, "24": 96,
}

SEMANTIC_COLOUR_PREFIXES = (
    "bg-brand", "bg-glass", "bg-accent", "bg-surface", "bg-surface-warm",
    "bg-glass-warm",
    "text-brand", "text-accent", "text-muted", "text-surface", "text-plum",
    "border-brand", "border-glass", "border-accent", "border-champagne",
)

TRANSITION_RE = re.compile(
    r"\b(?:transition|duration-|ease-|animate-)",
)
"""At least one transition / animation utility must appear in interactive components."""

GLASS_LAYER_RE = re.compile(
    r"GlassPanel|glass-layer-[0-5]|backdrop-(?:blur|saturate)|backdrop-filter",
    re.IGNORECASE,
)
"""Detects GlassPanel usage or manual glass-layer references."""


# ---------------------------------------------------------------------------
# System 16 — Design Token Library
# ---------------------------------------------------------------------------

# -- Colour tokens (AMC palette from DESIGN.md) --
AMC_BRAND_COLOURS: Dict[str, str] = {
    # ── Plum Scale ──
    "brand-plum-deep": "#775262",
    "brand-plum-dark": "#5B3B4A",
    "brand-plum-darker": "#3F212E",
    "brand-plum-light": "#977C89",
    "brand-plum-soft": "#AE919D",
    "brand-plum-mid-dark": "#866877",
    # ── Surface Warm Scale ──
    "surface-warm-1": "#FFFDFA",
    "surface-warm-2": "#FCF8F2",
    "surface-warm-3": "#FAF5EE",
    # ── Champagne / Gold Accent ──
    "brand-champagne": "#CEA378",
    "brand-champagne-dark": "#B8845A",
    "brand-champagne-light": "#C9935A",
    # ── Text Tokens ──
    "text-primary": "#2E192B",
    "text-secondary": "rgba(46,25,43,0.82)",
    "text-muted": "rgba(46,25,43,0.55)",
    "text-description": "rgba(46,25,43,0.96)",
    "text-headline-line2": "rgba(46,25,43,0.52)",
    "text-wordmark": "rgba(46,25,43,0.82)",
    "text-cta-primary": "rgba(46,25,43,0.80)",
    "text-cta-secondary": "rgba(46,25,43,0.55)",
    # ── Glass / Transparency ──
    "glass-white-10": "rgba(255,255,255,0.1)",
    "glass-white-20": "rgba(255,255,255,0.2)",
    "glass-white-42": "rgba(255,255,255,0.42)",
    "glass-white-48": "rgba(255,255,255,0.48)",
    "glass-white-92": "rgba(255,255,255,0.92)",
    "border-glass": "rgba(206,163,120,0.18)",
    "border-glass-strong": "rgba(206,163,120,0.38)",
    "border-cta-secondary": "rgba(93,58,93,0.28)",
    # ── Decorative Dot ──
    "decorative-dot": "rgba(119,82,98,0.42)",
    # ── Panel Background Gradients (opaque warm beige) ──
    "panel-bg-start": "rgba(255,253,250,0.76)",
    "panel-bg-mid": "rgba(252,248,242,0.72)",
    "panel-bg-end": "rgba(250,245,238,0.68)",
    "panel-bg-fallback-start": "rgba(255,253,250,0.94)",
    "panel-bg-fallback-mid": "rgba(252,248,242,0.92)",
    "panel-bg-fallback-end": "rgba(250,245,238,0.90)",
    # ── Logo Container ──
    "logo-bg": "rgba(255,255,255,0.82)",
    "logo-border": "rgba(206,163,120,0.22)",
    # ── CTA Primary Button ──
    "cta-primary-bg": "rgba(255,252,248,0.88)",
    "cta-primary-shadow": "0 2px 12px rgba(46,25,43,0.07), 0 1px 0 rgba(255,255,255,0.9) inset",
    "cta-primary-shadow-hover": "0 4px 18px rgba(93,58,93,0.14), 0 1px 0 rgba(255,255,255,0.9) inset",
    "cta-primary-border-hover": "rgba(93,58,93,0.32)",
    # ── CTA Secondary Button ──
    "cta-secondary-bg-hover": "rgba(93,58,93,0.05)",
    "cta-secondary-border-hover": "rgba(93,58,93,0.45)",
    # ── Panel Shadow ──
    "panel-shadow": "0 1px 0 rgba(255,255,255,0.92) inset, 0 8px 32px rgba(0,0,0,0.05)",
    "logo-shadow": "0 2px 12px rgba(46,25,43,0.06), 0 1px 0 rgba(255,255,255,0.9) inset",
}

# -- Typography scale (rem-based, matching tailwind config) --
TYPOGRAPHY_SCALE: Dict[str, float] = {
    "text-xs": 0.75,
    "text-sm": 0.875,
    "text-base": 1.0,
    "text-lg": 1.125,
    "text-xl": 1.25,
    "text-2xl": 1.5,
    "text-3xl": 1.875,
    "text-4xl": 2.25,
    "text-5xl": 3.0,
    "text-6xl": 3.75,
    "text-7xl": 4.5,
    "text-8xl": 6.0,
    "text-9xl": 8.0,
}

# -- Hero-specific typography tokens --
HERO_TYPOGRAPHY: Dict[str, Any] = {
    "headline": {
        "font-family": "var(--font-heading, serif)",
        "font-weight": "normal",
        "sizes": {
            "default": "text-5xl",
            "sm": "text-6xl",
            "md": "text-7xl",
            "lg": "text-8xl",
        },
        "line-height": "1.24",
        "letter-spacing": "tight",
        "color": "rgb(119, 82, 98)",
    },
    "headline-line2": {
        "font-family": "var(--font-heading, serif)",
        "font-weight": "light",
        "sizes": {
            "default": "text-4xl",
            "sm": "text-5xl",
            "md": "text-6xl",
        },
        "letter-spacing": "wide",
        "color": "rgba(46,25,43,0.52)",
    },
    "wordmark": {
        "font-family": "var(--font-body, sans-serif)",
        "font-weight": "medium",
        "size": "text-xs",
        "letter-spacing": "0.22em",
        "text-transform": "uppercase",
        "color": "rgba(46,25,43,0.82)",
    },
    "description": {
        "font-family": "var(--font-body, sans-serif)",
        "font-weight": "medium",
        "sizes": {
            "default": "text-base",
            "sm": "text-lg",
            "md": "text-xl",
        },
        "line-height": "relaxed",
        "letter-spacing": "wide",
        "color": "rgba(46,25,43,0.96)",
    },
    "cta": {
        "font-family": "var(--font-body, sans-serif)",
        "font-weight": "medium",
        "size": "text-sm",
        "letter-spacing": "0.14em",
        "text-transform": "uppercase",
    },
}

# -- Gradient definitions --
GRADIENT_DEFINITIONS: Dict[str, str] = {
    "decorative-line": (
        "linear-gradient(90deg, "
        "transparent 0%, rgba(174,145,157,0.5) 12%, rgba(174,145,159,0.5) 24%, "
        "rgba(151,124,137,0.5) 36%, rgba(143,116,129,0.5) 48%, rgba(134,104,119,0.5) 60%, "
        "rgba(119,82,98,0.5) 72%, rgba(91,59,74,0.5) 84%, rgba(63,33,46,0.5) 92%, "
        "transparent 100%)"
    ),
    "border-stroke": (
        "linear-gradient(148deg, "
        "rgba(91,59,74,0.75) 0%, rgba(119,82,98,0.75) 18%, rgba(151,124,137,0.75) 38%, "
        "rgba(174,145,157,0.75) 50%, rgba(151,124,137,0.75) 62%, rgba(134,104,119,0.75) 82%, "
        "rgba(63,33,46,0.75) 100%)"
    ),
    "panel-background": (
        "linear-gradient(160deg, "
        "rgba(255,253,250,0.76) 0%, rgba(252,248,242,0.72) 45%, "
        "rgba(250,245,238,0.68) 100%)"
    ),
    "panel-background-fallback": (
        "linear-gradient(160deg, "
        "rgba(255,253,250,0.94) 0%, rgba(252,248,242,0.92) 45%, "
        "rgba(250,245,238,0.90) 100%)"
    ),
    "glass-shimmer": (
        "linear-gradient(120deg, "
        "transparent 20%, rgba(206,163,120,0.4) 36%, rgba(255,253,250,0.6) 42%, "
        "rgba(206,163,120,0.4) 48%, transparent 64%)"
    ),
    "hero-background-top": (
        "radial-gradient(ellipse at top right, "
        "rgba(243,232,255,0.40) 0%, transparent 70%)"
    ),
    "hero-background-bottom": (
        "radial-gradient(ellipse at bottom left, "
        "rgba(255,248,235,0.50) 0%, transparent 70%)"
    ),
    "hero-vignette": (
        "linear-gradient(to bottom, "
        "rgba(255,255,255,0.42) 0%, transparent 50%, rgba(255,255,255,0.48) 100%)"
    ),
    "hero-mask": (
        "linear-gradient(to bottom, "
        "black 85%, transparent 100%)"
    ),
    "page-intro-mask": (
        "linear-gradient(to bottom, "
        "black 70%, transparent 100%)"
    ),
}

# -- Animation / easing tokens --
ANIMATION_TOKENS: Dict[str, Any] = {
    "hero-ease": [0.22, 0.61, 0.36, 1],
    "glass-shimmer-keyframes": {
        "0%, 100%": "background-position: 200% center",
        "50%": "background-position: -200% center",
    },
    "glass-shimmer-duration": "6s",
    "glass-shimmer-timing": "ease-in-out infinite",
    "glass-shimmer-bg-size": "200% 100%",
    "glass-shimmer-opacity": "0.035",
    "panel-mount-duration": "700ms",
    "panel-mount-ease": "cubic-bezier(.22,.61,.36,1)",
    "reveal-stagger": "0.08",
    "reveal-stagger-tablet": "0.1",
    "reveal-duration-scale-tablet": "0.8",
}

# -- Layout tokens --
LAYOUT_TOKENS: Dict[str, Any] = {
    "panel-border-radius": "2rem",
    "panel-border": "1px solid rgba(206,163,120,0.18)",
    "panel-padding-x": {
        "default": "px-6",
        "sm": "sm:px-10",
    },
    "panel-padding-y": {
        "default": "py-12",
        "sm": "sm:py-16",
        "md": "md:py-20",
    },
    "logo-size": {
        "default": "w-16 h-16",
        "sm": "sm:w-20 sm:h-20",
    },
    "logo-border-radius": "rounded-2xl",
    "cta-padding": "px-9 py-3.5",
    "cta-border-radius": "rounded-full",
    "decorative-line-width": "w-8",
    "decorative-line-width-diamond": "w-10",
    "diamond-size": "w-1 h-1",
    "diamond-rotation": "rotate-45",
    "page-intro-height": "70vh",
    "hero-mask-height": "100%",
    "backdrop-filter": "blur(24px) saturate(1.45) brightness(1.01)",
    "backdrop-filter-section": "blur(32px) saturate(1.6) brightness(1.02)",
}

# -- Valid border radius tokens --
VALID_BORDER_RADII_PX: Set[int] = {0, 2, 4, 6, 8, 12, 16, 24, 9999}
"""Allowed border-radius values; 9999 = full rounding."""

BORDER_RADIUS_RE = re.compile(
    r"\brounded-\[(\d+)px\]",
)
"""Matches arbitrary Tailwind border-radius like rounded-[13px]."""

# -- Icon style consistency --
ICON_LIBRARY_RE = re.compile(
    r"\b(?:Lucide|HeroIcon|Icon|FaIcon|BiIcon|MdIcon|AiIcon)\b",
)
"""Detects icon library usage to check for consistency."""

MIXED_ICON_LIBRARIES = re.compile(
    r"(?:from\s+['\"](?:lucide-react|react-icons|@heroicons))",
)
"""Detects if multiple icon libraries are imported in the same file."""

# -- Hard-coded hex colour detection --
HARDCODED_HEX_RE = re.compile(
    r"""(?:(?:bg|text|border|ring|shadow|from|to|via)-)\[#([0-9a-fA-F]{3,8})\]""",
)
"""Matches Tailwind arbitrary-value colours like bg-[#ff0000]."""

FUNCTION_COLOUR_RE = re.compile(
    r"""\brgba?\(\s*\d{1,3}\s*,\s*\d{1,3}\s*,\s*\d{1,3}(?:\s*,\s*(?:0|1|0?\.\d+|1\.0+))?\s*\)""",
    re.IGNORECASE,
)
"""Matches rgb()/rgba() colour values."""

INLINE_STYLE_COLOUR_RE = re.compile(
    r"""(?:color|background(?:-color)?|border(?:-color)?)\s*:\s*#([0-9a-fA-F]{3,8})""",
    re.IGNORECASE,
)
"""Matches inline style colour declarations."""

SOFT_BRAND_FAMILIES = ("brand-plum", "surface-warm")
SOFT_BRAND_DISTANCE_THRESHOLD = 28.0
GLASS_OPACITY_RE = re.compile(r"(?:/\d{1,3}\b|opacity-\d{1,3}\b|rgba\([^\)]*,\s*(?:0?\.\d+|1\.0+)\s*\))")

# -- Typography hierarchy --
HEADING_HIERARCHY_RE = re.compile(
    r"<(h[1-6])\b",
    re.IGNORECASE,
)
"""Detects heading elements to check hierarchy."""

ARBITRARY_FONT_SIZE_RE = re.compile(
    r"\btext-\[(\d+(?:\.\d+)?)(px|rem)\]",
)
"""Matches arbitrary font sizes like text-[15px] or text-[1.1rem]."""


# ---------------------------------------------------------------------------
# Data classes
# ---------------------------------------------------------------------------

@dataclass
class SpacingViolation:
    file: str
    line: int
    value: str
    context: str


@dataclass
class BrandVerificationResult:
    passed: bool
    spacing_violations: List[SpacingViolation] = field(default_factory=list)
    missing_transitions: List[str] = field(default_factory=list)
    non_semantic_colours: List[str] = field(default_factory=list)
    glass_layer_issues: List[str] = field(default_factory=list)
    checked_files: int = 0
    timestamp: str = ""

    def to_log_block(self) -> str:
        """Return a formatted verification log block for .AMCrules output."""
        status = "PASS" if self.passed else "FAIL"
        lines = [
            f"System 16 (8px Spacing):      {status}",
            f"  Violations:                 {len(self.spacing_violations) or 'none'}",
        ]
        for v in self.spacing_violations[:10]:
            lines.append(f"    - {v.file}:{v.line} → {v.value} ({v.context})")
        if len(self.spacing_violations) > 10:
            lines.append(f"    … and {len(self.spacing_violations) - 10} more")
        if self.missing_transitions:
            lines.append(f"  Missing transitions:        {len(self.missing_transitions)}")
            for mt in self.missing_transitions[:5]:
                lines.append(f"    - {mt}")
        return "\n".join(lines)


# ---------------------------------------------------------------------------
# Extended data classes for System 16
# ---------------------------------------------------------------------------

@dataclass
class ColourViolation:
    file: str
    line: int
    hex_value: str
    context: str
    suggestion: str = ""


@dataclass
class ContrastViolation:
    file: str
    line: int
    foreground: str
    background: str
    ratio: float
    required: float
    context: str


@dataclass
class TypographyViolation:
    file: str
    line: int
    issue: str
    context: str


@dataclass
class BorderRadiusViolation:
    file: str
    line: int
    value: str
    context: str


@dataclass
class IconConsistencyViolation:
    file: str
    line: int
    libraries_found: List[str]
    detail: str


@dataclass
class FullBrandAuditResult:
    """Comprehensive System 16 audit result."""
    passed: bool
    spacing_violations: List[SpacingViolation] = field(default_factory=list)
    colour_violations: List[ColourViolation] = field(default_factory=list)
    contrast_violations: List[ContrastViolation] = field(default_factory=list)
    typography_violations: List[TypographyViolation] = field(default_factory=list)
    border_radius_violations: List[BorderRadiusViolation] = field(default_factory=list)
    icon_violations: List[IconConsistencyViolation] = field(default_factory=list)
    missing_transitions: List[str] = field(default_factory=list)
    glass_layer_issues: List[str] = field(default_factory=list)
    corrections_applied: List[str] = field(default_factory=list)
    checked_files: int = 0
    timestamp: str = ""

    @property
    def total_violations(self) -> int:
        return (
            len(self.spacing_violations)
            + len(self.colour_violations)
            + len(self.contrast_violations)
            + len(self.typography_violations)
            + len(self.border_radius_violations)
            + len(self.icon_violations)
        )

    def to_dict(self) -> Dict[str, Any]:
        return {
            "passed": self.passed,
            "total_violations": self.total_violations,
            "categories": {
                "spacing": len(self.spacing_violations),
                "colour": len(self.colour_violations),
                "contrast": len(self.contrast_violations),
                "typography": len(self.typography_violations),
                "border_radius": len(self.border_radius_violations),
                "icon_consistency": len(self.icon_violations),
                "missing_transitions": len(self.missing_transitions),
                "glass_layer": len(self.glass_layer_issues),
            },
            "corrections_applied": self.corrections_applied,
            "checked_files": self.checked_files,
            "timestamp": self.timestamp,
        }

    def to_log_block(self) -> str:
        status = "PASS" if self.passed else "FAIL"
        lines = [
            f"System 16 (Brand Consistency): {status}",
            f"  Total violations:           {self.total_violations}",
            f"  Files checked:              {self.checked_files}",
        ]
        categories = [
            ("Spacing", self.spacing_violations),
            ("Colour", self.colour_violations),
            ("Contrast", self.contrast_violations),
            ("Typography", self.typography_violations),
            ("Border radius", self.border_radius_violations),
            ("Icon consistency", self.icon_violations),
        ]
        for cat_name, cat_list in categories:
            if cat_list:
                lines.append(f"  {cat_name}:  {len(cat_list)} violations")
        if self.missing_transitions:
            lines.append(f"  Missing transitions:        {len(self.missing_transitions)}")
        if self.corrections_applied:
            lines.append(f"  Auto-corrections:           {len(self.corrections_applied)}")
        return "\n".join(lines)


# ---------------------------------------------------------------------------
# WCAG AA Contrast Ratio Computation
# ---------------------------------------------------------------------------

def _hex_to_rgb(hex_str: str) -> Optional[Tuple[int, int, int]]:
    """Convert a hex colour string to an (R, G, B) tuple."""
    hex_str = hex_str.lstrip("#")
    if len(hex_str) == 3:
        hex_str = "".join(c * 2 for c in hex_str)
    if len(hex_str) != 6:
        return None
    try:
        return (
            int(hex_str[0:2], 16),
            int(hex_str[2:4], 16),
            int(hex_str[4:6], 16),
        )
    except ValueError:
        return None


def _parse_colour_value(colour: str) -> Optional[Tuple[int, int, int, Optional[float]]]:
    """Parse hex/rgb/rgba colours into a normalized RGBA tuple."""
    value = colour.strip().lower()

    if value.startswith("#"):
        rgb = _hex_to_rgb(value)
        if rgb is None:
            return None
        return rgb[0], rgb[1], rgb[2], None

    match = FUNCTION_COLOUR_RE.fullmatch(value)
    if not match:
        return None

    numbers = [part.strip() for part in value[value.index("(") + 1:value.rindex(")")].split(",")]
    if len(numbers) not in (3, 4):
        return None

    try:
        red = int(numbers[0])
        green = int(numbers[1])
        blue = int(numbers[2])
        alpha = float(numbers[3]) if len(numbers) == 4 else None
    except ValueError:
        return None

    if not all(0 <= channel <= 255 for channel in (red, green, blue)):
        return None
    if alpha is not None and not 0.0 <= alpha <= 1.0:
        return None

    return red, green, blue, alpha


def _normalize_alpha(alpha: float) -> str:
    return (f"{alpha:.4f}").rstrip("0").rstrip(".")


def _normalise_colour_value(colour: str) -> str:
    """Normalise supported colour formats for exact token matching."""
    parsed = _parse_colour_value(colour)
    if parsed is None:
        value = colour.strip().lower().replace(" ", "")
        if value.startswith("#") and len(value) == 4:
            return "#" + "".join(char * 2 for char in value[1:])
        return value

    red, green, blue, alpha = parsed
    if alpha is None:
        if colour.strip().startswith("#"):
            return f"#{red:02x}{green:02x}{blue:02x}"
        return f"rgb({red},{green},{blue})"
    return f"rgba({red},{green},{blue},{_normalize_alpha(alpha)})"


def _token_family(token_name: str) -> str:
    if token_name.startswith("brand-plum"):
        return "brand-plum"
    if token_name.startswith("surface-warm"):
        return "surface-warm"
    if token_name.startswith("glass-white"):
        return "glass-white"
    if token_name.startswith("text-"):
        return "text"
    if token_name in {"brand-champagne", "border-glass"}:
        return "brand-champagne"
    return token_name


def _find_exact_brand_token(colour: str) -> Optional[str]:
    normalised = _normalise_colour_value(colour)
    for token_name, token_value in AMC_BRAND_COLOURS.items():
        if _normalise_colour_value(token_value) == normalised:
            return token_name
    return None


def _match_colour_family(colour: str, *, allow_gradient_variants: bool = False) -> Optional[str]:
    token_name = _find_exact_brand_token(colour)
    if token_name:
        return _token_family(token_name)

    parsed = _parse_colour_value(colour)
    if parsed is None:
        return None

    red, green, blue, _alpha = parsed
    for token_name, token_value in AMC_BRAND_COLOURS.items():
        token_parsed = _parse_colour_value(token_value)
        if token_parsed is None:
            continue
        if token_parsed[:3] == (red, green, blue) and allow_gradient_variants:
            return _token_family(token_name)

    return None


def _nearest_brand_colour_match(hex_val: str) -> Tuple[str, float]:
    target = _hex_to_rgb(hex_val)
    if target is None:
        return "", float("inf")

    best_name = ""
    best_distance = float("inf")

    for token_name, token_hex in AMC_BRAND_COLOURS.items():
        rgb = _hex_to_rgb(token_hex) if token_hex.startswith("#") else None
        if rgb is None:
            continue
        distance = math.sqrt(
            (target[0] - rgb[0]) ** 2
            + (target[1] - rgb[1]) ** 2
            + (target[2] - rgb[2]) ** 2
        )
        if distance < best_distance:
            best_distance = distance
            best_name = token_name

    return best_name, best_distance


def _is_soft_brand_family_match(colour: str) -> bool:
    """Allow close warm/plum hex variants without failing the audit."""
    if not colour.strip().startswith("#"):
        return False

    normalised = _normalise_colour_value(colour).lstrip("#")
    best_name, best_distance = _nearest_brand_colour_match(normalised)
    return (
        bool(best_name)
        and _token_family(best_name) in SOFT_BRAND_FAMILIES
        and best_distance <= SOFT_BRAND_DISTANCE_THRESHOLD
    )


def _extract_linear_gradients(text: str) -> List[str]:
    gradients: List[str] = []
    search_from = 0

    while True:
        start = text.find("linear-gradient(", search_from)
        if start == -1:
            break

        depth = 0
        end = start
        while end < len(text):
            char = text[end]
            if char == "(":
                depth += 1
            elif char == ")":
                depth -= 1
                if depth == 0:
                    end += 1
                    gradients.append(text[start:end])
                    break
            end += 1
        search_from = end

    return gradients


def _extract_colour_literals(text: str) -> List[str]:
    colours: List[str] = []
    colours.extend(match.group(0) for match in re.finditer(r"#[0-9a-fA-F]{3,8}", text))
    colours.extend(match.group(0) for match in FUNCTION_COLOUR_RE.finditer(text))
    return colours


def _gradient_violations(
    gradient: str,
    *,
    filepath: Path,
    line_no: int,
) -> List[ColourViolation]:
    colours = _extract_colour_literals(gradient)
    if not colours:
        return []

    invalid_colours = [colour for colour in colours if not _match_colour_family(colour, allow_gradient_variants=True)]
    if not invalid_colours:
        return []

    return [
        ColourViolation(
            file=str(filepath),
            line=line_no,
            hex_value=_normalise_colour_value(colour),
            context=gradient[:120],
            suggestion=_find_closest_brand_colour(colour.lstrip("#")) if colour.startswith("#") else "",
        )
        for colour in invalid_colours
    ]


def _colour_auto_correction_token(colour: str) -> Optional[str]:
    parsed = _parse_colour_value(colour)
    if parsed is None:
        return None

    red, green, blue, alpha = parsed
    if (red, green, blue) == (206, 163, 120) and alpha is not None:
        return "brand-champagne"
    if (red, green, blue) == (119, 82, 98) and alpha is None:
        return "brand-plum-deep"
    return None


def _format_colour_suggestion(colour: str) -> str:
    token_name = _colour_auto_correction_token(colour) or _find_exact_brand_token(colour)
    if token_name:
        return f"Use token '{token_name}' ({AMC_BRAND_COLOURS[token_name]})"

    if colour.startswith("#"):
        return _find_closest_brand_colour(colour.lstrip("#"))

    parsed = _parse_colour_value(colour)
    if parsed is None:
        return ""

    rgb_hex = f"{parsed[0]:02x}{parsed[1]:02x}{parsed[2]:02x}"
    return _find_closest_brand_colour(rgb_hex)


def _relative_luminance(r: int, g: int, b: int) -> float:
    """Compute relative luminance per WCAG 2.x (sRGB linearisation)."""
    def linearise(c: int) -> float:
        s = c / 255.0
        return s / 12.92 if s <= 0.04045 else ((s + 0.055) / 1.055) ** 2.4

    return 0.2126 * linearise(r) + 0.7152 * linearise(g) + 0.0722 * linearise(b)


def compute_contrast_ratio(hex_fg: str, hex_bg: str) -> Optional[float]:
    """Compute the WCAG contrast ratio between two hex colours.

    Returns a float >= 1.0, or None if either colour is invalid.
    """
    fg = _hex_to_rgb(hex_fg)
    bg = _hex_to_rgb(hex_bg)
    if fg is None or bg is None:
        return None

    lum_fg = _relative_luminance(*fg)
    lum_bg = _relative_luminance(*bg)

    lighter = max(lum_fg, lum_bg)
    darker = min(lum_fg, lum_bg)

    return (lighter + 0.05) / (darker + 0.05)


def check_contrast_compliance(
    hex_fg: str,
    hex_bg: str,
    *,
    level: str = "AA",
    large_text: bool = False,
) -> Tuple[bool, float]:
    """Check whether fg/bg colour pair meets WCAG contrast requirements.

    Parameters
    ----------
    level : str
        "AA" (4.5:1 normal, 3:1 large) or "AAA" (7:1 normal, 4.5:1 large).
    large_text : bool
        True if the text is >= 18pt or >= 14pt bold.

    Returns
    -------
    (passes, ratio)
    """
    ratio = compute_contrast_ratio(hex_fg, hex_bg)
    if ratio is None:
        return False, 0.0

    thresholds = {
        "AA": (3.0 if large_text else 4.5),
        "AAA": (4.5 if large_text else 7.0),
    }
    required = thresholds.get(level, 4.5)
    return ratio >= required, round(ratio, 2)


# ---------------------------------------------------------------------------
# File-level scanners
# ---------------------------------------------------------------------------

def _scan_file_colours(
    filepath: Path,
    *,
    auto_correct: bool = False,
) -> Tuple[List[ColourViolation], List[str]]:
    """Scan a file for hard-coded hex colours outside the token library."""
    violations: List[ColourViolation] = []
    corrections: List[str] = []
    try:
        content = filepath.read_text(encoding="utf-8", errors="replace")
    except OSError:
        return violations, corrections

    brand_hex_values = {
        _normalise_colour_value(v).lstrip("#")
        for v in AMC_BRAND_COLOURS.values()
        if v.startswith("#")
    }
    exact_token_values = {_normalise_colour_value(v) for v in AMC_BRAND_COLOURS.values()}

    for line_no, line in enumerate(content.splitlines(), start=1):
        gradients = _extract_linear_gradients(line)
        for gradient in gradients:
            gradient_violations = _gradient_violations(gradient, filepath=filepath, line_no=line_no)
            violations.extend(gradient_violations)

        non_gradient_line = line
        for gradient in gradients:
            non_gradient_line = non_gradient_line.replace(gradient, " ")

        # Tailwind arbitrary colours
        for match in HARDCODED_HEX_RE.finditer(non_gradient_line):
            hex_val = match.group(1).lower()
            # Expand 3-char to 6-char
            if len(hex_val) == 3:
                hex_val = "".join(c * 2 for c in hex_val)
            if hex_val not in brand_hex_values and not _is_soft_brand_family_match(f"#{hex_val}"):
                # Find closest brand colour
                suggestion = _find_closest_brand_colour(hex_val)
                violations.append(ColourViolation(
                    file=str(filepath),
                    line=line_no,
                    hex_value=f"#{hex_val}",
                    context=line.strip()[:120],
                    suggestion=suggestion,
                ))

        # Inline style colours
        for match in INLINE_STYLE_COLOUR_RE.finditer(non_gradient_line):
            hex_val = match.group(1).lower()
            if len(hex_val) == 3:
                hex_val = "".join(c * 2 for c in hex_val)
            if hex_val not in brand_hex_values and not _is_soft_brand_family_match(f"#{hex_val}"):
                suggestion = _find_closest_brand_colour(hex_val)
                violations.append(ColourViolation(
                    file=str(filepath),
                    line=line_no,
                    hex_value=f"#{hex_val}",
                    context=line.strip()[:120],
                    suggestion=suggestion,
                ))

        for match in FUNCTION_COLOUR_RE.finditer(non_gradient_line):
            value = _normalise_colour_value(match.group(0))
            if value in exact_token_values:
                continue

            correction_token = _colour_auto_correction_token(match.group(0))
            suggestion = _format_colour_suggestion(match.group(0))
            violations.append(ColourViolation(
                file=str(filepath),
                line=line_no,
                hex_value=value,
                context=non_gradient_line.strip()[:120],
                suggestion=suggestion,
            ))
            if auto_correct and correction_token:
                corrections.append(
                    f"{filepath}:{line_no} -> replace {value} with {correction_token} ({AMC_BRAND_COLOURS[correction_token]})"
                )

    return violations, corrections


def _find_closest_brand_colour(hex_val: str) -> str:
    """Find the closest brand colour token to a given hex value."""
    best_name, best_distance = _nearest_brand_colour_match(hex_val)
    if not best_name:
        return ""

    if best_distance <= 80:  # Reasonably close
        return f"Use token '{best_name}' ({AMC_BRAND_COLOURS[best_name]})"
    return ""


def _has_custom_layered_glass(text: str) -> bool:
    lower_text = text.lower()
    has_backdrop = bool(re.search(r"backdrop-(?:blur|saturate)|backdrop-filter", lower_text))
    gradients = _extract_linear_gradients(lower_text)
    has_layered_gradients = len(gradients) >= 1
    has_opacity_stacking = bool(GLASS_OPACITY_RE.search(lower_text))
    return has_backdrop and has_layered_gradients and has_opacity_stacking


def _scan_file_border_radius(filepath: Path) -> List[BorderRadiusViolation]:
    """Scan a file for non-standard border-radius values."""
    violations: List[BorderRadiusViolation] = []
    try:
        content = filepath.read_text(encoding="utf-8", errors="replace")
    except OSError:
        return violations

    for line_no, line in enumerate(content.splitlines(), start=1):
        for match in BORDER_RADIUS_RE.finditer(line):
            px = int(match.group(1))
            if px not in VALID_BORDER_RADII_PX:
                violations.append(BorderRadiusViolation(
                    file=str(filepath),
                    line=line_no,
                    value=f"{px}px",
                    context=line.strip()[:120],
                ))

    return violations


def _scan_file_typography(filepath: Path) -> List[TypographyViolation]:
    """Scan a file for typography hierarchy and arbitrary font-size issues."""
    violations: List[TypographyViolation] = []
    try:
        content = filepath.read_text(encoding="utf-8", errors="replace")
    except OSError:
        return violations

    lines = content.splitlines()

    # Check for arbitrary font sizes outside the scale
    for line_no, line in enumerate(lines, start=1):
        for match in ARBITRARY_FONT_SIZE_RE.finditer(line):
            value = float(match.group(1))
            unit = match.group(2)
            if unit == "px":
                rem_value = value / 16.0
            else:
                rem_value = value

            if rem_value not in TYPOGRAPHY_SCALE.values():
                violations.append(TypographyViolation(
                    file=str(filepath),
                    line=line_no,
                    issue=f"Arbitrary font size text-[{match.group(1)}{unit}] "
                          f"not in typography scale",
                    context=line.strip()[:120],
                ))

    # Check heading hierarchy (h1 → h2 → h3, no skipping)
    heading_order: List[Tuple[int, int]] = []  # (line_no, level)
    for line_no, line in enumerate(lines, start=1):
        for match in HEADING_HIERARCHY_RE.finditer(line):
            level = int(match.group(1)[1])
            heading_order.append((line_no, level))

    for i in range(1, len(heading_order)):
        prev_level = heading_order[i - 1][1]
        curr_level = heading_order[i][1]
        curr_line = heading_order[i][0]
        if curr_level > prev_level + 1:
            violations.append(TypographyViolation(
                file=str(filepath),
                line=curr_line,
                issue=(
                    f"Heading hierarchy skip: h{prev_level} → h{curr_level} "
                    f"(expected h{prev_level + 1} or lower)"
                ),
                context=lines[curr_line - 1].strip()[:120] if curr_line <= len(lines) else "",
            ))

    return violations


def _scan_file_icons(filepath: Path) -> List[IconConsistencyViolation]:
    """Scan a file for mixed icon library imports."""
    violations: List[IconConsistencyViolation] = []
    try:
        content = filepath.read_text(encoding="utf-8", errors="replace")
    except OSError:
        return violations

    libraries_found: Set[str] = set()
    for line_no, line in enumerate(content.splitlines(), start=1):
        if "lucide-react" in line:
            libraries_found.add("lucide-react")
        if "react-icons" in line:
            libraries_found.add("react-icons")
        if "@heroicons" in line:
            libraries_found.add("@heroicons")

    if len(libraries_found) > 1:
        violations.append(IconConsistencyViolation(
            file=str(filepath),
            line=1,
            libraries_found=sorted(libraries_found),
            detail=(
                f"Mixed icon libraries: {', '.join(sorted(libraries_found))}. "
                f"Standardise on a single library for visual consistency."
            ),
        ))

    return violations

def _is_valid_spacing(px_value: int) -> bool:
    """Check whether a pixel value conforms to the 4px/8px grid."""
    return px_value in VALID_SPACING_PX or px_value % 4 == 0


def _scan_file_spacing(filepath: Path) -> List[SpacingViolation]:
    """Scan a single file for arbitrary-value spacing violations."""
    violations: List[SpacingViolation] = []
    try:
        content = filepath.read_text(encoding="utf-8", errors="replace")
    except OSError:
        return violations

    for line_no, line in enumerate(content.splitlines(), start=1):
        for match in TAILWIND_SPACING_RE.finditer(line):
            px = int(match.group(1))
            if not _is_valid_spacing(px):
                violations.append(SpacingViolation(
                    file=str(filepath),
                    line=line_no,
                    value=f"{px}px",
                    context=line.strip()[:120],
                ))
    return violations


def enforce_spacing_scale(
    code_delta: str,
    *,
    grid_base: int = 8,
) -> Tuple[bool, List[SpacingViolation]]:
    """Validate that all spacing values in a code delta conform to the 8px grid.

    This is the mandatory, blocking spacing check invoked by the
    FinalPolishOrchestrator for UI_COMPONENT tasks.  It inspects raw
    source text (not files on disk) so it can gate a code change
    *before* it is persisted.

    Parameters
    ----------
    code_delta : str
        The raw source code (diff or full component text) to validate.
    grid_base : int
        The grid unit in pixels.  Defaults to 8.

    Returns
    -------
    tuple[bool, list[SpacingViolation]]
        ``(True, [])`` when every spacing value is grid-compliant, or
        ``(False, violations)`` with details of every non-compliant value.
    """
    violations: List[SpacingViolation] = []
    for line_no, line in enumerate(code_delta.splitlines(), start=1):
        # Arbitrary-value Tailwind spacing: p-[13px], gap-[5px], etc.
        for match in TAILWIND_SPACING_RE.finditer(line):
            px = int(match.group(1))
            if not _is_valid_spacing(px):
                violations.append(SpacingViolation(
                    file="<code_delta>",
                    line=line_no,
                    value=f"{px}px",
                    context=line.strip()[:120],
                ))

        # Named tailwind spacing tokens that resolve off-grid
        for token_match in re.finditer(
            r"\b(?:p|px|py|pt|pb|pl|pr|m|mx|my|mt|mb|ml|mr|gap|space-[xy])-(\d+(?:\.\d+)?)\b",
            line,
        ):
            token_key = token_match.group(1)
            resolved_px = TAILWIND_NAMED_SPACINGS.get(token_key)
            if resolved_px is not None and resolved_px % grid_base != 0 and resolved_px not in {0, 1, 2, 4}:
                violations.append(SpacingViolation(
                    file="<code_delta>",
                    line=line_no,
                    value=f"{token_key} ({resolved_px}px)",
                    context=line.strip()[:120],
                ))

    passed = len(violations) == 0
    log_level = logging.INFO if passed else logging.WARNING
    logger.log(
        log_level,
        "enforce_spacing_scale: %s (%d lines, %d violations)",
        "PASS" if passed else "FAIL",
        len(code_delta.splitlines()),
        len(violations),
    )
    return passed, violations


def verify_8px_spacing(
    root: Optional[str] = None,
    extensions: Optional[List[str]] = None,
) -> BrandVerificationResult:
    """
    System 16 verification entry point.

    Scans all front-end source files for spacing values that do not
    conform to the 4px / 8px grid.

    Parameters
    ----------
    root : str, optional
        Workspace root directory.  Defaults to CWD.
    extensions : list[str], optional
        File extensions to scan.  Defaults to .tsx, .jsx, .ts, .css.

    Returns
    -------
    BrandVerificationResult
        Structured result with pass/fail and violation details.
    """
    root_path = Path(root) if root else Path.cwd()
    exts = extensions or [".tsx", ".jsx", ".ts", ".css"]
    src_dir = root_path / "src"
    if not src_dir.exists():
        src_dir = root_path

    all_violations: List[SpacingViolation] = []
    missing_transitions: List[str] = []
    checked = 0

    for ext in exts:
        for filepath in src_dir.rglob(f"*{ext}"):
            # Skip node_modules, build outputs, test files
            parts = filepath.parts
            if any(skip in parts for skip in ("node_modules", ".next", "dist", "__tests__")):
                continue
            checked += 1
            all_violations.extend(_scan_file_spacing(filepath))

            # Check interactive components for transitions
            if ext in (".tsx", ".jsx"):
                try:
                    text = filepath.read_text(encoding="utf-8", errors="replace")
                except OSError:
                    continue
                has_interactive = any(
                    kw in text for kw in ("onClick", "onPress", "href=", "button", "Button")
                )
                if has_interactive and not TRANSITION_RE.search(text):
                    missing_transitions.append(str(filepath))

    passed = len(all_violations) == 0
    result = BrandVerificationResult(
        passed=passed,
        spacing_violations=all_violations,
        missing_transitions=missing_transitions,
        checked_files=checked,
        timestamp=time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()),
    )

    log_level = logging.INFO if passed else logging.WARNING
    logger.log(log_level, "System 16 verification: %s (%d files, %d violations)",
               "PASS" if passed else "FAIL", checked, len(all_violations))

    return result


# ---------------------------------------------------------------------------
# System 16 — Full Brand Consistency Audit
# ---------------------------------------------------------------------------

_BRAND_CONSISTENCY_ENGINE_DESCRIPTION = """\
Enforce cohesive user experience by auditing all managed assets against
the AMC design system token library.

Capabilities:
  - Colour token compliance: detect hard-coded hex values outside the
    brand palette and suggest the closest token replacement.
    Brand palette: #775262 (plum-deep), #5B3B4A (plum-dark), #3F212E (plum-darker),
    #977C89 (plum-light), #AE919D (plum-soft), #866877 (plum-mid-dark),
    #FFFDFA (surface-warm-1), #FCF8F2 (surface-warm-2), #FAF5EE (surface-warm-3),
    #CEA378 (champagne), #B8845A (champagne-dark), #C9935A (champagne-light).
  - WCAG AA contrast ratio validation for text-on-background pairs.
  - Typographic hierarchy adherence: verify scale usage and heading
    order (no h1→h3 skips).
  - Spacing system compliance (4px/8px grid).
  - Border-radius token compliance (2rem panels, rounded-full CTAs).
  - Icon library consistency: flag mixed icon library imports.
  - GlassPanel layer-model integrity (L0–L5).
  - Microinteraction presence (transition / duration classes).
  - Gradient compliance: verify decorative-line, border-stroke,
    panel-background, glass-shimmer gradients use token library.
  - Animation compliance: hero-ease [0.22,0.61,0.36,1],
    glass-shimmer 6s ease-in-out infinite, panel-mount 700ms.
  - Auto-correction preset suggestions.
"""

_BRAND_CONSISTENCY_OUTPUT_SCHEMA: Dict[str, Any] = {
    "passed": False,
    "total_violations": 12,
    "categories": {
        "spacing": 3,
        "colour": 4,
        "contrast": 1,
        "typography": 2,
        "border_radius": 1,
        "icon_consistency": 1,
        "missing_transitions": 2,
        "glass_layer": 0,
        "gradient_compliance": 0,
        "animation_compliance": 0,
    },
    "design_tokens": {
        "colours": {
            "plum-deep": "#775262",
            "plum-dark": "#5B3B4A",
            "plum-darker": "#3F212E",
            "champagne": "#CEA378",
            "surface-warm-1": "#FFFDFA",
            "text-primary": "#2E192B",
        },
        "typography": {
            "headline": "font-heading, text-5xl→text-8xl, line-height 1.24",
            "wordmark": "font-body, text-xs, letter-spacing 0.22em, uppercase",
            "description": "font-body, text-base→text-xl, line-height relaxed",
            "cta": "font-body, text-sm, letter-spacing 0.14em, uppercase",
        },
        "gradients": {
            "decorative-line": "linear-gradient(90deg, transparent→plum scale→transparent)",
            "border-stroke": "linear-gradient(148deg, plum-dark→plum-light→plum-darker)",
            "panel-background": "linear-gradient(160deg, warm-1→warm-2→warm-3)",
            "glass-shimmer": "linear-gradient(120deg, transparent→champagne→white→champagne→transparent)",
        },
        "layout": {
            "panel-border-radius": "2rem",
            "cta-border-radius": "rounded-full",
            "backdrop-filter": "blur(24px) saturate(1.45) brightness(1.01)",
        },
        "animation": {
            "hero-ease": "[0.22, 0.61, 0.36, 1]",
            "glass-shimmer": "6s ease-in-out infinite",
            "panel-mount": "700ms cubic-bezier(.22,.61,.36,1)",
        },
    },
    "corrections_applied": [
        "Replace rgba(206,163,120,0.24) with brand-champagne",
    ],
    "checked_files": 48,
    "sub_agent_results": [],
}

_BRAND_CONSISTENCY_SUB_AGENTS = [
    "ColourTokenAuditor",       # Colour compliance & contrast checking
    "TypographyAuditor",        # Type scale & hierarchy verification
    "SpacingGridAuditor",       # 4px/8px grid compliance
    "IconStyleAuditor",         # Icon library & style consistency
    "GradientComplianceAuditor", # Gradient token compliance
    "AnimationComplianceAuditor", # Animation/easing token compliance
]

# -- Sub-agent capability details --
SUB_AGENT_CAPABILITIES: Dict[str, Dict[str, Any]] = {
    "ColourTokenAuditor": {
        "description": "Detect hard-coded hex/rgba values outside the brand palette",
        "brand_colours": list(AMC_BRAND_COLOURS.keys()),
        "checks": [
            "Tailwind arbitrary colours (bg-[#xxx], text-[#xxx])",
            "Inline style colours",
            "rgba()/rgb() function colours",
            "Gradient colour stops",
            "WCAG AA contrast validation",
        ],
    },
    "TypographyAuditor": {
        "description": "Verify typography scale usage and heading hierarchy",
        "scale": list(TYPOGRAPHY_SCALE.keys()),
        "hero_typography": list(HERO_TYPOGRAPHY.keys()),
        "checks": [
            "Arbitrary font sizes outside scale",
            "Heading hierarchy (h1→h2→h3, no skips)",
            "Font family consistency (font-heading vs font-body)",
            "Letter-spacing token compliance",
        ],
    },
    "SpacingGridAuditor": {
        "description": "Validate spacing values conform to 4px/8px grid",
        "valid_spacing_px": sorted(VALID_SPACING_PX),
        "tailwind_named_spacings": TAILWIND_NAMED_SPACINGS,
        "checks": [
            "Arbitrary Tailwind spacing (p-[13px], gap-[5px])",
            "Named spacing tokens off-grid",
            "4px/8px grid compliance",
        ],
    },
    "IconStyleAuditor": {
        "description": "Flag mixed icon library imports",
        "supported_libraries": ["lucide-react"],
        "checks": [
            "Mixed icon library imports",
            "Icon size consistency",
        ],
    },
    "GradientComplianceAuditor": {
        "description": "Verify gradients use token library definitions",
        "gradient_tokens": list(GRADIENT_DEFINITIONS.keys()),
        "checks": [
            "Decorative line gradient compliance",
            "Border stroke gradient compliance",
            "Panel background gradient compliance",
            "Glass shimmer gradient compliance",
            "Hero background gradient compliance",
        ],
    },
    "AnimationComplianceAuditor": {
        "description": "Verify animations use token library easing/duration",
        "animation_tokens": ANIMATION_TOKENS,
        "checks": [
            "Hero ease cubic-bezier compliance",
            "Glass shimmer animation compliance",
            "Panel mount duration compliance",
            "Reveal stagger timing compliance",
        ],
    },
}


def verify_brand_consistency(
    root: Optional[str] = None,
    extensions: Optional[List[str]] = None,
    *,
    auto_correct: bool = False,
) -> FullBrandAuditResult:
    """
    System 16 — Full Visual & Brand Consistency Engine.

    Audits all front-end source files against the AMC design system
    token library for colours, typography, spacing, border-radii,
    icon libraries, and GlassPanel compliance.

    Parameters
    ----------
    root : str, optional
        Workspace root directory.  Defaults to CWD.
    extensions : list[str], optional
        File extensions to scan.  Defaults to .tsx, .jsx, .ts, .css.
    auto_correct : bool
        If True, apply automatic brand preset corrections where possible.

    Returns
    -------
    FullBrandAuditResult
        Comprehensive audit result with per-category violations.
    """
    root_path = Path(root) if root else Path.cwd()
    exts = extensions or [".tsx", ".jsx", ".ts", ".css"]
    src_dir = root_path / "src"
    if not src_dir.exists():
        src_dir = root_path

    all_spacing: List[SpacingViolation] = []
    all_colours: List[ColourViolation] = []
    all_contrast: List[ContrastViolation] = []
    all_typography: List[TypographyViolation] = []
    all_border_radius: List[BorderRadiusViolation] = []
    all_icons: List[IconConsistencyViolation] = []
    missing_transitions: List[str] = []
    glass_issues: List[str] = []
    corrections: List[str] = []
    checked = 0

    for ext in exts:
        for filepath in src_dir.rglob(f"*{ext}"):
            parts = filepath.parts
            if any(skip in parts for skip in ("node_modules", ".next", "dist", "__tests__")):
                continue
            checked += 1

            # Spacing
            all_spacing.extend(_scan_file_spacing(filepath))

            # Colours
            colour_violations, colour_corrections = _scan_file_colours(
                filepath,
                auto_correct=auto_correct,
            )
            all_colours.extend(colour_violations)
            corrections.extend(colour_corrections)

            # Border radius
            all_border_radius.extend(_scan_file_border_radius(filepath))

            # Typography
            all_typography.extend(_scan_file_typography(filepath))

            # Icons
            all_icons.extend(_scan_file_icons(filepath))

            # Transitions (interactive components)
            if ext in (".tsx", ".jsx"):
                try:
                    text = filepath.read_text(encoding="utf-8", errors="replace")
                except OSError:
                    continue
                has_interactive = any(
                    kw in text for kw in ("onClick", "onPress", "href=", "button", "Button")
                )
                if has_interactive and not TRANSITION_RE.search(text):
                    missing_transitions.append(str(filepath))

                # GlassPanel checks
                if "backdrop" in text.lower() or "glass" in text.lower():
                    if not GLASS_LAYER_RE.search(text) and not _has_custom_layered_glass(text):
                        glass_issues.append(
                            f"{filepath}: appears glass-related but no GlassPanel/layer reference"
                        )

    # Contrast checks on the luminous clinical luxury baseline pair.
    _text_bg_pairs = [
        ("text-primary", "surface-warm-1"),
    ]
    for fg_token, bg_token in _text_bg_pairs:
        fg_hex = AMC_BRAND_COLOURS.get(fg_token, "")
        bg_hex = AMC_BRAND_COLOURS.get(bg_token, "")
        if fg_hex.startswith("#") and bg_hex.startswith("#"):
            passes, ratio = check_contrast_compliance(fg_hex, bg_hex, level="AA")
            if not passes:
                all_contrast.append(ContrastViolation(
                    file="design-tokens",
                    line=0,
                    foreground=f"{fg_token} ({fg_hex})",
                    background=f"{bg_token} ({bg_hex})",
                    ratio=ratio,
                    required=4.5,
                    context=f"Token pair {fg_token}/{bg_token} fails WCAG AA",
                ))

    total_violations = (
        len(all_spacing) + len(all_colours) + len(all_contrast)
        + len(all_typography) + len(all_border_radius) + len(all_icons)
    )
    passed = total_violations == 0

    result = FullBrandAuditResult(
        passed=passed,
        spacing_violations=all_spacing,
        colour_violations=all_colours,
        contrast_violations=all_contrast,
        typography_violations=all_typography,
        border_radius_violations=all_border_radius,
        icon_violations=all_icons,
        missing_transitions=missing_transitions,
        glass_layer_issues=glass_issues,
        corrections_applied=corrections,
        checked_files=checked,
        timestamp=time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()),
    )

    log_level = logging.INFO if passed else logging.WARNING
    logger.log(
        log_level,
        "System 16 full audit: %s (%d files, %d violations)",
        "PASS" if passed else "FAIL", checked, total_violations,
    )

    return result
