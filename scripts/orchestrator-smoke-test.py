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

import AMC_LangChain  # noqa: E402
from AMC_LangChain import (  # noqa: E402
    HotConfig,
    SkillRegistry,
    SubAgentRegistry,
    _SKILLS_PATH,
    _register_default_subagents,
    assign_sub_agents,
    stable_text_embedding,
)
from main import run_cli  # noqa: E402


DEFAULT_PROMPT = "Polish the homepage CTA button copy and keep it medically safe."
AMC_LangChain.logger.setLevel(logging.WARNING)


def _run_routing_smoke(prompt: str, top_k: int) -> dict[str, object]:
    config = HotConfig(_SKILLS_PATH, poll_interval=60.0)
    try:
        skill_registry = SkillRegistry(config=config, embeddings_fn=stable_text_embedding)
        subagent_registry = SubAgentRegistry()
        _register_default_subagents(subagent_registry)

        skills = skill_registry.select_skills(prompt, top_k=top_k)
        assignments = assign_sub_agents(skills, subagent_registry)
        if not skills:
            raise RuntimeError("No skills were selected for the smoke prompt.")
        if not assignments:
            raise RuntimeError("No sub-agents were assigned for the smoke prompt.")

        return {
            "prompt": prompt,
            "skills": [
                {"skill_id": skill_id, "confidence": confidence}
                for skill_id, confidence in skills
            ],
            "subagents": [
                {
                    "agent": agent.name,
                    "task_id": work.task_id,
                    "skill_ids": list(work.skill_ids),
                }
                for agent, work in assignments
            ],
        }
    finally:
        config.stop()


def _run_handoff_smoke() -> dict[str, object]:
    recorded: dict[str, object] = {}
    original_main = AMC_LangChain.main

    def fake_main() -> None:
        recorded["argv"] = list(sys.argv)

    AMC_LangChain.main = fake_main
    try:
        exit_code = run_cli([str(ROOT)])
    finally:
        AMC_LangChain.main = original_main

    argv = recorded.get("argv")
    if exit_code != 0:
        raise RuntimeError(f"main.run_cli returned {exit_code}")
    if not isinstance(argv, list) or len(argv) < 2:
        raise RuntimeError("main.py did not delegate to AMC_LangChain.main")
    if argv[0] != "AMC_LangChain.py":
        raise RuntimeError(f"Unexpected delegated argv[0]: {argv[0]}")
    if Path(argv[1]).resolve() != ROOT.resolve():
        raise RuntimeError(f"Unexpected delegated workspace path: {argv[1]}")

    return {
        "delegated": True,
        "argv": argv,
        "workspace": str(ROOT),
    }


def main() -> int:
    parser = argparse.ArgumentParser(
        description="Smoke test AMC routing and main.py handoff orchestration paths.",
    )
    parser.add_argument(
        "--prompt",
        default=DEFAULT_PROMPT,
        help="Prompt used for semantic routing smoke testing.",
    )
    parser.add_argument(
        "--top-k",
        type=int,
        default=4,
        help="Maximum number of skills to include in routing output.",
    )
    parser.add_argument(
        "--json",
        action="store_true",
        help="Emit machine-readable JSON output.",
    )
    args = parser.parse_args()

    report = {
        "routing": _run_routing_smoke(args.prompt, args.top_k),
        "handoff": _run_handoff_smoke(),
    }

    if args.json:
        print(json.dumps(report, indent=2))
        return 0

    print("Routing smoke:")
    for skill in report["routing"]["skills"]:
        print(f"  - {skill['skill_id']}: {skill['confidence']:.4f}")
    print("Handoff smoke:")
    print(f"  - delegated argv: {' '.join(report['handoff']['argv'])}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())