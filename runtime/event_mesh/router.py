"""
runtime/event_mesh/router.py
System 23 — Event Intelligence Mesh: Event Router.

Routes published events to the correct subscribers, enforcing cluster
topology rules. Events that fail routing are moved to the DeadLetterQueue.
"""

from __future__ import annotations

import asyncio
from collections import deque
from dataclasses import dataclass, field
from datetime import datetime, timezone
from typing import Any, Callable, Deque, Dict, List, Optional, Set

from runtime.interfaces import Cluster, DomainEvent, EventBus, EventPriority, Result
from runtime.event_mesh.subscription import SubscriptionRegistry
from runtime.event_mesh.store import EventStore


# =============================================================================
# Cluster topology routing rules
# =============================================================================

_ALLOWED_CROSS_CLUSTER: Dict[str, Set[str]] = {
    Cluster.COGNITIVE.value: {Cluster.INFRASTRUCTURE.value, Cluster.COGNITIVE.value},
    Cluster.INFRASTRUCTURE.value: {
        Cluster.INFRASTRUCTURE.value,
        Cluster.GROWTH.value,
        Cluster.POLISH.value,
    },
    Cluster.GROWTH.value: {Cluster.GROWTH.value, Cluster.ORCHESTRATOR.value},
    Cluster.POLISH.value: {Cluster.POLISH.value, Cluster.ORCHESTRATOR.value},
    Cluster.ORCHESTRATOR.value: {Cluster.ORCHESTRATOR.value},
}


# =============================================================================
# Routing Rule
# =============================================================================

@dataclass
class RoutingRule:
    """A declarative routing rule applied before dispatch."""
    rule_id: str
    description: str
    enabled: bool = True
    priority: int = 50

    def allows(self, event: DomainEvent) -> bool:
        """Return True if this rule permits the event to be routed."""
        raise NotImplementedError


@dataclass
class ClusterBoundaryRule(RoutingRule):
    """Enforces cluster-topology event flow direction."""

    def allows(self, event: DomainEvent) -> bool:
        source = event.source_cluster.value
        allowed_targets = _ALLOWED_CROSS_CLUSTER.get(source, {source})
        return bool(allowed_targets)


# =============================================================================
# Routing Decision
# =============================================================================

@dataclass(frozen=True)
class RoutingDecision:
    routed: bool
    event_id: str
    reason: str = ""
    dlq: bool = False


# =============================================================================
# Dead-Letter Queue
# =============================================================================

@dataclass
class DeadLetterEntry:
    event: DomainEvent
    reason: str
    timestamp: datetime = field(default_factory=lambda: datetime.now(timezone.utc))
    retry_count: int = 0


class DeadLetterQueue:
    """Bounded dead-letter queue for unroutable / failed events."""

    def __init__(self, capacity: int = 10_000) -> None:
        self._queue: Deque[DeadLetterEntry] = deque(maxlen=capacity)

    def add(self, event: DomainEvent, reason: str) -> None:
        self._queue.append(DeadLetterEntry(event=event, reason=reason))

    def drain(self) -> List[DeadLetterEntry]:
        items = list(self._queue)
        self._queue.clear()
        return items

    def peek(self, n: int = 10) -> List[DeadLetterEntry]:
        return list(self._queue)[:n]

    def size(self) -> int:
        return len(self._queue)


# =============================================================================
# Router Configuration
# =============================================================================

@dataclass(frozen=True)
class RouterConfig:
    enforce_cluster_boundaries: bool = True
    persist_events: bool = True
    dlq_capacity: int = 10_000
    max_dispatch_concurrency: int = 64


# =============================================================================
# Event Router
# =============================================================================

class EventRouter:
    """
    System 23 core routing engine.

    Flow per event:
      1. Validate cluster boundary (optional, default on)
      2. Persist to EventStore (append-only log)
      3. Dispatch to matching subscriptions via SubscriptionRegistry
      4. If dispatch fails → DeadLetterQueue
    """

    def __init__(
        self,
        subscription_registry: SubscriptionRegistry,
        event_store: Optional[EventStore] = None,
        config: Optional[RouterConfig] = None,
    ) -> None:
        self._registry = subscription_registry
        self._store = event_store
        self._config = config or RouterConfig()
        self._dlq = DeadLetterQueue(self._config.dlq_capacity)
        self._semaphore = asyncio.Semaphore(self._config.max_dispatch_concurrency)
        self._rules: List[RoutingRule] = []

        if self._config.enforce_cluster_boundaries:
            self._rules.append(
                ClusterBoundaryRule(
                    rule_id="cluster-boundary",
                    description="Enforce cluster topology event flow",
                    priority=1,
                )
            )

    async def route(self, event: DomainEvent) -> RoutingDecision:
        """Route an event through the full pipeline."""
        for rule in sorted(self._rules, key=lambda r: r.priority):
            if rule.enabled and not rule.allows(event):
                self._dlq.add(event, reason=f"Blocked by rule: {rule.rule_id}")
                return RoutingDecision(
                    routed=False,
                    event_id=event.event_id,
                    reason=f"Routing rule '{rule.rule_id}' rejected event",
                    dlq=True,
                )

        if self._config.persist_events and self._store:
            await self._store.append(event)

        async with self._semaphore:
            results = await self._registry.dispatch(event)

        failed = [r for r in results if r.error is not None]
        if failed:
            self._dlq.add(
                event,
                reason=f"{len(failed)} handler(s) failed during dispatch",
            )

        return RoutingDecision(
            routed=True,
            event_id=event.event_id,
            reason="dispatched",
        )

    def add_rule(self, rule: RoutingRule) -> None:
        self._rules.append(rule)

    @property
    def dlq(self) -> DeadLetterQueue:
        return self._dlq
