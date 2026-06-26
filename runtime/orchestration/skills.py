"""
runtime/orchestration/skills.py
Dynamic skill discovery and registry.

Implements:
- Skill registry with semantic search
- Dynamic skill discovery from agent outputs
- Skill similarity matching
- Skill versioning and deprecation
"""

from __future__ import annotations

import hashlib
import json
import threading
from dataclasses import dataclass, field
from datetime import datetime, timezone
from pathlib import Path
from typing import Dict, List, Optional, Set, Tuple

from runtime.interfaces import Result
from runtime.orchestration.router import SkillMatcher


# =============================================================================
# Skill Definition
# =============================================================================

@dataclass(frozen=True)
class SkillDefinition:
    """Definition of a skill that can be provided by agents."""

    skill_id: str
    name: str
    description: str
    input_schema: Dict[str, any]  # JSON Schema
    output_schema: Dict[str, any]  # JSON Schema
    example_inputs: List[Dict[str, any]] = field(default_factory=list)
    example_outputs: List[Dict[str, any]] = field(default_factory=list)
    tags: Set[str] = field(default_factory=set)
    required_capabilities: List[str] = field(default_factory=list)
    estimated_tokens_in: int = 500
    estimated_tokens_out: int = 500
    version: str = "1.0.0"
    deprecated: bool = False

    def to_embedding_text(self) -> str:
        """Generate text for semantic embedding."""
        return f"{self.name} {self.description} {' '.join(self.tags)}"


# =============================================================================
# Discovered Skill
# =============================================================================

@dataclass
class DiscoveredSkill:
    """A skill discovered from analyzing agent outputs."""

    skill_id: str
    discovered_from: str  # Agent ID that exhibited this skill
    discovery_timestamp: datetime
    input_pattern: str  # Regex or example
    output_pattern: str
    confidence: float  # 0-1 confidence in discovery
    usage_count: int = 0
    verified: bool = False

    def to_skill_definition(self) -> Optional[SkillDefinition]:
        """Convert to formal skill definition if verified."""
        if not self.verified:
            return None

        return SkillDefinition(
            skill_id=self.skill_id,
            name=self.skill_id.replace("-", " ").title(),
            description=f"Auto-discovered skill: {self.input_pattern}",
            input_schema={"type": "object"},  # Generic, should be refined
            output_schema={"type": "object"},
            tags={"auto-discovered"},
        )


# =============================================================================
# Skill Registry
# =============================================================================

class SkillRegistry:
    """Registry of available skills with semantic search."""

    def __init__(self, persistence_path: Optional[Path] = None) -> None:
        self._skills: Dict[str, SkillDefinition] = {}
        self._embeddings: Dict[str, List[float]] = {}
        self._matcher = SkillMatcher(dimensions=128)
        self._persistence_path = persistence_path
        self._lock = threading.Lock()

        if persistence_path and persistence_path.exists():
            self._load()

    def register(self, skill: SkillDefinition) -> None:
        """Register a skill."""
        with self._lock:
            self._skills[skill.skill_id] = skill
            self._embeddings[skill.skill_id] = self._matcher._embed(
                skill.to_embedding_text()
            )
            self._persist()

    def unregister(self, skill_id: str) -> None:
        """Unregister a skill."""
        with self._lock:
            self._skills.pop(skill_id, None)
            self._embeddings.pop(skill_id, None)
            self._persist()

    def get(self, skill_id: str) -> Optional[SkillDefinition]:
        """Get a skill by ID."""
        return self._skills.get(skill_id)

    def search(
        self,
        query: str,
        top_k: int = 5,
        min_similarity: float = 0.5,
    ) -> List[Tuple[SkillDefinition, float]]:
        """Search skills by semantic similarity."""
        query_embedding = self._matcher._embed(query)

        scores: List[Tuple[SkillDefinition, float]] = []

        with self._lock:
            for skill_id, skill in self._skills.items():
                if skill.deprecated:
                    continue

                skill_embedding = self._embeddings.get(skill_id)
                if skill_embedding:
                    similarity = self._cosine_similarity(
                        query_embedding, skill_embedding
                    )
                    if similarity >= min_similarity:
                        scores.append((skill, similarity))

        # Sort by similarity descending
        scores.sort(key=lambda x: x[1], reverse=True)
        return scores[:top_k]

    def find_by_capability(self, capability: str) -> List[SkillDefinition]:
        """Find skills requiring a specific capability."""
        results = []
        with self._lock:
            for skill in self._skills.values():
                if capability in skill.required_capabilities:
                    results.append(skill)
        return results

    def find_by_tag(self, tag: str) -> List[SkillDefinition]:
        """Find skills by tag."""
        results = []
        with self._lock:
            for skill in self._skills.values():
                if tag in skill.tags:
                    results.append(skill)
        return results

    def get_all(self) -> List[SkillDefinition]:
        """Get all registered skills."""
        with self._lock:
            return list(self._skills.values())

    def _cosine_similarity(self, a: List[float], b: List[float]) -> float:
        """Calculate cosine similarity between two vectors."""
        import math

        dot = sum(x * y for x, y in zip(a, b))
        mag_a = math.sqrt(sum(x * x for x in a))
        mag_b = math.sqrt(sum(x * x for x in b))

        if mag_a == 0 or mag_b == 0:
            return 0.0

        return dot / (mag_a * mag_b)

    def _persist(self) -> None:
        """Persist registry to disk."""
        if not self._persistence_path:
            return

        data = {
            "skills": {
                skill_id: {
                    "skill_id": s.skill_id,
                    "name": s.name,
                    "description": s.description,
                    "input_schema": s.input_schema,
                    "output_schema": s.output_schema,
                    "tags": list(s.tags),
                    "required_capabilities": s.required_capabilities,
                    "version": s.version,
                    "deprecated": s.deprecated,
                }
                for skill_id, s in self._skills.items()
            }
        }

        self._persistence_path.parent.mkdir(parents=True, exist_ok=True)
        with open(self._persistence_path, "w") as f:
            json.dump(data, f, indent=2)

    def register_defaults(self) -> None:
        """Pre-populate registry with the 16 canonical Mesh agent skills.

        Ensures the SkillRegistry is never empty at startup.
        Safe to call multiple times — existing entries are overwritten in place.
        """
        _STR = {"type": "string"}
        _OBJ = {"type": "object"}
        defaults: List[SkillDefinition] = [
            SkillDefinition(
                skill_id="code-generation",
                name="Code Generation",
                description="Generate source code in Python, TypeScript, JavaScript, Rust, or Go from a specification",
                input_schema={"type": "object", "properties": {"specification": _STR, "language": _STR}},
                output_schema={"type": "object", "properties": {"code": _STR, "language": _STR}},
                tags={"engineering", "code", "generation"},
                required_capabilities=["code_generation"],
                estimated_tokens_in=500,
                estimated_tokens_out=1000,
            ),
            SkillDefinition(
                skill_id="code-review",
                name="Code Review",
                description="Review code for quality, security vulnerabilities, and style issues",
                input_schema={"type": "object", "properties": {"code": _STR, "focus_areas": {"type": "array"}}},
                output_schema={"type": "object", "properties": {"findings": {"type": "array"}}},
                tags={"engineering", "review", "quality"},
                required_capabilities=["code_review"],
                estimated_tokens_in=1000,
                estimated_tokens_out=500,
            ),
            SkillDefinition(
                skill_id="code-refactoring",
                name="Code Refactoring",
                description="Suggest and apply code refactoring to improve readability and performance",
                input_schema={"type": "object", "properties": {"code": _STR, "goals": {"type": "array"}}},
                output_schema={"type": "object", "properties": {"suggestions": {"type": "array"}}},
                tags={"engineering", "refactoring", "quality"},
                required_capabilities=["code_generation"],
                estimated_tokens_in=800,
                estimated_tokens_out=600,
            ),
            SkillDefinition(
                skill_id="performance-analysis",
                name="Performance Analysis",
                description="Identify performance bottlenecks and suggest optimizations",
                input_schema=_OBJ,
                output_schema=_OBJ,
                tags={"performance", "analytics", "optimization"},
                required_capabilities=["performance"],
                estimated_tokens_in=600,
                estimated_tokens_out=400,
            ),
            SkillDefinition(
                skill_id="task-planning",
                name="Task Planning",
                description="Decompose complex objectives into ordered subtasks with dependencies",
                input_schema={"type": "object", "properties": {"objective": _STR}},
                output_schema={"type": "object", "properties": {"subtasks": {"type": "array"}}},
                tags={"planning", "orchestration", "decomposition"},
                required_capabilities=["planning"],
                estimated_tokens_in=400,
                estimated_tokens_out=600,
            ),
            SkillDefinition(
                skill_id="knowledge-retrieval",
                name="Knowledge Retrieval (RAG)",
                description="Retrieve relevant documents and context from the knowledge base using semantic search",
                input_schema={"type": "object", "properties": {"query": _STR, "limit": {"type": "integer"}}},
                output_schema={"type": "object", "properties": {"results": {"type": "array"}}},
                tags={"rag", "knowledge", "retrieval", "memory"},
                required_capabilities=["rag"],
                estimated_tokens_in=300,
                estimated_tokens_out=800,
            ),
            SkillDefinition(
                skill_id="code-review-quality",
                name="Quality Review",
                description="Review outputs for correctness, completeness, and quality standards",
                input_schema=_OBJ,
                output_schema=_OBJ,
                tags={"review", "quality", "validation"},
                required_capabilities=["code_review"],
                estimated_tokens_in=700,
                estimated_tokens_out=400,
            ),
            SkillDefinition(
                skill_id="parallel-execution",
                name="Parallel Execution",
                description="Coordinate and execute multiple agent tasks concurrently",
                input_schema=_OBJ,
                output_schema=_OBJ,
                tags={"orchestration", "parallel", "coordination"},
                required_capabilities=["parallel"],
                estimated_tokens_in=300,
                estimated_tokens_out=300,
            ),
            SkillDefinition(
                skill_id="content-writing",
                name="Content Writing",
                description="Write medical-safe, SEO-optimized web content following E-E-A-T guidelines",
                input_schema={"type": "object", "properties": {"topic": _STR, "tone": _STR, "target_audience": _STR}},
                output_schema={"type": "object", "properties": {"content": _STR, "word_count": {"type": "integer"}}},
                tags={"content", "writing", "seo", "medical"},
                required_capabilities=["writing"],
                estimated_tokens_in=400,
                estimated_tokens_out=1200,
            ),
            SkillDefinition(
                skill_id="design-system",
                name="Design System Application",
                description="Apply design system tokens, components, and patterns to UI implementations",
                input_schema=_OBJ,
                output_schema=_OBJ,
                tags={"design", "ui", "brand", "tokens"},
                required_capabilities=["design"],
                estimated_tokens_in=500,
                estimated_tokens_out=700,
            ),
            SkillDefinition(
                skill_id="i18n-localisation",
                name="Internationalisation",
                description="Translate and localise content for pl, en, de locales using next-intl",
                input_schema={"type": "object", "properties": {"content": _STR, "source_locale": _STR, "target_locales": {"type": "array"}}},
                output_schema=_OBJ,
                tags={"i18n", "localisation", "translation"},
                required_capabilities=["i18n"],
                estimated_tokens_in=600,
                estimated_tokens_out=900,
            ),
            SkillDefinition(
                skill_id="medical-content-review",
                name="Medical Content Review",
                description="Review content for medical accuracy, YMYL safety, and patient-appropriate language",
                input_schema={"type": "object", "properties": {"content": _STR}},
                output_schema={"type": "object", "properties": {"safe": {"type": "boolean"}, "findings": {"type": "array"}}},
                tags={"medical", "safety", "ymyl", "content"},
                required_capabilities=["medical"],
                estimated_tokens_in=800,
                estimated_tokens_out=400,
            ),
            SkillDefinition(
                skill_id="security-audit",
                name="Security Audit",
                description="Audit code and configurations for security vulnerabilities and compliance issues",
                input_schema=_OBJ,
                output_schema=_OBJ,
                tags={"security", "audit", "compliance", "vulnerability"},
                required_capabilities=["security"],
                estimated_tokens_in=900,
                estimated_tokens_out=500,
            ),
            SkillDefinition(
                skill_id="figma-to-code",
                name="Figma to Code",
                description="Convert Figma designs into production-ready React + Tailwind CSS components",
                input_schema=_OBJ,
                output_schema={"type": "object", "properties": {"component": _STR}},
                tags={"figma", "ui", "design", "react", "tailwind"},
                required_capabilities=["design"],
                estimated_tokens_in=700,
                estimated_tokens_out=1000,
            ),
            SkillDefinition(
                skill_id="repository-exploration",
                name="Repository Exploration",
                description="Explore and map an unknown codebase to understand structure and entry points",
                input_schema={"type": "object", "properties": {"path": _STR}},
                output_schema=_OBJ,
                tags={"exploration", "repository", "analysis"},
                required_capabilities=["exploration"],
                estimated_tokens_in=400,
                estimated_tokens_out=600,
            ),
            SkillDefinition(
                skill_id="system-monitoring",
                name="System Monitoring",
                description="Monitor system health, detect anomalies, and report on operational status",
                input_schema=_OBJ,
                output_schema=_OBJ,
                tags={"monitoring", "health", "observability", "alerting"},
                required_capabilities=["monitoring"],
                estimated_tokens_in=300,
                estimated_tokens_out=300,
            ),
        ]
        for skill in defaults:
            self.register(skill)

    def register_eec_skills(self, skills_json_path: Optional[Path] = None) -> int:
        """Load all EEC skills from skills/skills.json into the registry.

        Uses the pre-computed 128D ``embedding_vector`` from the JSON directly,
        so embeddings are consistent with ``scripts/update-skill-embeddings.py``.

        Returns the number of skills registered.
        """
        if skills_json_path is None:
            skills_json_path = Path(__file__).parent.parent.parent / "skills" / "skills.json"

        if not skills_json_path.exists():
            return 0

        with open(skills_json_path, "r") as f:
            data = json.load(f)

        _STR = {"type": "string"}
        _OBJ = {"type": "object"}
        count = 0

        for skill_id, entry in data.items():
            if skill_id.startswith("_"):
                continue

            embedding: Optional[List[float]] = entry.get("embedding_vector")
            keywords: List[str] = entry.get("keywords", [])
            dependencies: List[str] = entry.get("dependencies", [])
            risk: str = entry.get("risk_level", "low")

            skill = SkillDefinition(
                skill_id=skill_id,
                name=entry.get("name", skill_id),
                description=entry.get("description", ""),
                input_schema=_OBJ,
                output_schema=_OBJ,
                tags=set(keywords),
                required_capabilities=dependencies,
                version="1.0.0",
            )

            with self._lock:
                self._skills[skill_id] = skill
                if embedding and len(embedding) == self._matcher.dimensions:
                    self._embeddings[skill_id] = embedding
                else:
                    self._embeddings[skill_id] = self._matcher._embed(
                        skill.to_embedding_text()
                    )
            count += 1

        self._persist()
        return count

    def _load(self) -> None:
        """Load registry from disk."""
        if not self._persistence_path or not self._persistence_path.exists():
            return

        try:
            with open(self._persistence_path, "r") as f:
                data = json.load(f)

            for skill_id, skill_data in data.get("skills", {}).items():
                skill = SkillDefinition(
                    skill_id=skill_data["skill_id"],
                    name=skill_data["name"],
                    description=skill_data["description"],
                    input_schema=skill_data["input_schema"],
                    output_schema=skill_data["output_schema"],
                    tags=set(skill_data.get("tags", [])),
                    required_capabilities=skill_data.get("required_capabilities", []),
                    version=skill_data.get("version", "1.0.0"),
                    deprecated=skill_data.get("deprecated", False),
                )
                self._skills[skill_id] = skill
                self._embeddings[skill_id] = self._matcher._embed(
                    skill.to_embedding_text()
                )
        except Exception:
            pass  # Best effort load


# =============================================================================
# Skill Discovery
# =============================================================================

class SkillDiscovery:
    """Discovers new skills by analyzing agent execution patterns."""

    def __init__(self, registry: SkillRegistry) -> None:
        self.registry = registry
        self._discovered: Dict[str, DiscoveredSkill] = {}
        self._pattern_history: List[Dict[str, any]] = []
        self._lock = threading.Lock()

    def analyze_execution(
        self,
        agent_id: str,
        task_description: str,
        input_data: Dict[str, any],
        output_data: Dict[str, any],
    ) -> Optional[DiscoveredSkill]:
        """Analyze an execution for potential new skills."""
        # Create pattern signature
        input_pattern = self._extract_pattern(input_data)
        output_pattern = self._extract_pattern(output_data)

        # Check if this is a novel pattern
        pattern_id = self._hash_pattern(input_pattern, output_pattern)

        with self._lock:
            if pattern_id in self._discovered:
                # Existing pattern, increment usage
                skill = self._discovered[pattern_id]
                skill.usage_count += 1
                return skill

            # New pattern discovered
            skill = DiscoveredSkill(
                skill_id=f"discovered-{pattern_id[:8]}",
                discovered_from=agent_id,
                discovery_timestamp=datetime.now(timezone.utc),
                input_pattern=input_pattern,
                output_pattern=output_pattern,
                confidence=0.5,  # Initial confidence
            )

            self._discovered[pattern_id] = skill
            self._pattern_history.append({
                "timestamp": datetime.now(timezone.utc).isoformat(),
                "agent_id": agent_id,
                "task": task_description,
                "pattern_id": pattern_id,
            })

            return skill

    def verify_skill(self, pattern_id: str) -> bool:
        """Mark a discovered skill as verified."""
        with self._lock:
            skill = self._discovered.get(pattern_id)
            if skill and skill.usage_count >= 3:
                skill.verified = True

                # Convert to formal skill
                definition = skill.to_skill_definition()
                if definition:
                    self.registry.register(definition)

                return True
            return False

    def get_discovered_skills(
        self,
        min_confidence: float = 0.0,
        verified_only: bool = False,
    ) -> List[DiscoveredSkill]:
        """Get discovered skills."""
        with self._lock:
            skills = list(self._discovered.values())

            if verified_only:
                skills = [s for s in skills if s.verified]

            skills = [s for s in skills if s.confidence >= min_confidence]

            return sorted(skills, key=lambda s: s.confidence, reverse=True)

    def _extract_pattern(self, data: Dict[str, any]) -> str:
        """Extract structural pattern from data."""
        # Simplified pattern extraction
        if isinstance(data, dict):
            keys = sorted(data.keys())
            return f"dict:{','.join(keys)}"
        elif isinstance(data, list):
            return f"list:{len(data)}"
        else:
            return f"scalar:{type(data).__name__}"

    def _hash_pattern(self, input_pattern: str, output_pattern: str) -> str:
        """Hash pattern for identification."""
        combined = f"{input_pattern}|{output_pattern}"
        return hashlib.sha256(combined.encode()).hexdigest()[:16]

    def suggest_skills(
        self,
        task_description: str,
        top_k: int = 3,
    ) -> List[Tuple[SkillDefinition, float]]:
        """Suggest skills for a task."""
        # Search existing skills
        existing = self.registry.search(task_description, top_k=top_k)

        # Search discovered skills
        discovered = self.get_discovered_skills(min_confidence=0.7)

        # Combine results
        suggestions = existing.copy()

        for disc in discovered[:top_k]:
            definition = disc.to_skill_definition()
            if definition:
                suggestions.append((definition, disc.confidence))

        # Sort by confidence
        suggestions.sort(key=lambda x: x[1], reverse=True)

        return suggestions[:top_k]
