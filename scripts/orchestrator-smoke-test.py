#!/usr/bin/env python3
from __future__ import annotations

import argparse
import json
import logging
import sys
import tempfile
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
if str(ROOT) not in sys.path:
    sys.path.insert(0, str(ROOT))

import AMC_LangChain  # noqa: E402
from AMC_LangChain import (  # noqa: E402
    HotConfig,
    SkillRegistry,
    SubAgentEntry,
    SubAgentRegistry,
    _SKILLS_PATH,
    build_skill_inventory,
    discover_python_orchestrators,
    inspect_eec_hook,
    _register_default_subagents,
    assign_sub_agents,
    stable_text_embedding,
)
from main import run_cli  # noqa: E402


DEFAULT_PROMPT = "Polish the homepage CTA button copy and keep it medically safe."
EXPECTED_SKILL_COUNT = 33
AMC_LangChain.logger.setLevel(logging.WARNING)


def _run_boot_inventory_smoke() -> dict[str, object]:
    config = HotConfig(_SKILLS_PATH, poll_interval=60.0)
    try:
        skill_registry = SkillRegistry(config=config, embeddings_fn=stable_text_embedding)
        subagent_registry = SubAgentRegistry()
        _register_default_subagents(subagent_registry)

        inventory = build_skill_inventory(config.data)
        hook_status = inspect_eec_hook()
        orchestrators = discover_python_orchestrators(ROOT)

        if skill_registry.health()["total_skills"] != EXPECTED_SKILL_COUNT:
            raise RuntimeError(
                f"Unexpected skill count: {skill_registry.health()['total_skills']} != {EXPECTED_SKILL_COUNT}"
            )
        if inventory["total_skills"] != EXPECTED_SKILL_COUNT:
            raise RuntimeError(
                f"Inventory skill count mismatch: {inventory['total_skills']} != {EXPECTED_SKILL_COUNT}"
            )
        if not hook_status["eec_hook_removed"]:
            raise RuntimeError("Deprecated EEC hook is still configured in .claude/settings.json")
        if orchestrators["unexpected"]:
            raise RuntimeError(
                f"Unexpected orchestrator files detected: {', '.join(orchestrators['unexpected'])}"
            )

        return {
            "skills": inventory,
            "subagents_total": subagent_registry.health()["total"],
            "eec_hook": hook_status,
            "orchestrators": orchestrators,
        }
    finally:
        config.stop()


def _run_dynamic_skill_smoke() -> dict[str, object]:
    skill_blob = json.loads(_SKILLS_PATH.read_text(encoding="utf-8"))
    skill_blob["mesh_runtime_probe"] = {
        "name": "Mesh Runtime Probe",
        "description": "Probe that verifies the AMC mesh can hot-load and route a newly added skill.",
        "keywords": ["mesh", "runtime", "probe"],
        "risk_level": "low",
        "dependencies": [],
        "embedding_vector": [],
    }

    with tempfile.TemporaryDirectory() as tmp_dir:
        config_path = Path(tmp_dir) / "skills.json"
        config_path.write_text(json.dumps(skill_blob), encoding="utf-8")
        config = HotConfig(config_path, poll_interval=60.0)
        try:
            skill_registry = SkillRegistry(config=config, embeddings_fn=stable_text_embedding)
            subagent_registry = SubAgentRegistry()
            _register_default_subagents(subagent_registry)
            subagent_registry.register(
                SubAgentEntry(
                    name="DynamicSkillProbe",
                    capabilities=["mesh_runtime_probe"],
                    max_concurrent=1,
                )
            )

            skills = skill_registry.select_skills("Run a mesh runtime probe", top_k=6)
            assignments = assign_sub_agents(skills, subagent_registry)

            if not any(skill_id == "mesh_runtime_probe" for skill_id, _ in skills):
                raise RuntimeError("Newly added mesh_runtime_probe skill was not selected")
            if not any(
                agent.name == "DynamicSkillProbe" and "mesh_runtime_probe" in work.skill_ids
                for agent, work in assignments
            ):
                raise RuntimeError("Newly added mesh_runtime_probe skill was not assigned")

            return {
                "skill_count": skill_registry.health()["total_skills"],
                "selected_skills": [
                    {"skill_id": skill_id, "confidence": confidence}
                    for skill_id, confidence in skills
                ],
                "assigned_agents": [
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
        "boot": _run_boot_inventory_smoke(),
        "routing": _run_routing_smoke(args.prompt, args.top_k),
        "dynamic_skill": _run_dynamic_skill_smoke(),
        "handoff": _run_handoff_smoke(),
    }

    if args.json:
        print(json.dumps(report, indent=2))
        return 0

    print("Routing smoke:")
    for skill in report["routing"]["skills"]:
        print(f"  - {skill['skill_id']}: {skill['confidence']:.4f}")
    print("Boot smoke:")
    print(f"  - skills: {report['boot']['skills']['total_skills']}")
    print(f"  - subagents: {report['boot']['subagents_total']}")
    print(f"  - EEC hook removed: {report['boot']['eec_hook']['eec_hook_removed']}")
    print("Dynamic skill smoke:")
    print(f"  - temporary skill count: {report['dynamic_skill']['skill_count']}")
    print("Handoff smoke:")
    print(f"  - delegated argv: {' '.join(report['handoff']['argv'])}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())