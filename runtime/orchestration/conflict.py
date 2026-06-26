"""
runtime/orchestration/conflict.py
Conflict detection and resolution for divergent agent outputs.

Implements:
- Conflict detection strategies
- Resolution strategies (manual, automatic, mediated)
- Merge conflict handling
- Consensus building
"""

from __future__ import annotations

from dataclasses import dataclass, field
from enum import Enum
from typing import Any, Callable, Dict, List, Optional, Set, Tuple

from runtime.interfaces import Result
from runtime.orchestration.scheduler import ExecutionResult


# =============================================================================
# Conflict Types
# =============================================================================

class ConflictType(Enum):
    """Types of conflicts between agent outputs."""

    VALUE_MISMATCH = "value_mismatch"  # Different values for same key
    STRUCTURE_MISMATCH = "structure_mismatch"  # Different output structures
    MISSING_DATA = "missing_data"  # One output has data other doesn't
    CONTRADICTORY = "contradictory"  # Logically contradictory outputs
    DUPLICATE = "duplicate"  # Same output (not a conflict, but flagged)
    SEMANTIC = "semantic"  # Same meaning, different expression


# =============================================================================
# Conflict
# =============================================================================

@dataclass
class TaskConflict:
    """A detected conflict between agent outputs."""

    conflict_id: str
    conflict_type: ConflictType
    task_id: str
    agent_ids: List[str]
    field_path: str  # Path to conflicting field (e.g., "output.code")
    values: List[Any]  # The conflicting values
    severity: str  # low, medium, high, critical
    description: str
    auto_resolvable: bool = False
    resolution: Optional[Any] = None
    resolution_strategy: Optional[str] = None


# =============================================================================
# Resolution Strategies
# =============================================================================

class ConflictResolutionStrategy(Enum):
    """Strategies for resolving conflicts."""

    MANUAL = "manual"  # Human intervention required
    MAJORITY_VOTE = "majority_vote"  # Most common value wins
    AUTHORITY = "authority"  # Highest authority agent wins
    TIMESTAMP = "timestamp"  # Most recent value wins
    CONFIDENCE = "confidence"  # Highest confidence value wins
    MERGE = "merge"  # Attempt to merge values
    CONSENSUS = "consensus"  # Build consensus between agents
    ROLLBACK = "rollback"  # Reject all and retry


# =============================================================================
# Conflict Detector
# =============================================================================

class ConflictDetector:
    """Detects conflicts between agent execution results."""

    def __init__(self) -> None:
        self._conflict_handlers: Dict[ConflictType, Callable] = {
            ConflictType.VALUE_MISMATCH: self._handle_value_mismatch,
            ConflictType.STRUCTURE_MISMATCH: self._handle_structure_mismatch,
            ConflictType.MISSING_DATA: self._handle_missing_data,
            ConflictType.CONTRADICTORY: self._handle_contradictory,
            ConflictType.DUPLICATE: self._handle_duplicate,
            ConflictType.SEMANTIC: self._handle_semantic,
        }

    def detect(
        self,
        results: List[ExecutionResult],
        task_id: str,
    ) -> List[TaskConflict]:
        """Detect conflicts in execution results."""
        conflicts: List[TaskConflict] = []

        if len(results) < 2:
            return conflicts

        # Build field map
        field_values: Dict[str, Dict[str, Any]] = {}

        for r in results:
            if not r.success or not isinstance(r.output, dict):
                continue

            agent_id = r.agent_id or "unknown"
            self._extract_fields(r.output, "", field_values, agent_id)

        # Detect conflicts per field
        for field_path, agent_values in field_values.items():
            if len(agent_values) < 2:
                continue

            values = list(agent_values.values())
            agent_ids = list(agent_values.keys())

            # Check for value mismatches
            if not self._values_equal(values):
                conflict = TaskConflict(
                    conflict_id=f"conf-{task_id}-{field_path.replace('.', '-')}",
                    conflict_type=ConflictType.VALUE_MISMATCH,
                    task_id=task_id,
                    agent_ids=agent_ids,
                    field_path=field_path,
                    values=values,
                    severity=self._assess_severity(values),
                    description=f"Different values for field {field_path}",
                    auto_resolvable=len(set(str(v) for v in values)) <= 3,
                )
                conflicts.append(conflict)

        # Detect structure mismatches
        structures = [self._get_structure(r.output) for r in results if r.success]
        if len(set(structures)) > 1:
            conflict = TaskConflict(
                conflict_id=f"conf-{task_id}-structure",
                conflict_type=ConflictType.STRUCTURE_MISMATCH,
                task_id=task_id,
                agent_ids=[r.agent_id for r in results if r.success and r.agent_id],
                field_path="",
                values=structures,
                severity="medium",
                description="Different output structures",
                auto_resolvable=False,
            )
            conflicts.append(conflict)

        # Detect duplicates
        duplicates = self._find_duplicates(results)
        for dup_group in duplicates:
            conflict = TaskConflict(
                conflict_id=f"conf-{task_id}-dup-{dup_group[0]}",
                conflict_type=ConflictType.DUPLICATE,
                task_id=task_id,
                agent_ids=[results[i].agent_id for i in dup_group if results[i].agent_id],
                field_path="",
                values=[results[i].output for i in dup_group],
                severity="low",
                description="Duplicate outputs detected",
                auto_resolvable=True,
            )
            conflicts.append(conflict)

        return conflicts

    def _extract_fields(
        self,
        obj: Any,
        prefix: str,
        result: Dict[str, Dict[str, Any]],
        agent_id: str,
    ) -> None:
        """Recursively extract fields from object."""
        if isinstance(obj, dict):
            for key, value in obj.items():
                path = f"{prefix}.{key}" if prefix else key
                if isinstance(value, (dict, list)):
                    self._extract_fields(value, path, result, agent_id)
                else:
                    if path not in result:
                        result[path] = {}
                    result[path][agent_id] = value
        elif isinstance(obj, list):
            for i, item in enumerate(obj):
                path = f"{prefix}[{i}]"
                if isinstance(item, (dict, list)):
                    self._extract_fields(item, path, result, agent_id)
                else:
                    if path not in result:
                        result[path] = {}
                    result[path][agent_id] = item

    def _values_equal(self, values: List[Any]) -> bool:
        """Check if all values are equal."""
        if not values:
            return True
        first = values[0]
        return all(
            type(v) == type(first) and v == first
            for v in values[1:]
        )

    def _assess_severity(self, values: List[Any]) -> str:
        """Assess conflict severity."""
        # Critical: Different types or boolean vs non-boolean
        types = set(type(v).__name__ for v in values)
        if len(types) > 1:
            return "critical"

        # High: Numeric values differ significantly
        if all(isinstance(v, (int, float)) for v in values):
            if values:
                avg = sum(values) / len(values)
                variance = sum((v - avg) ** 2 for v in values) / len(values)
                if variance > avg * 0.1:  # >10% variance
                    return "high"

        # Medium: String values differ
        if all(isinstance(v, str) for v in values):
            return "medium"

        return "low"

    def _get_structure(self, obj: Any) -> str:
        """Get structural signature of object."""
        if isinstance(obj, dict):
            return f"dict:{','.join(sorted(obj.keys()))}"
        elif isinstance(obj, list):
            return f"list:{len(obj)}"
        else:
            return type(obj).__name__

    def _find_duplicates(self, results: List[ExecutionResult]) -> List[List[int]]:
        """Find duplicate results by content hash."""
        from collections import defaultdict

        hashes: Dict[str, List[int]] = defaultdict(list)

        for i, r in enumerate(results):
            if not r.success:
                continue
            content = str(r.output)
            h = str(hash(content))
            hashes[h].append(i)

        return [indices for indices in hashes.values() if len(indices) > 1]

    # Conflict handlers (for future extension)
    def _handle_value_mismatch(self, conflict: TaskConflict) -> Any:
        return None

    def _handle_structure_mismatch(self, conflict: TaskConflict) -> Any:
        return None

    def _handle_missing_data(self, conflict: TaskConflict) -> Any:
        return None

    def _handle_contradictory(self, conflict: TaskConflict) -> Any:
        return None

    def _handle_duplicate(self, conflict: TaskConflict) -> Any:
        return conflict.values[0] if conflict.values else None

    def _handle_semantic(self, conflict: TaskConflict) -> Any:
        return None


# =============================================================================
# Conflict Resolver
# =============================================================================

class ConflictResolver:
    """Resolves detected conflicts using configured strategies."""

    def __init__(
        self,
        default_strategy: ConflictResolutionStrategy = ConflictResolutionStrategy.MAJORITY_VOTE,
        authority_agents: Optional[List[str]] = None,
    ) -> None:
        self.default_strategy = default_strategy
        self.authority_agents = set(authority_agents or [])
        self._resolvers: Dict[ConflictResolutionStrategy, Callable] = {
            ConflictResolutionStrategy.MAJORITY_VOTE: self._resolve_by_vote,
            ConflictResolutionStrategy.AUTHORITY: self._resolve_by_authority,
            ConflictResolutionStrategy.TIMESTAMP: self._resolve_by_timestamp,
            ConflictResolutionStrategy.CONFIDENCE: self._resolve_by_confidence,
            ConflictResolutionStrategy.MERGE: self._resolve_by_merge,
            ConflictResolutionStrategy.CONSENSUS: self._resolve_by_consensus,
        }

    def resolve(
        self,
        conflicts: List[TaskConflict],
        results: List[ExecutionResult],
        strategy: Optional[ConflictResolutionStrategy] = None,
    ) -> Tuple[List[TaskConflict], int, int]:
        """Resolve conflicts and return updated list."""
        strategy = strategy or self.default_strategy
        resolver = self._resolvers.get(strategy, self._resolve_by_vote)

        resolved_count = 0
        for conflict in conflicts:
            if not conflict.auto_resolvable:
                continue

            resolution = resolver(conflict, results)
            if resolution is not None:
                conflict.resolution = resolution
                conflict.resolution_strategy = strategy.value
                conflict.auto_resolvable = True
                resolved_count += 1

        return conflicts, len(conflicts), resolved_count

    def _resolve_by_vote(self, conflict: TaskConflict, results: List[ExecutionResult]) -> Any:
        """Resolve by majority vote."""
        from collections import Counter

        if not conflict.values:
            return None

        str_values = [str(v) for v in conflict.values]
        counter = Counter(str_values)
        winner, count = counter.most_common(1)[0]

        # Return the actual value (not stringified)
        winner_idx = str_values.index(winner)
        return conflict.values[winner_idx]

    def _resolve_by_authority(
        self,
        conflict: TaskConflict,
        results: List[ExecutionResult],
    ) -> Any:
        """Resolve by authority agent."""
        # Find result from authority agent
        for agent_id in self.authority_agents:
            if agent_id in conflict.agent_ids:
                idx = conflict.agent_ids.index(agent_id)
                return conflict.values[idx]

        # Fall back to first value
        return conflict.values[0] if conflict.values else None

    def _resolve_by_timestamp(
        self,
        conflict: TaskConflict,
        results: List[ExecutionResult],
    ) -> Any:
        """Resolve by most recent timestamp."""
        # Find result with latest timestamp
        latest = None
        latest_time = 0

        for result in results:
            if result.agent_id in conflict.agent_ids:
                ts = result.timestamp.timestamp() if result.timestamp else 0
                if ts > latest_time:
                    latest_time = ts
                    latest = result.output

        return latest

    def _resolve_by_confidence(
        self,
        conflict: TaskConflict,
        results: List[ExecutionResult],
    ) -> Any:
        """Resolve by confidence score."""
        # Find result with highest confidence
        best = None
        best_confidence = -1

        for result in results:
            if result.agent_id in conflict.agent_ids:
                conf = 0
                if isinstance(result.output, dict):
                    conf = result.output.get("confidence", 0)

                if conf > best_confidence:
                    best_confidence = conf
                    best = result.output

        return best

    def _resolve_by_merge(
        self,
        conflict: TaskConflict,
        results: List[ExecutionResult],
    ) -> Any:
        """Resolve by merging values."""
        if all(isinstance(v, dict) for v in conflict.values):
            merged = {}
            for v in conflict.values:
                merged.update(v)
            return merged
        elif all(isinstance(v, list) for v in conflict.values):
            combined = []
            for v in conflict.values:
                combined.extend(v)
            return list(set(combined))  # Deduplicate
        else:
            return conflict.values[0] if conflict.values else None

    def _resolve_by_consensus(
        self,
        conflict: TaskConflict,
        results: List[ExecutionResult],
    ) -> Any:
        """Build consensus by finding common subset."""
        if not conflict.values:
            return None

        if all(isinstance(v, dict) for v in conflict.values):
            # Find common keys
            common_keys = set(conflict.values[0].keys())
            for v in conflict.values[1:]:
                common_keys &= set(v.keys())

            # Build consensus with common values only
            consensus = {}
            for key in common_keys:
                key_values = [v[key] for v in conflict.values]
                if self._all_equal(key_values):
                    consensus[key] = key_values[0]

            return consensus

        return conflict.values[0]

    def _all_equal(self, values: List[Any]) -> bool:
        """Check if all values are equal."""
        if not values:
            return True
        return all(v == values[0] for v in values)
