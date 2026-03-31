from __future__ import annotations

import json
import re
from functools import lru_cache
from pathlib import Path
from typing import Any, Dict

TOKEN_REGISTRY_START = "<!-- AMC_TOKEN_REGISTRY_START -->"
TOKEN_REGISTRY_END = "<!-- AMC_TOKEN_REGISTRY_END -->"

_TOKEN_BLOCK_RE = re.compile(r"```json\s*(\{.*?\})\s*```", re.DOTALL)
_REQUIRED_TOP_LEVEL_KEYS = {
    "AMC_BRAND_COLOURS",
    "HERO_TYPOGRAPHY",
    "GRADIENT_DEFINITIONS",
    "ANIMATION_TOKENS",
    "LAYOUT_TOKENS",
    "REFERENCE_COMPONENTS",
    "RUNTIME_COMPONENT_ALIASES",
}


def _default_design_path() -> Path:
    return Path(__file__).resolve().parents[1] / "DESIGN.md"


@lru_cache(maxsize=1)
def load_design_token_registry(design_path: str | Path | None = None) -> Dict[str, Any]:
    path = Path(design_path) if design_path else _default_design_path()
    raw = path.read_text(encoding="utf-8")

    start = raw.find(TOKEN_REGISTRY_START)
    end = raw.find(TOKEN_REGISTRY_END)
    if start == -1 or end == -1 or end <= start:
        raise ValueError(
            f"Design token registry markers were not found in {path}. "
            "DESIGN.md must contain the canonical AMC token registry block."
        )

    registry_section = raw[start + len(TOKEN_REGISTRY_START):end]
    match = _TOKEN_BLOCK_RE.search(registry_section)
    if not match:
        raise ValueError(f"Design token registry JSON block was not found in {path}.")

    registry = json.loads(match.group(1))
    missing_keys = sorted(_REQUIRED_TOP_LEVEL_KEYS - set(registry.keys()))
    if missing_keys:
        raise ValueError(
            f"Design token registry in {path} is missing required keys: {', '.join(missing_keys)}"
        )

    return registry