"""
tests/unit/test_system_23_event_mesh.py
Unit tests for System 23 — Event Intelligence Mesh.
"""

import asyncio
import pytest

from runtime.event_mesh.taxonomy import EventCategory, EventTaxonomy, TaxonomyEntry, TAXONOMY
from runtime.event_mesh.publisher import PublisherConfig, TypedPublisher
from runtime.event_mesh.subscription import SubscriptionRegistry
from runtime.event_mesh.router import DeadLetterQueue, EventRouter, RouterConfig
from runtime.event_mesh.store import EventCursor, EventStore
from runtime.event_mesh.replay import EventReplayer, ReplayConfig
from runtime.event_mesh.observability import EventObservability
from runtime.interfaces import DomainEvent, Result, SystemId
from runtime.events import AsyncEventBus


def _run(coro):
    loop = asyncio.new_event_loop()
    try:
        return loop.run_until_complete(coro)
    finally:
        loop.close()


def _make_event(
    event_type: str = "tool.action.completed",
    source_system: SystemId = SystemId.SECURE_TOOL_ACTION_WRAPPING,
    correlation_id: str = "corr-1",
) -> DomainEvent:
    return DomainEvent.create(
        event_type=event_type,
        source_system=source_system,
        correlation_id=correlation_id,
        payload={"tool_name": "read_file", "correlation_id": correlation_id, "duration_ms": 10},
    )


# =============================================================================
# Taxonomy Tests
# =============================================================================

class TestEventTaxonomy:

    def test_known_canonical_types(self):
        assert TAXONOMY.is_known("kernel.execution.completed")
        assert TAXONOMY.is_known("validation.gate.passed")
        assert TAXONOMY.is_known("completion.certified")

    def test_unknown_type_not_in_taxonomy(self):
        assert not TAXONOMY.is_known("some.random.event.xyz")

    def test_get_by_category(self):
        kernel_events = TAXONOMY.get_by_category(EventCategory.KERNEL)
        assert len(kernel_events) >= 4

    def test_register_new_type(self):
        taxonomy = EventTaxonomy()
        entry = TaxonomyEntry(
            event_type="custom.test.event",
            category=EventCategory.EXECUTION,
            source_system_ids=[99],
            description="test",
        )
        taxonomy.register(entry)
        assert taxonomy.is_known("custom.test.event")


# =============================================================================
# Publisher Tests
# =============================================================================

class TestTypedPublisher:

    def test_valid_publish_succeeds(self):
        async def _():
            bus = AsyncEventBus()
            publisher = TypedPublisher(SystemId.VALIDATION_PIPELINE, bus)
            result = await publisher.emit(
                "validation.gate.passed",
                correlation_id="c1",
                payload={"gate_id": "g1", "validated_artifact": "page.tsx"},
            )
            assert result.is_ok
        _run(_())

    def test_wrong_source_system_rejected(self):
        async def _():
            bus = AsyncEventBus()
            publisher = TypedPublisher(
                SystemId.SEO_INTELLIGENCE_ENGINE,
                bus,
                config=PublisherConfig(validate_against_taxonomy=True, reject_unknown_types=False),
            )
            result = await publisher.emit(
                "validation.gate.passed",
                correlation_id="c1",
                payload={"gate_id": "g1", "validated_artifact": "page.tsx"},
            )
            assert not result.is_ok
            assert isinstance(result.error, PermissionError)
        _run(_())

    def test_missing_required_field_rejected(self):
        async def _():
            bus = AsyncEventBus()
            publisher = TypedPublisher(SystemId.VALIDATION_PIPELINE, bus)
            result = await publisher.emit(
                "validation.gate.passed",
                correlation_id="c1",
                payload={"gate_id": "g1"},
            )
            assert not result.is_ok
            assert isinstance(result.error, ValueError)
        _run(_())


# =============================================================================
# Subscription Tests
# =============================================================================

class TestSubscriptionRegistry:

    def test_subscribe_and_dispatch(self):
        async def _():
            received = []
            registry = SubscriptionRegistry()

            async def handler(event: DomainEvent) -> Result[None, Exception]:
                received.append(event)
                return Result.ok(None)

            await registry.subscribe(handler, event_type_pattern="tool.action.*")
            event = _make_event("tool.action.completed")
            await registry.dispatch(event)
            assert len(received) == 1
        _run(_())

    def test_cancelled_subscription_not_dispatched(self):
        async def _():
            received = []
            registry = SubscriptionRegistry()

            async def handler(event: DomainEvent) -> Result[None, Exception]:
                received.append(event)
                return Result.ok(None)

            handle = await registry.subscribe(handler, event_type_pattern="tool.action.*")
            handle.cancel()
            event = _make_event("tool.action.completed")
            await registry.dispatch(event)
            assert len(received) == 0
        _run(_())

    def test_filter_by_source_system(self):
        async def _():
            received = []
            registry = SubscriptionRegistry()

            async def handler(event: DomainEvent) -> Result[None, Exception]:
                received.append(event)
                return Result.ok(None)

            await registry.subscribe(
                handler,
                event_type_pattern="*",
                source_system_ids={SystemId.VALIDATION_PIPELINE.value},
            )
            wrong_event = _make_event(source_system=SystemId.SECURE_TOOL_ACTION_WRAPPING)
            right_event = _make_event(source_system=SystemId.VALIDATION_PIPELINE)
            await registry.dispatch(wrong_event)
            await registry.dispatch(right_event)
            assert len(received) == 1
        _run(_())


# =============================================================================
# Router Tests
# =============================================================================

class TestEventRouter:

    def test_routes_valid_event(self):
        async def _():
            received = []
            registry = SubscriptionRegistry()
            store = EventStore()
            router = EventRouter(registry, store)

            async def handler(event: DomainEvent) -> Result[None, Exception]:
                received.append(event)
                return Result.ok(None)

            await registry.subscribe(handler)
            event = _make_event("tool.action.completed")
            decision = await router.route(event)
            assert decision.routed
            assert len(received) == 1
        _run(_())

    def test_dlq_populated_when_handler_raises(self):
        async def _():
            registry = SubscriptionRegistry()
            router = EventRouter(registry, config=RouterConfig(enforce_cluster_boundaries=True))

            async def failing_handler(event: DomainEvent) -> Result[None, Exception]:
                raise RuntimeError("intentional failure")

            await registry.subscribe(failing_handler)
            event = _make_event("tool.action.completed")
            await router.route(event)
            assert router.dlq.size() == 1
        _run(_())


# =============================================================================
# Event Store Tests
# =============================================================================

class TestEventStore:

    def test_append_and_read(self):
        async def _():
            store = EventStore()
            event = _make_event()
            result = await store.append(event)
            assert result.is_ok
            assert result.value == 0

            cursor = EventCursor(position=0, limit=10)
            read_result = await store.read_from(cursor)
            assert read_result.is_ok
            assert len(read_result.value) == 1
            assert read_result.value[0].event_type == event.event_type
        _run(_())

    def test_cursor_position_filtering(self):
        async def _():
            store = EventStore()
            for i in range(5):
                await store.append(_make_event(correlation_id=f"corr-{i}"))
            cursor = EventCursor(position=3, limit=10)
            result = await store.read_from(cursor)
            assert len(result.value) == 2
        _run(_())

    def test_event_type_filter(self):
        async def _():
            store = EventStore()
            await store.append(_make_event("tool.action.completed"))
            await store.append(_make_event(
                "validation.gate.passed",
                source_system=SystemId.VALIDATION_PIPELINE,
            ))
            cursor = EventCursor(position=0, limit=10, event_type_filter="validation.gate.passed")
            result = await store.read_from(cursor)
            assert len(result.value) == 1
        _run(_())


# =============================================================================
# Replay Tests
# =============================================================================

class TestEventReplayer:

    def test_replay_dispatches_all_stored_events(self):
        async def _():
            store = EventStore()
            registry = SubscriptionRegistry()
            replayer = EventReplayer(store, registry)

            for i in range(5):
                await store.append(_make_event(correlation_id=f"corr-{i}"))

            replayed = []

            async def handler(event: DomainEvent) -> Result[None, Exception]:
                replayed.append(event)
                return Result.ok(None)

            await registry.subscribe(handler)
            result = await replayer.start_replay(start_position=0)
            assert result.success
            assert result.events_replayed == 5
            assert len(replayed) == 5
        _run(_())


# =============================================================================
# Observability Tests
# =============================================================================

class TestEventObservability:

    def test_health_report_healthy(self):
        async def _():
            store = EventStore()
            registry = SubscriptionRegistry()
            dlq = DeadLetterQueue()
            obs = EventObservability(store, registry, dlq)

            event = _make_event()
            await obs.record_published(event)
            await obs.record_dispatched(event, latency_ms=10)

            report = await obs.get_health_report()
            assert report.healthy
            assert report.total_events_published == 1
            assert report.total_events_dispatched == 1
        _run(_())

    def test_unhealthy_on_high_dlq(self):
        async def _():
            store = EventStore()
            registry = SubscriptionRegistry()
            dlq = DeadLetterQueue(capacity=50_000)
            obs = EventObservability(store, registry, dlq)

            event = _make_event()
            for _ in range(1001):
                dlq.add(event, "test")

            report = await obs.get_health_report()
            assert not report.healthy
        _run(_())
