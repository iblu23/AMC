"""
runtime/agents/registry.py
Agent registry for auto-discovery and management of all mesh agents.

Provides:
- Auto-discovery of all 16 agents
- Registration and lookup by ID
- Capability-based agent selection
- Health monitoring
"""

from __future__ import annotations

import importlib
import inspect
import pkgutil
from typing import Any, Dict, List, Optional, Type

from runtime.agents.base import BaseAgent
from runtime.interfaces import AgentCapability, Result


# =============================================================================
# Agent Registry
# =============================================================================

class AgentRegistry:
    """
    Central registry for all agents in the mesh.

    Auto-discovers agents from core, specialists, and subagents packages.
    Provides lookup by ID, capability-based filtering, and health monitoring.
    """

    _instance: Optional["AgentRegistry"] = None

    def __new__(cls) -> "AgentRegistry":
        if cls._instance is None:
            cls._instance = super().__new__(cls)
            cls._instance._initialized = False
        return cls._instance

    def __init__(self) -> None:
        if self._initialized:
            return

        self._agents: Dict[str, BaseAgent] = {}
        self._agent_classes: Dict[str, Type[BaseAgent]] = {}
        self._capability_index: Dict[AgentCapability, List[str]] = {}
        self._initialized = True

    @property
    def agent_count(self) -> int:
        """Return number of registered agents."""
        return len(self._agents)

    def register(self, agent: BaseAgent) -> None:
        """Register an agent instance."""
        self._agents[agent.agent_id] = agent
        self._agent_classes[agent.agent_id] = type(agent)

        # Index by capability
        for cap in agent.capabilities:
            if cap not in self._capability_index:
                self._capability_index[cap] = []
            if agent.agent_id not in self._capability_index[cap]:
                self._capability_index[cap].append(agent.agent_id)

    def unregister(self, agent_id: str) -> bool:
        """Unregister an agent by ID."""
        if agent_id not in self._agents:
            return False

        agent = self._agents[agent_id]

        # Remove from capability index
        for cap in agent.capabilities:
            if cap in self._capability_index:
                if agent_id in self._capability_index[cap]:
                    self._capability_index[cap].remove(agent_id)

        del self._agents[agent_id]
        del self._agent_classes[agent_id]
        return True

    def get(self, agent_id: str) -> Optional[BaseAgent]:
        """Get agent by ID."""
        return self._agents.get(agent_id)

    def get_class(self, agent_id: str) -> Optional[Type[BaseAgent]]:
        """Get agent class by ID."""
        return self._agent_classes.get(agent_id)

    def list_agents(self) -> List[str]:
        """List all registered agent IDs."""
        return list(self._agents.keys())

    def find_by_capability(
        self, capability: AgentCapability
    ) -> List[BaseAgent]:
        """Find all agents with a given capability."""
        agent_ids = self._capability_index.get(capability, [])
        return [self._agents[aid] for aid in agent_ids if aid in self._agents]

    def find_by_capabilities(
        self, capabilities: List[AgentCapability], match_all: bool = False
    ) -> List[BaseAgent]:
        """
        Find agents by capabilities.

        Args:
            capabilities: List of required capabilities
            match_all: If True, agent must have ALL capabilities
                      If False, agent must have ANY capability
        """
        if not capabilities:
            return list(self._agents.values())

        if match_all:
            # Agent must have all capabilities
            agent_ids: Optional[set] = None
            for cap in capabilities:
                cap_agents = set(self._capability_index.get(cap, []))
                if agent_ids is None:
                    agent_ids = cap_agents
                else:
                    agent_ids &= cap_agents
            return (
                [self._agents[aid] for aid in agent_ids if aid in self._agents]
                if agent_ids
                else []
            )
        else:
            # Agent must have any capability
            agent_ids: set = set()
            for cap in capabilities:
                agent_ids.update(self._capability_index.get(cap, []))
            return [self._agents[aid] for aid in agent_ids if aid in self._agents]

    def select_best_for_task(
        self,
        required_capabilities: List[AgentCapability],
        context: Optional[Dict[str, Any]] = None,
    ) -> Optional[BaseAgent]:
        """
        Select best agent for a task based on capabilities.

        Simple scoring: agent with most matching capabilities wins.
        Could be enhanced with performance history, load, etc.
        """
        candidates = self.find_by_capabilities(required_capabilities, match_all=True)

        if not candidates:
            # Fall back to any matching capability
            candidates = self.find_by_capabilities(required_capabilities, match_all=False)

        if not candidates:
            return None

        # Score by number of matching capabilities
        def score(agent: BaseAgent) -> int:
            return sum(1 for cap in required_capabilities if cap in agent.capabilities)

        # Return highest scoring agent
        return max(candidates, key=score)

    async def initialize_all(self) -> Dict[str, Result[None, Exception]]:
        """Initialize all registered agents."""
        results: Dict[str, Result[None, Exception]] = {}
        for agent_id, agent in self._agents.items():
            results[agent_id] = await agent.initialize()
        return results

    async def health_check_all(self) -> Dict[str, Any]:
        """Perform health check on all agents."""
        results = {}
        for agent_id, agent in self._agents.items():
            health = await agent.health_check()
            results[agent_id] = {
                "status": health.status,
                "message": health.message,
                "checks": health.checks,
            }
        return results

    async def shutdown_all(self) -> Dict[str, Result[None, Exception]]:
        """Shutdown all registered agents."""
        results: Dict[str, Result[None, Exception]] = {}
        for agent_id, agent in self._agents.items():
            results[agent_id] = await agent.shutdown()
        return results

    def _discover_agents(self) -> None:
        """Auto-discover and register all agents."""
        # Import all agent modules to trigger registration
        packages = [
            "runtime.agents.core",
            "runtime.agents.specialists",
            "runtime.agents.subagents",
        ]

        for package_name in packages:
            try:
                package = importlib.import_module(package_name)
                if hasattr(package, "__path__"):
                    for _, name, ispkg in pkgutil.iter_modules(package.__path__):
                        if not ispkg and not name.startswith("_"):
                            try:
                                module = importlib.import_module(
                                    f"{package_name}.{name}"
                                )
                                # Look for agent classes
                                for attr_name in dir(module):
                                    attr = getattr(module, attr_name)
                                    if (
                                        inspect.isclass(attr)
                                        and issubclass(attr, BaseAgent)
                                        and attr is not BaseAgent
                                        and not inspect.isabstract(attr)
                                    ):
                                        # Found an agent class
                                        try:
                                            instance = attr()
                                            self.register(instance)
                                        except Exception:
                                            pass
                            except Exception:
                                pass
            except Exception:
                pass


# =============================================================================
# Global Registry Access
# =============================================================================

_registry: Optional[AgentRegistry] = None


def get_registry() -> AgentRegistry:
    """Get or create the global agent registry."""
    global _registry
    if _registry is None:
        _registry = AgentRegistry()
        _registry._discover_agents()
    return _registry


def reset_registry() -> None:
    """Reset the global registry (mainly for testing)."""
    global _registry
    _registry = None
    AgentRegistry._instance = None
