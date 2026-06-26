"""
E2E Test: Memory Persistence

Scenario 4: Memory persistence
Tests memory storage and retrieval across operations.
"""

from __future__ import annotations

import pytest

from runtime.memory.store import MemoryStore
from runtime.interfaces import MemoryRecord


@pytest.mark.asyncio
class TestMemoryPersistence:
    """Memory persistence E2E tests."""

    async def test_store_and_retrieve(self):
        """Test basic store and retrieve."""
        store = MemoryStore()

        record = MemoryRecord(
            record_id="test-001",
            record_type="test",
            content={"key": "value"},
            tags=["test", "e2e"],
        )

        # Store
        store_result = await store.store(record)
        assert store_result.is_ok, f"Store failed: {store_result.error}"

        # Retrieve
        retrieve_result = await store.retrieve("test-001")
        assert retrieve_result.is_ok
        assert retrieve_result.value.content == {"key": "value"}

    async def test_search_by_tags(self):
        """Test searching by tags."""
        store = MemoryStore()

        # Store multiple records
        for i in range(3):
            record = MemoryRecord(
                record_id=f"search-test-{i}",
                record_type="searchable",
                content={"index": i},
                tags=["searchable", f"tag-{i}"],
            )
            await store.store(record)

        # Search
        search_result = await store.search(
            query="searchable",
            tags=["searchable"],
            limit=10,
        )

        assert search_result.is_ok
        assert len(search_result.value) >= 3

    async def test_context_retention(self):
        """Test context retention across operations."""
        store = MemoryStore()

        # Store context
        context = MemoryRecord(
            record_id="context-001",
            record_type="execution_context",
            content={
                "previous_results": ["result1", "result2"],
                "user_preferences": {"language": "python"},
            },
            tags=["context", "session-123"],
        )

        await store.store(context)

        # Simulate new operation retrieving context
        retrieved = await store.retrieve("context-001")
        assert retrieved.is_ok

        # Verify context intact
        content = retrieved.value.content
        assert content["previous_results"] == ["result1", "result2"]
        assert content["user_preferences"]["language"] == "python"
