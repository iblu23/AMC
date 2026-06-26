"""
runtime/configuration.py
Configuration management for the 21-System Mesh.

Implements a hierarchical configuration strategy with environment-based
resolution, secret management, and runtime reload capabilities.
"""

from __future__ import annotations

import json
import os
from dataclasses import dataclass, field
from pathlib import Path
from typing import Any, Dict, List, Optional, Set, Union

from runtime.interfaces import ConfigValue, ConfigurationProvider, Result


# =============================================================================
# Configuration Schema
# =============================================================================

@dataclass(frozen=True)
class ConfigSchema:
    """Schema definition for a configuration key."""

    key: str
    value_type: str  # string, int, float, bool, json, list
    required: bool = False
    default: Any = None
    sensitive: bool = False
    allowed_values: Optional[List[Any]] = None
    min_value: Optional[Union[int, float]] = None
    max_value: Optional[Union[int, float]] = None
    description: str = ""


# =============================================================================
# System Configuration Schemas
# =============================================================================

COGNITIVE_CLUSTER_SCHEMA: List[ConfigSchema] = [
    ConfigSchema(
        key="SKILL_REGISTRY_PATH",
        value_type="string",
        default="skills/skills.json",
        description="Path to the skill registry JSON file",
    ),
    ConfigSchema(
        key="ALLOWED_COMMANDS_PATH",
        value_type="string",
        default="skills/allowed_commands.json",
        description="Path to allowed commands whitelist",
    ),
    ConfigSchema(
        key="MAX_CONCURRENT_TASKS",
        value_type="int",
        default=4,
        min_value=1,
        max_value=16,
        description="Maximum concurrent sub-agent tasks",
    ),
    ConfigSchema(
        key="DEFAULT_TASK_TIMEOUT_SECONDS",
        value_type="int",
        default=120,
        min_value=10,
        max_value=600,
        description="Default timeout for task execution",
    ),
]

INFRASTRUCTURE_CLUSTER_SCHEMA: List[ConfigSchema] = [
    ConfigSchema(
        key="LOG_LEVEL",
        value_type="string",
        default="INFO",
        allowed_values=["DEBUG", "INFO", "WARNING", "ERROR", "CRITICAL"],
        description="Logging level for structured operation logging",
    ),
    ConfigSchema(
        key="CORRELATION_ID_LENGTH",
        value_type="int",
        default=12,
        min_value=8,
        max_value=32,
        description="Length of generated correlation IDs",
    ),
    ConfigSchema(
        key="METRICS_WINDOW_SECONDS",
        value_type="float",
        default=60.0,
        min_value=10.0,
        max_value=300.0,
        description="Metrics collection window in seconds",
    ),
    ConfigSchema(
        key="ENABLE_TELEMETRY",
        value_type="bool",
        default=True,
        description="Enable telemetry collection",
    ),
]

GROWTH_CLUSTER_SCHEMA: List[ConfigSchema] = [
    ConfigSchema(
        key="SEO_SCORE_THRESHOLD",
        value_type="float",
        default=0.7,
        min_value=0.0,
        max_value=1.0,
        description="Minimum SEO score threshold for publish gating",
    ),
    ConfigSchema(
        key="KEYWORD_BOOST_WEIGHT",
        value_type="float",
        default=0.3,
        min_value=0.0,
        max_value=1.0,
        description="Weight for keyword boost in skill routing",
    ),
    ConfigSchema(
        key="MAX_SKILL_RESULTS",
        value_type="int",
        default=6,
        min_value=1,
        max_value=20,
        description="Maximum skill results to return",
    ),
    ConfigSchema(
        key="SEMANTIC_MIN_SCORE",
        value_type="float",
        default=0.11,
        min_value=0.01,
        max_value=1.0,
        description="Minimum semantic similarity score for skill matching",
    ),
]

POLISH_CLUSTER_SCHEMA: List[ConfigSchema] = [
    ConfigSchema(
        key="BRAND_TOKEN_REGISTRY_PATH",
        value_type="string",
        default="core/design_token_registry.py",
        description="Path to design token registry",
    ),
    ConfigSchema(
        key="SPACING_GRID_BASE",
        value_type="int",
        default=4,
        min_value=2,
        max_value=8,
        description="Base spacing unit in pixels",
    ),
    ConfigSchema(
        key="WCAG_TARGET_LEVEL",
        value_type="string",
        default="AAA",
        allowed_values=["A", "AA", "AAA"],
        description="Target WCAG compliance level",
    ),
    ConfigSchema(
        key="ACCESSIBILITY_AUDIT_INTERVAL_HOURS",
        value_type="int",
        default=24,
        min_value=1,
        max_value=168,
        description="Interval between accessibility audits",
    ),
]

SECURITY_CLUSTER_SCHEMA: List[ConfigSchema] = [
    ConfigSchema(
        key="PII_REDACTION_ENABLED",
        value_type="bool",
        default=True,
        description="Enable PII redaction in logs",
    ),
    ConfigSchema(
        key="SECRET_KEY",
        value_type="string",
        required=True,
        sensitive=True,
        description="Master secret key for encryption",
    ),
    ConfigSchema(
        key="ALLOWED_FILE_EXTENSIONS",
        value_type="json",
        default='[".ts",".tsx",".js",".jsx",".json",".css",".html",".md",".py",".sql",".yml",".yaml"]',
        description="JSON array of allowed file extensions",
    ),
    ConfigSchema(
        key="MAX_FILE_SIZE_BYTES",
        value_type="int",
        default=2097152,  # 2MB
        min_value=1024,
        max_value=10485760,  # 10MB
        description="Maximum file size in bytes",
    ),
]

LLM_CLUSTER_SCHEMA: List[ConfigSchema] = [
    ConfigSchema(
        key="LLM_RATE_PER_SEC",
        value_type="float",
        default=1.0,
        min_value=0.1,
        max_value=10.0,
        description="LLM API rate limit (requests per second)",
    ),
    ConfigSchema(
        key="CIRCUIT_BREAKER_FAILURE_THRESHOLD",
        value_type="int",
        default=5,
        min_value=1,
        max_value=20,
        description="Consecutive failures before circuit opens",
    ),
    ConfigSchema(
        key="CIRCUIT_BREAKER_RESET_TIME_SECONDS",
        value_type="float",
        default=30.0,
        min_value=5.0,
        max_value=300.0,
        description="Seconds before circuit breaker auto-reset",
    ),
]

# Aggregate all schemas
ALL_CONFIG_SCHEMAS: Dict[str, List[ConfigSchema]] = {
    "cognitive": COGNITIVE_CLUSTER_SCHEMA,
    "infrastructure": INFRASTRUCTURE_CLUSTER_SCHEMA,
    "growth": GROWTH_CLUSTER_SCHEMA,
    "polish": POLISH_CLUSTER_SCHEMA,
    "security": SECURITY_CLUSTER_SCHEMA,
    "llm": LLM_CLUSTER_SCHEMA,
}


# =============================================================================
# Configuration Provider Implementation
# =============================================================================

class EnvironmentConfigProvider(ConfigurationProvider):
    """Configuration provider backed by environment variables.

    Follows the 12-factor app methodology for configuration management.
    """

    def __init__(self, prefix: str = "AMC_") -> None:
        self.prefix = prefix
        self._cache: Dict[str, ConfigValue] = {}
        self._loaded = False

    async def get(self, key: str) -> Result[Optional[ConfigValue], Exception]:
        """Get a configuration value by key."""
        env_key = f"{self.prefix}{key}"

        # Check cache first
        if key in self._cache:
            return Result.ok(self._cache[key])

        # Get from environment
        raw_value = os.environ.get(env_key)
        if raw_value is None:
            return Result.ok(None)

        # Find schema for this key
        schema = self._find_schema(key)
        if schema is None:
            # No schema, treat as string
            config_value = ConfigValue(
                key=key,
                value=raw_value,
                value_type="string",
                source="env",
                is_sensitive=False,
            )
        else:
            config_value = self._parse_value(raw_value, schema)

        self._cache[key] = config_value
        return Result.ok(config_value)

    async def get_required(self, key: str) -> Result[ConfigValue, Exception]:
        """Get a required configuration value."""
        result = await self.get(key)
        if result.error:
            return result

        if result.value is None:
            return Result.err(KeyError(f"Required configuration key '{key}' not found"))

        return Result.ok(result.value)

    async def reload(self) -> Result[None, Exception]:
        """Reload configuration from environment."""
        self._cache.clear()
        return Result.ok(None)

    def _find_schema(self, key: str) -> Optional[ConfigSchema]:
        """Find the schema for a given key."""
        for cluster_schemas in ALL_CONFIG_SCHEMAS.values():
            for schema in cluster_schemas:
                if schema.key == key:
                    return schema
        return None

    def _parse_value(self, raw: str, schema: ConfigSchema) -> ConfigValue:
        """Parse a raw string value according to schema."""
        value: Any = raw

        if schema.value_type == "int":
            value = int(raw)
        elif schema.value_type == "float":
            value = float(raw)
        elif schema.value_type == "bool":
            value = raw.lower() in ("true", "1", "yes", "on")
        elif schema.value_type == "json":
            value = json.loads(raw)
        elif schema.value_type == "list":
            value = [item.strip() for item in raw.split(",")]

        return ConfigValue(
            key=schema.key,
            value=value,
            value_type=schema.value_type,
            source="env",
            is_sensitive=schema.sensitive,
        )


class FileConfigProvider(ConfigurationProvider):
    """Configuration provider backed by JSON/YAML files."""

    def __init__(self, config_path: Union[str, Path]) -> None:
        self.config_path = Path(config_path)
        self._data: Dict[str, Any] = {}
        self._load()

    def _load(self) -> None:
        """Load configuration from file."""
        if not self.config_path.exists():
            return

        with open(self.config_path, "r") as f:
            if self.config_path.suffix == ".json":
                self._data = json.load(f)
            elif self.config_path.suffix in (".yaml", ".yml"):
                try:
                    import yaml

                    self._data = yaml.safe_load(f)
                except ImportError:
                    raise ImportError("PyYAML required for YAML config files")

    async def get(self, key: str) -> Result[Optional[ConfigValue], Exception]:
        """Get a configuration value by key."""
        if key not in self._data:
            return Result.ok(None)

        value = self._data[key]
        return Result.ok(
            ConfigValue(
                key=key,
                value=value,
                value_type=self._infer_type(value),
                source="file",
                is_sensitive=False,
            )
        )

    async def get_required(self, key: str) -> Result[ConfigValue, Exception]:
        """Get a required configuration value."""
        result = await self.get(key)
        if result.error:
            return result

        if result.value is None:
            return Result.err(KeyError(f"Required configuration key '{key}' not found"))

        return Result.ok(result.value)

    async def reload(self) -> Result[None, Exception]:
        """Reload configuration from file."""
        self._data.clear()
        self._load()
        return Result.ok(None)

    def _infer_type(self, value: Any) -> str:
        """Infer the type of a value."""
        if isinstance(value, bool):
            return "bool"
        if isinstance(value, int):
            return "int"
        if isinstance(value, float):
            return "float"
        if isinstance(value, list):
            return "list"
        if isinstance(value, dict):
            return "json"
        return "string"


class HierarchicalConfigProvider(ConfigurationProvider):
    """Hierarchical configuration provider with precedence:

    1. Environment variables (highest priority)
    2. Local config file
    3. Default values (lowest priority)
    """

    def __init__(
        self,
        env_provider: Optional[EnvironmentConfigProvider] = None,
        file_provider: Optional[FileConfigProvider] = None,
    ) -> None:
        self.env = env_provider or EnvironmentConfigProvider()
        self.file = file_provider
        self._defaults: Dict[str, ConfigValue] = {}
        self._build_defaults()

    def _build_defaults(self) -> None:
        """Build default values from schemas."""
        for cluster_schemas in ALL_CONFIG_SCHEMAS.values():
            for schema in cluster_schemas:
                if schema.default is not None:
                    self._defaults[schema.key] = ConfigValue(
                        key=schema.key,
                        value=schema.default,
                        value_type=schema.value_type,
                        source="default",
                        is_sensitive=schema.sensitive,
                    )

    async def get(self, key: str) -> Result[Optional[ConfigValue], Exception]:
        """Get configuration value with precedence: env > file > default."""
        # Try environment first
        env_result = await self.env.get(key)
        if env_result.error:
            return env_result
        if env_result.value is not None:
            return Result.ok(env_result.value)

        # Try file
        if self.file:
            file_result = await self.file.get(key)
            if file_result.error:
                return file_result
            if file_result.value is not None:
                return Result.ok(file_result.value)

        # Fall back to default
        default = self._defaults.get(key)
        return Result.ok(default)

    async def get_required(self, key: str) -> Result[ConfigValue, Exception]:
        """Get a required configuration value."""
        result = await self.get(key)
        if result.error:
            return result

        if result.value is None:
            return Result.err(KeyError(f"Required configuration key '{key}' not found"))

        return Result.ok(result.value)

    async def reload(self) -> Result[None, Exception]:
        """Reload all configuration sources."""
        await self.env.reload()
        if self.file:
            await self.file.reload()
        return Result.ok(None)

    def get_all_for_cluster(self, cluster: str) -> Dict[str, ConfigValue]:
        """Get all configuration values for a specific cluster."""
        schemas = ALL_CONFIG_SCHEMAS.get(cluster, [])
        result: Dict[str, ConfigValue] = {}

        for schema in schemas:
            default = self._defaults.get(schema.key)
            if default:
                result[schema.key] = default

        return result


# =============================================================================
# Configuration Validation
# =============================================================================

class ConfigurationValidator:
    """Validates configuration against schemas."""

    def __init__(self, provider: HierarchicalConfigProvider) -> None:
        self.provider = provider

    async def validate_all(self) -> Dict[str, List[str]]:
        """Validate all configuration values against schemas.

        Returns a dict of cluster name -> list of error messages.
        """
        errors: Dict[str, List[str]] = {}

        for cluster_name, schemas in ALL_CONFIG_SCHEMAS.items():
            cluster_errors: List[str] = []

            for schema in schemas:
                result = await self.provider.get(schema.key)
                if result.error:
                    cluster_errors.append(f"{schema.key}: {result.error}")
                    continue

                value = result.value
                if value is None:
                    if schema.required:
                        cluster_errors.append(f"{schema.key}: required but not set")
                    continue

                # Validate type
                if not self._validate_type(value.value, schema.value_type):
                    cluster_errors.append(
                        f"{schema.key}: expected {schema.value_type}, got {type(value.value).__name__}"
                    )
                    continue

                # Validate range for numeric types
                if schema.value_type in ("int", "float"):
                    num_val = float(value.value)
                    if schema.min_value is not None and num_val < schema.min_value:
                        cluster_errors.append(
                            f"{schema.key}: value {num_val} below minimum {schema.min_value}"
                        )
                    if schema.max_value is not None and num_val > schema.max_value:
                        cluster_errors.append(
                            f"{schema.key}: value {num_val} above maximum {schema.max_value}"
                        )

                # Validate allowed values
                if schema.allowed_values is not None:
                    if value.value not in schema.allowed_values:
                        cluster_errors.append(
                            f"{schema.key}: value '{value.value}' not in allowed values"
                        )

            if cluster_errors:
                errors[cluster_name] = cluster_errors

        return errors

    def _validate_type(self, value: Any, expected_type: str) -> bool:
        """Validate that a value matches the expected type."""
        if expected_type == "string":
            return isinstance(value, str)
        if expected_type == "int":
            return isinstance(value, int) and not isinstance(value, bool)
        if expected_type == "float":
            return isinstance(value, (int, float)) and not isinstance(value, bool)
        if expected_type == "bool":
            return isinstance(value, bool)
        if expected_type == "json":
            return isinstance(value, (dict, list))
        if expected_type == "list":
            return isinstance(value, list)
        return True


# =============================================================================
# Global Configuration Instance
# =============================================================================

_config_provider: Optional[HierarchicalConfigProvider] = None


def get_config_provider() -> HierarchicalConfigProvider:
    """Get the global configuration provider instance."""
    global _config_provider
    if _config_provider is None:
        _config_provider = HierarchicalConfigProvider()
    return _config_provider


def set_config_provider(provider: HierarchicalConfigProvider) -> None:
    """Set the global configuration provider instance."""
    global _config_provider
    _config_provider = provider
