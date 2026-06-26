"""
conftest.py
Pytest configuration and shared fixtures for the 21-System Mesh test suite.

Provides:
- Test configuration and markers
- Shared fixtures for all test modules
- Mock implementations for external dependencies
- Test utilities and helpers
"""

from __future__ import annotations

import asyncio
import hashlib
import logging
import tempfile
import uuid
from dataclasses import dataclass, field
from datetime import datetime
from pathlib import Path
from typing import Any, Dict, Generator, List, Optional, Set, TypeVar
from unittest.mock import MagicMock, Mock, patch

import pytest

# Import runtime interfaces
from runtime.interfaces import (
    Cluster,
    ConfigValue,
    ConfigurationProvider,
    DomainEvent,
    EventBus,
    EventHandler,
    EventPriority,
    ExecutionContext,
    MemoryRecord,
    Result,
    Service,
    SubAgentOrchestrator,
    SystemId,
    TaskDefinition,
    TaskResult,
    ValidationIssue,
    ValidationResult,
)


# =============================================================================
# Test Configuration
# =============================================================================

def pytest_configure(config):
    """Configure pytest with custom markers."""
    config.addinivalue_line("markers", "unit: Unit tests")
    config.addinivalue_line("markers", "integration: Integration tests")
    config.addinivalue_line("markers", "e2e: End-to-end tests")
    config.addinivalue_line("markers", "slow: Slow tests")
    config.addinivalue_line("markers", "security: Security-related tests")


# =============================================================================
# Core Fixtures
# =============================================================================

@pytest.fixture
def correlation_id() -> str:
    """Generate a unique correlation ID for test isolation."""
    return uuid.uuid4().hex[:12]


@pytest.fixture
def temp_directory() -> Generator[Path, None, None]:
    """Provide a temporary directory for file operations."""
    with tempfile.TemporaryDirectory() as tmp_dir:
        yield Path(tmp_dir)


@pytest.fixture
def event_loop():
    """Create an event loop for async tests."""
    loop = asyncio.get_event_loop_policy().new_event_loop()
    yield loop
    loop.close()


# =============================================================================
# Runtime Fixtures
# =============================================================================

@pytest.fixture
def mock_event_bus() -> Mock:
    """Create a mock event bus for testing."""
    bus = Mock(spec=EventBus)
    bus.publish = Mock(return_value=asyncio.Future())
    bus.publish.return_value.set_result(Result.ok(None))
    return bus


@pytest.fixture
def mock_configuration_provider() -> Mock:
    """Create a mock configuration provider."""
    provider = Mock(spec=ConfigurationProvider)
    provider.get = Mock(return_value=ConfigValue(value="test_value", source="test"))
    provider.get_nested = Mock(return_value={})
    return provider


@pytest.fixture
def sample_domain_event(correlation_id: str) -> DomainEvent:
    """Create a sample domain event for testing."""
    return DomainEvent.create(
        event_type="test.event",
        source_system=SystemId.FINAL_POLISH_ORCHESTRATOR,
        correlation_id=correlation_id,
        payload={"test": True},
        priority=EventPriority.NORMAL,
    )


@pytest.fixture
def sample_execution_context(correlation_id: str) -> ExecutionContext:
    """Create a sample execution context."""
    return ExecutionContext(
        context_id=correlation_id,
        system_id=SystemId.FINAL_POLISH_ORCHESTRATOR,
        cluster=Cluster.ORCHESTRATOR,
        metadata={"test": True},
    )


@pytest.fixture
def sample_task_definition() -> TaskDefinition:
    """Create a sample task definition."""
    return TaskDefinition(
        task_id=uuid.uuid4().hex,
        task_type="test.task",
        parameters={"param1": "value1"},
        correlation_id=uuid.uuid4().hex,
    )


@pytest.fixture
def sample_memory_record() -> MemoryRecord:
    """Create a sample memory record."""
    return MemoryRecord(
        record_id=uuid.uuid4().hex,
        content="Test memory content",
        embedding=[0.1] * 32,
        metadata={"source": "test"},
        created_at=datetime.utcnow(),
    )


# =============================================================================
# Mock Implementations
# =============================================================================

class MockMemoryStore:
    """In-memory mock implementation of MemoryStore for testing."""

    def __init__(self):
        self.records: Dict[str, MemoryRecord] = {}
        self.searches: List[Dict[str, Any]] = []

    async def store(self, record: MemoryRecord) -> Result[str, Exception]:
        self.records[record.record_id] = record
        return Result.ok(record.record_id)

    async def retrieve(self, record_id: str) -> Result[Optional[MemoryRecord], Exception]:
        return Result.ok(self.records.get(record_id))

    async def search(
        self, query_embedding: List[float], top_k: int = 5
    ) -> Result[List[MemoryRecord], Exception]:
        self.searches.append({"query": query_embedding, "top_k": top_k})
        # Return all records sorted by mock similarity
        return Result.ok(list(self.records.values())[:top_k])

    def clear(self):
        self.records.clear()
        self.searches.clear()


class MockEventHandler:
    """Mock event handler for testing."""

    def __init__(self):
        self.events: List[DomainEvent] = []

    async def handle(self, event: DomainEvent) -> Result[None, Exception]:
        self.events.append(event)
        return Result.ok(None)


class MockService(Service):
    """Mock service implementation for testing."""

    def __init__(self, service_id: str = "test_service"):
        self._service_id = service_id
        self._started = False
        self._stopped = False

    @property
    def service_id(self) -> str:
        return self._service_id

    async def start(self) -> Result[None, Exception]:
        self._started = True
        return Result.ok(None)

    async def stop(self) -> Result[None, Exception]:
        self._stopped = True
        return Result.ok(None)

    def is_healthy(self) -> bool:
        return self._started and not self._stopped


@pytest.fixture
def mock_memory_store() -> MockMemoryStore:
    """Provide a mock memory store."""
    return MockMemoryStore()


@pytest.fixture
def mock_event_handler() -> MockEventHandler:
    """Provide a mock event handler."""
    return MockEventHandler()


@pytest.fixture
def mock_service() -> MockService:
    """Provide a mock service."""
    return MockService()


# =============================================================================
# Utility Fixtures
# =============================================================================

@pytest.fixture
def sample_embedding() -> List[float]:
    """Generate a sample embedding vector."""
    return [0.1] * 32


@pytest.fixture
def sample_embeddings() -> List[List[float]]:
    """Generate multiple sample embeddings."""
    return [[i / 32.0] * 32 for i in range(10)]


@pytest.fixture
def mock_validation_result() -> ValidationResult:
    """Create a mock validation result."""
    return ValidationResult(
        is_valid=True,
        issues=[],
        metadata={"checked_at": datetime.utcnow().isoformat()},
    )


# =============================================================================
# Test Data Factories
# =============================================================================

@dataclass
class TestDataFactory:
    """Factory for creating test data objects."""

    correlation_id: str = field(default_factory=lambda: uuid.uuid4().hex[:12])

    def create_domain_event(
        self,
        event_type: str = "test.event",
        system_id: SystemId = SystemId.FINAL_POLISH_ORCHESTRATOR,
        payload: Optional[Dict[str, Any]] = None,
    ) -> DomainEvent:
        return DomainEvent.create(
            event_type=event_type,
            source_system=system_id,
            correlation_id=self.correlation_id,
            payload=payload or {},
        )

    def create_memory_record(
        self, content: str = "Test content"
    ) -> MemoryRecord:
        return MemoryRecord(
            record_id=uuid.uuid4().hex,
            content=content,
            embedding=[0.1] * 32,
            metadata={"factory": True},
            created_at=datetime.utcnow(),
        )

    def create_task_definition(
        self, task_type: str = "test.task"
    ) -> TaskDefinition:
        return TaskDefinition(
            task_id=uuid.uuid4().hex,
            task_type=task_type,
            parameters={},
            correlation_id=self.correlation_id,
        )


@pytest.fixture
def test_data_factory(correlation_id: str) -> TestDataFactory:
    """Provide a test data factory."""
    return TestDataFactory(correlation_id=correlation_id)


# =============================================================================
# Helper Functions
# =============================================================================

def assert_result_ok(result: Result[Any, Exception], message: str = "") -> Any:
    """Assert that a result is OK and return its value."""
    assert result.is_ok, f"Expected OK result but got error: {result.error}"
    return result.value


def assert_result_err(result: Result[Any, Exception], message: str = "") -> Exception:
    """Assert that a result is an error and return the error."""
    assert not result.is_ok, f"Expected error result but got: {result.value}"
    return result.error


def create_mock_embedding(text: str, dimensions: int = 32) -> List[float]:
    """Create a deterministic mock embedding from text."""
    digest = hashlib.sha256(text.encode()).digest()
    embedding = []
    for i in range(dimensions):
        val = int.from_bytes(digest[i % len(digest) : i % len(digest) + 1], "big")
        embedding.append((val % 200 - 100) / 100.0)
    # Normalize
    magnitude = sum(x * x for x in embedding) ** 0.5
    if magnitude > 0:
        embedding = [x / magnitude for x in embedding]
    return [round(x, 6) for x in embedding]


# =============================================================================
# Pytest Hooks
# =============================================================================

def pytest_collection_modifyitems(config, items):
    """Modify test collection to add markers based on test location."""
    for item in items:
        # Add unit marker to tests in unit directory
        if "unit/" in str(item.path):
            item.add_marker(pytest.mark.unit)
        # Add integration marker to tests in integration directory
        elif "integration/" in str(item.path):
            item.add_marker(pytest.mark.integration)
        # Add e2e marker to tests in e2e directory
        elif "e2e/" in str(item.path):
            item.add_marker(pytest.mark.e2e)


def pytest_runtest_setup(item):
    """Setup hook called before each test."""
    # Set correlation ID for logging
    correlation_id = uuid.uuid4().hex[:12]
    logging.getLogger("amc").debug(f"Test setup: {item.name} [{correlation_id}]")


# =============================================================================
# Async Test Helpers
# =============================================================================

T = TypeVar("T")


def run_async(coro) -> T:
    """Run an async coroutine and return the result."""
    return asyncio.get_event_loop().run_until_complete(coro)


@pytest.fixture
def async_runner():
    """Provide an async test runner."""

    def _runner(coro):
        return asyncio.get_event_loop().run_until_complete(coro)

    return _runner
