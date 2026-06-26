"""
runtime/event_mesh/
System 23 — Event Intelligence Mesh

Provides the full event-driven backbone for the 21-System Mesh.

Capabilities:
- Event taxonomy (canonical types + schema registry)
- Event publishing (typed publishers per system)
- Event subscriptions (pattern-based, filtered)
- Event routing (topology-aware, cluster-boundary enforcing)
- Event persistence (append-only event store)
- Event replay (cursor-based, filtered replay from store)
- Event observability (per-type metrics, dead-letter queue, health)
"""

from runtime.event_mesh.taxonomy import (
    EventCategory,
    EventTaxonomy,
    TaxonomyEntry,
)
from runtime.event_mesh.publisher import (
    EventPublisher,
    PublisherConfig,
    TypedPublisher,
)
from runtime.event_mesh.subscription import (
    EventSubscription,
    SubscriptionFilter,
    SubscriptionRegistry,
    SubscriptionHandle,
)
from runtime.event_mesh.router import (
    EventRouter,
    RouterConfig,
    RoutingDecision,
    RoutingRule,
    DeadLetterQueue,
)
from runtime.event_mesh.store import (
    EventStore,
    EventStoreConfig,
    StoredEvent,
    EventCursor,
)
from runtime.event_mesh.replay import (
    EventReplayer,
    ReplayConfig,
    ReplayResult,
    ReplayCursor,
)
from runtime.event_mesh.observability import (
    EventObservability,
    EventTypeMetrics,
    MeshHealthReport,
)

__all__ = [
    # Taxonomy
    "EventCategory",
    "EventTaxonomy",
    "TaxonomyEntry",
    # Publisher
    "EventPublisher",
    "PublisherConfig",
    "TypedPublisher",
    # Subscription
    "EventSubscription",
    "SubscriptionFilter",
    "SubscriptionRegistry",
    "SubscriptionHandle",
    # Router
    "EventRouter",
    "RouterConfig",
    "RoutingDecision",
    "RoutingRule",
    "DeadLetterQueue",
    # Store
    "EventStore",
    "EventStoreConfig",
    "StoredEvent",
    "EventCursor",
    # Replay
    "EventReplayer",
    "ReplayConfig",
    "ReplayResult",
    "ReplayCursor",
    # Observability
    "EventObservability",
    "EventTypeMetrics",
    "MeshHealthReport",
]

__version__ = "23.0.0"
__system_id__ = 23
