#!/usr/bin/env python3
from __future__ import annotations

import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
if str(ROOT) not in sys.path:
    sys.path.insert(0, str(ROOT))

from AMC_LangChain import _SKILL_EMBEDDING_DIMENSIONS, stable_text_embedding  # noqa: E402


SKILLS_PATH = ROOT / "skills" / "skills.json"


def _skill_text(skill: dict[str, object]) -> str:
    parts: list[str] = [
        str(skill.get("name", "")),
        str(skill.get("description", "")),
    ]
    keywords = skill.get("keywords", [])
    if isinstance(keywords, list) and keywords:
        parts.append(" ".join(str(keyword) for keyword in keywords))
    dependencies = skill.get("dependencies", [])
    if isinstance(dependencies, list) and dependencies:
        parts.append(" ".join(str(dependency) for dependency in dependencies))
    return "\n".join(part for part in parts if part).strip()


def main() -> int:
    with SKILLS_PATH.open("r", encoding="utf-8") as handle:
        data = json.load(handle)

    updated = 0
    meta = data.setdefault("_meta", {})
    meta["embedding_model"] = "deterministic-v1"
    meta["embedding_dimensions"] = _SKILL_EMBEDDING_DIMENSIONS
    meta["embedding_source"] = "scripts/update-skill-embeddings.py"

    for skill_id, skill in data.items():
        if skill_id.startswith("_"):
            continue
        if not isinstance(skill, dict):
            continue
        skill["embedding_vector"] = stable_text_embedding(_skill_text(skill))
        updated += 1

    with SKILLS_PATH.open("w", encoding="utf-8") as handle:
        json.dump(data, handle, indent=2)
        handle.write("\n")

    print(f"Updated embeddings for {updated} skills in {SKILLS_PATH}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())