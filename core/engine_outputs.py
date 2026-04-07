from __future__ import annotations

import copy
from dataclasses import dataclass
from typing import Any, Dict, List


@dataclass(frozen=True)
class ValidationIssue:
    path: str
    expected: str
    actual: str


class EngineOutputValidationError(ValueError):
    def __init__(self, engine_name: str, issues: List[ValidationIssue]) -> None:
        self.engine_name = engine_name
        self.issues = issues
        details = "; ".join(
            f"{issue.path}: expected {issue.expected}, got {issue.actual}"
            for issue in issues
        )
        super().__init__(f"{engine_name} output validation failed: {details}")


def clone_schema(schema: Dict[str, Any]) -> Dict[str, Any]:
    return copy.deepcopy(schema)


def _describe_type(value: Any) -> str:
    if isinstance(value, bool):
        return "bool"
    if isinstance(value, int):
        return "int"
    if isinstance(value, float):
        return "float"
    if isinstance(value, str):
        return "str"
    if isinstance(value, list):
        return "list"
    if isinstance(value, dict):
        return "dict"
    if value is None:
        return "None"
    return type(value).__name__


def _matches_scalar(example: Any, value: Any) -> bool:
    if isinstance(example, bool):
        return isinstance(value, bool)
    if isinstance(example, int):
        return isinstance(value, int) and not isinstance(value, bool)
    if isinstance(example, float):
        return isinstance(value, (int, float)) and not isinstance(value, bool)
    if isinstance(example, str):
        return isinstance(value, str)
    if example is None:
        return value is None
    return isinstance(value, type(example))


def _validate_against_example(
    payload: Any,
    example: Any,
    *,
    path: str,
    issues: List[ValidationIssue],
) -> None:
    if isinstance(example, dict):
        if not isinstance(payload, dict):
            issues.append(ValidationIssue(path, "dict", _describe_type(payload)))
            return
        for key, nested_example in example.items():
            nested_path = f"{path}.{key}" if path else key
            if key not in payload:
                issues.append(ValidationIssue(nested_path, _describe_type(nested_example), "missing"))
                continue
            _validate_against_example(payload[key], nested_example, path=nested_path, issues=issues)
        return

    if isinstance(example, list):
        if not isinstance(payload, list):
            issues.append(ValidationIssue(path, "list", _describe_type(payload)))
            return
        if not example:
            return
        item_example = example[0]
        for index, item in enumerate(payload):
            _validate_against_example(item, item_example, path=f"{path}[{index}]", issues=issues)
        return

    if not _matches_scalar(example, payload):
        issues.append(ValidationIssue(path, _describe_type(example), _describe_type(payload)))


def validate_engine_output(
    engine_name: str,
    schema_example: Dict[str, Any],
    payload: Dict[str, Any],
) -> Dict[str, Any]:
    issues: List[ValidationIssue] = []
    _validate_against_example(payload, schema_example, path="", issues=issues)
    if issues:
        raise EngineOutputValidationError(engine_name, issues)
    return payload