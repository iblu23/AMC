"""
runtime/event_mesh/observability.py
System 23 — Event Intelligence Mesh: Observability.

Tracks per-event-type metrics, dead-letter queue depth, subscription health,
and produces a MeshHealthReport snapshot. Designed for integration with
Prometheus / OpenTelemetry without hard-wiring those dependencies.
"""

from __future__ import annotations

import asyncio
from collections import defaultdict
from dataclasses import dataclass, field
from datetime import datetime, timezone
from typing import Any, Dict, List, Optional

from runtime.interfaces import DomainEvent, Result
from runtime.event_mesh.router import DeadLetterQueue
from runtime.event_mesh.store import EventStore
from runtime.event_mesh.subscription import SubscriptionRegistry


# =============================================================================
# Per-type Metrics
# =============================================================================

@dataclass
class EventTypeMetrics:
    event_type: str
    published_count: int = 0
    dispatched_count: int = 0
    failed_count: int = 0
    dlq_count: int = 0
    total_latency_ms: int = 0
    last_seen: Optional[datetime] = None

    @property
    def avg_latency_ms(self) -> float:
        if self.dispatched_count == 0:
            return 0.0
        return self.total_latency_ms / self.dispatched_count

    @property
    def error_rate(self) -> float:
        total = self.dispatched_count + self.failed_count
        return self.failed_count / total if total else 0.0


# =============================================================================
# Mesh Health Report
# =============================================================================

@dataclass(frozen=True)
class MeshHealthReport:
    timestamp: datetime
    total_events_published: int
    total_events_dispatched: int
    total_events_failed: int
    dlq_depth: int
    active_subscriptions: int
    store_position: int
    event_type_breakdown: Dict[str, EventTypeMetrics]
    healthy: bool

    @property
    def overall_error_rate(self) -> float:
        total = self.total_events_dispatched + self.total_events_failed
        return self.total_events_failed / total if total else 0.0


# =============================================================================
# Observability Collector
# =============================================================================

class EventObservability:
    """
    Collects metrics from router, store, and subscription registry.
    Call record_published() on each publish and record_dispatched() /
    record_failed() from the router for per-type tracking.
    """

    def __init__(
        self,
        store: Optional[EventStore] = None,
        registry: Optional[SubscriptionRegistry] = None,
        dlq: Optional[DeadLetterQueue] = None,
    ) -> None:
        self._store = store
        self._registry = registry
        self._dlq = dlq
        self._metrics: Dict[str, EventTypeMetrics] = defaultdict(
            lambda: EventTypeMetrics(event_type="")
        )
        self._lock = asyncio.Lock()
        self._total_published = 0
        self._total_dispatched = 0
        self._total_failed = 0

    async def record_published(self, event: DomainEvent) -> None:
        async with self._lock:
            m = self._get_or_create(event.event_type)
            m.published_count += 1
            m.last_seen = datetime.now(timezone.utc)
            self._total_published += 1

    async def record_dispatched(self, event: DomainEvent, latency_ms: int = 0) -> None:
        async with self._lock:
            m = self._get_or_create(event.event_type)
            m.dispatched_count += 1
            m.total_latency_ms += latency_ms
            self._total_dispatched += 1

    async def record_failed(self, event: DomainEvent) -> None:
        async with self._lock:
            m = self._get_or_create(event.event_type)
            m.failed_count += 1
            self._total_failed += 1

    async def record_dlq(self, event: DomainEvent) -> None:
        async with self._lock:
            m = self._get_or_create(event.event_type)
            m.dlq_count += 1

    async def get_health_report(self) -> MeshHealthReport:
        async with self._lock:
            breakdown = {k: v for k, v in self._metrics.items()}
            total_pub = self._total_published
            total_dis = self._total_dispatched
            total_fail = self._total_failed

        dlq_depth = self._dlq.size() if self._dlq else 0
        active_subs = self._registry.get_active_count() if self._registry else 0
        store_pos = await self._store.head_position() if self._store else 0

        error_rate = total_fail / (total_dis + total_fail) if (total_dis + total_fail) else 0.0
        healthy = error_rate < 0.05 and dlq_depth < 1000

        return MeshHealthReport(
            timestamp=datetime.now(timezone.utc),
            total_events_published=total_pub,
            total_events_dispatched=total_dis,
            total_events_failed=total_fail,
            dlq_depth=dlq_depth,
            active_subscriptions=active_subs,
            store_position=store_pos,
            event_type_breakdown=breakdown,
            healthy=healthy,
        )

    def _get_or_create(self, event_type: str) -> EventTypeMetrics:
        if event_type not in self._metrics:
            self._metrics[event_type] = EventTypeMetrics(event_type=event_type)
        return self._metrics[event_type]

    async def get_metrics_for(self, event_type: str) -> Optional[EventTypeMetrics]:
        async with self._lock:
            return self._metrics.get(event_type)
