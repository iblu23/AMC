#!/usr/bin/env python3
from __future__ import annotations

import argparse
import json
import logging
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
if str(ROOT) not in sys.path:
    sys.path.insert(0, str(ROOT))

from AMC_LangChain import (  # noqa: E402
    HotConfig,
    SkillRegistry,
    SubAgentRegistry,
    _SKILLS_PATH,
    _register_default_subagents,
    assign_sub_agents,
    logger,
    stable_text_embedding,
)


DEFAULT_PROMPTS = [
    "Harden the admin login flow and audit JWT handling.",
    "Polish the homepage hero and improve consultation conversion.",
    "Investigate why the procedures page is slow on mobile and improve LCP.",
    "Translate the admin staff management area to German and Polish.",
    "Draft a medically safe FAQ for rhinoplasty recovery.",
]


def _build_results(prompts: list[str], top_k: int) -> list[dict[str, object]]:
    config = HotConfig(_SKILLS_PATH, poll_interval=60.0)
    try:
        skill_registry = SkillRegistry(config=config, embeddings_fn=stable_text_embedding)
        subagent_registry = SubAgentRegistry()
        _register_default_subagents(subagent_registry)

        results: list[dict[str, object]] = []
        for prompt in prompts:
            skills = skill_registry.select_skills(prompt, top_k=top_k)
            assignments = assign_sub_agents(skills, subagent_registry)
            results.append(
                {
                    "prompt": prompt,
                    "skills": [
                        {"skill_id": skill_id, "confidence": confidence}
                        for skill_id, confidence in skills
                    ],
                    "subagents": [
                        {
                            "agent": agent.name,
                            "task_id": work.task_id,
                            "skill_ids": work.skill_ids,
                        }
                        for agent, work in assignments
                    ],
                }
            )
        return results
    finally:
        config.stop()


def main() -> int:
    parser = argparse.ArgumentParser(
        description="Smoke test semantic intent routing for AMC_LangChain.py",
    )
    parser.add_argument(
        "prompts",
        nargs="*",
        help="Optional prompts to test. Uses a default prompt set when omitted.",
    )
    parser.add_argument(
        "--top-k",
        type=int,
        default=4,
        help="Maximum number of skills to display per prompt.",
    )
    parser.add_argument(
        "--json",
        action="store_true",
        help="Emit machine-readable JSON output.",
    )
    args = parser.parse_args()
    logger.setLevel(logging.WARNING)

    prompts = args.prompts or DEFAULT_PROMPTS
    results = _build_results(prompts, args.top_k)

    if args.json:
        print(json.dumps(results, indent=2))
        return 0

    for item in results:
        print(f"Prompt: {item['prompt']}")
        print("  Skills:")
        for skill in item["skills"]:
            print(f"    - {skill['skill_id']}: {skill['confidence']:.4f}")
        print("  Sub-agents:")
        for subagent in item["subagents"]:
            skills = ", ".join(subagent["skill_ids"])
            print(f"    - {subagent['agent']} ({skills})")
        print()

    return 0


if __name__ == "__main__":
    raise SystemExit(main())