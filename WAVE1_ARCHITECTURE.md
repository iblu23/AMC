# Wave 1 — Runtime Kernel (22) & Event Intelligence Mesh (23)

> **Version:** 2026.06.16-wave1  
> **Status:** Implementation-Ready  
> **Author:** Chief Infrastructure Architect  
> **Scope:** Systems 22 and 23 — execution and communication infrastructure only. No business logic modified.

---

## 1. Executive Summary

Wave 1 extends the 21-System Mesh with two foundational infrastructure layers:

| System | Name | Role |
|--------|------|------|
| **22** | Runtime Kernel | Secure, observable, policy-governed execution substrate |
| **23** | Event Intelligence Mesh | Topology-aware, persistent, replayable event backbone |

Every system (01–21) executes through the Runtime Kernel and communicates exclusively via the Event Intelligence Mesh. Neither system contains business logic. Both systems are strictly infrastructure.

---

## 2. Runtime Architecture — System 22

### 2.1 Module Map

```
runtime/kernel/
├── __init__.py          # Public API
├── kernel.py            # RuntimeKernel — main gate + lifecycle FSM
├── policy.py            # ToolPolicyRegistry + PolicyRule evaluation
├── supervisor.py        # ProcessSupervisor + WatchdogConfig
├── quota.py             # QuotaRegistry (system + agent level)
└── telemetry.py         # ExecutionTelemetry + TelemetrySink protocol
```

### 2.2 Execution Gate Sequence

Every tool execution flows through this ordered gate:

```
ExecutionRequest
    │
    ▼
[1] Quota Check          QuotaRegistry.acquire(system_id, agent_id)
    │  ↓ QuotaViolation → 429 response
    ▼
[2] Policy Evaluation    ToolPolicyRegistry.evaluate(tool, agent, system)
    │  ↓ DENY → 403 response
    ▼
[3] Lifecycle: PENDING → QUEUED → RUNNING
    │
    ▼
[4] Sandbox Execution    ExecutionEngine (runtime/execution/engine.py)
    │  ↓ asyncio.wait_for enforces timeout
    ▼
[5] Resource Accounting  post-execution quota.release()
    │
    ▼
[6] Audit Entry          AuditLog (tamper-evident, SHA-256 chain)
    │
    ▼
[7] Telemetry Emission   ExecutionTelemetry → TelemetrySink[]
    │
    ▼
[8] Event Publication    EventBus.publish(kernel.execution.completed|failed)
    │
    ▼
[9] Lifecycle: RUNNING → COMPLETED | FAILED | TIMED_OUT
    │
    ▼
ExecutionResponse
```

### 2.3 Lifecycle State Machine

```
PENDING ──► QUEUED ──► RUNNING ──► COMPLETED
   │                      │
   │                      ├──► FAILED
   │                      ├──► TIMED_OUT
   │                      └──► SUSPENDED ──► RUNNING
   │                                        CANCELLED
   └──────────────────────────────────────► CANCELLED
```

No backwards transitions. Invalid transitions return `Result.err(ValueError)`.

### 2.4 Permission & Policy Model

Two-tier policy model:

| Tier | Scope | Implementation |
|------|-------|----------------|
| **Role-Based** | Agent-level capability grants | `runtime/execution/permissions.py` |
| **Policy Rules** | Tool × Agent × System pattern matching | `runtime/kernel/policy.py` |

Default policy (`default`): DENY-all, allow-list for safe read/write operations.  
Orchestrator policy (`orchestrator`): ALLOW-all, deny-list for kernel-escape attempts.  
Custom policies registered per system via `ToolPolicyRegistry.register()`.

### 2.5 Resource Quotas

```python
# Per-system defaults
QuotaSpec(
    max_concurrent_executions=8,
    max_executions_per_minute=60,
    max_cpu_time_seconds_per_hour=3600,
    max_memory_mb_peak=2048,
)

# Per-agent defaults (more restrictive)
QuotaSpec(
    max_concurrent_executions=4,
    max_executions_per_minute=20,
)
```

Quota violations raise `QuotaViolation(Exception)` and emit `kernel.quota.violated` event.

### 2.6 Telemetry Metrics

`KernelMetrics` snapshot fields (60-second rolling window):

- `total_executions`, `successful_executions`, `failed_executions`
- `avg_latency_ms`, `p50_latency_ms`, `p95_latency_ms`, `p99_latency_ms`, `max_latency_ms`
- `error_rate`, `throughput_per_second`, `current_queue_depth`

Export via `TelemetrySink` protocol — implement once for Prometheus, OpenTelemetry, Datadog.

### 2.7 Audit Trail

Delegates to `runtime/execution/audit.py` (`TamperEvidentLog`, SHA-256 chain).  
Kernel layer adds correlation: `execution_id ↔ audit_entry_id ↔ event_id`.

### 2.8 Process Supervision

`ProcessSupervisor` monitors active executions via periodic heartbeats.  
Stall detection threshold: `WatchdogConfig.stall_timeout_seconds` (default: 60s).

Strategies:
- `RESTART` — re-schedule up to `max_restart_attempts`, then fall through to ABORT
- `ABORT` — cancel execution, emit `kernel.supervisor.abort`
- `ESCALATE` — emit high-priority event, pause further work from that agent
- `LOG_ONLY` — record but do not intervene

---

## 3. Event Architecture — System 23

### 3.1 Module Map

```
runtime/event_mesh/
├── __init__.py          # Public API
├── taxonomy.py          # EventTaxonomy — canonical event type registry
├── publisher.py         # EventPublisher + TypedPublisher (per-system)
├── subscription.py      # SubscriptionRegistry + SubscriptionFilter
├── router.py            # EventRouter + ClusterBoundaryRule + DeadLetterQueue
├── store.py             # EventStore (append-only, cursor-based)
├── replay.py            # EventReplayer (batch, filtered, progress-emitting)
└── observability.py     # EventObservability + MeshHealthReport
```

### 3.2 Event Flow

```
TypedPublisher.emit()
    │
    ▼
[1] Taxonomy Validation   TaxonomyEntry.required_payload_fields checked
    │  ↓ missing fields → Result.err(ValueError)
    ▼
[2] Source Authorization  system_id must be in TaxonomyEntry.source_system_ids
    │  ↓ unauthorized → Result.err(PermissionError)
    ▼
[3] Cluster Boundary      ClusterBoundaryRule validates flow direction
    │  ↓ violation → DeadLetterQueue + RoutingDecision(routed=False)
    ▼
[4] Event Store Append    EventStore.append() — position assigned (monotonic)
    │
    ▼
[5] Subscription Dispatch SubscriptionRegistry.dispatch() — concurrent fan-out
    │  ↓ handler failures → DeadLetterQueue
    ▼
[6] Observability         EventObservability records counts + latency per type
```

### 3.3 Event Taxonomy

All 40+ canonical event types are registered in `TAXONOMY` (module-level singleton in `taxonomy.py`).

**Categories:**

| Category | Examples |
|----------|---------|
| `KERNEL` | `kernel.execution.completed`, `kernel.quota.violated` |
| `EXECUTION` | `tool.action.started`, `tool.action.failed` |
| `LIFECYCLE` | `agent.assigned`, `skill.registered` |
| `VALIDATION` | `validation.gate.passed`, `validation.gate.failed` |
| `SECURITY` | `security.violation.detected`, `compliance.check.completed` |
| `CONTENT` | `seo.analysis.completed`, `content.optimized` |
| `DESIGN` | `brand.check.completed`, `accessibility.audit.completed` |
| `ORCHESTRATION` | `orchestration.completed`, `completion.certified` |
| `MESH` | `mesh.replay.completed`, `mesh.dlq.event_added` |

New event types: call `TAXONOMY.register(TaxonomyEntry(...))` before first publish.

### 3.4 Subscription Model

```python
handle = await registry.subscribe(
    handler=my_async_handler,
    event_type_pattern="kernel.execution.*",          # glob pattern
    source_system_ids={22},                            # optional set filter
    min_priority=EventPriority.NORMAL,                 # minimum priority floor
    payload_predicate=lambda p: p.get("success"),      # arbitrary predicate
    subscriber_name="my-consumer",
)

# Cancel:
handle.cancel()
```

Subscriptions are dispatched concurrently (asyncio.gather). Handler errors are isolated — one failing handler does not block others.

### 3.5 Event Store & Replay

**Store:** Append-only, position-keyed. Default: in-memory (bounded). Swap for Postgres/Redis/Kafka by subclassing `EventStore`.

**Cursor-based reads:**
```python
cursor = EventCursor(
    position=1500,
    limit=100,
    event_type_filter="validation.gate.failed",
    from_timestamp=datetime(2026, 6, 1),
)
result = await store.read_from(cursor)
```

**Replay:**
```python
replayer = EventReplayer(store, registry, event_bus)
result = await replayer.start_replay(
    start_position=0,
    config=ReplayConfig(
        batch_size=200,
        event_type_filter="seo.analysis.completed",
        emit_progress_events=True,
    ),
)
# result.events_replayed, result.errors, result.duration_ms
```

### 3.6 Dead-Letter Queue

Bounded ring-buffer (`deque(maxlen=10_000)`). Events land in DLQ when:
- Cluster boundary rule rejects them
- All subscriber handlers fail
- Taxonomy authorization rejects them (optional strict mode)

DLQ emits `mesh.dlq.event_added` on each entry. Monitor via `DeadLetterQueue.size()`.  
Drain and reprocess: `dlq.drain()` returns `List[DeadLetterEntry]`.

### 3.7 Observability

```python
report = await observability.get_health_report()
# report.healthy               → bool (error_rate < 5% AND dlq < 1000)
# report.overall_error_rate    → float
# report.dlq_depth             → int
# report.active_subscriptions  → int
# report.event_type_breakdown  → Dict[str, EventTypeMetrics]
```

---

## 4. Integration Wiring Plan — Systems 01–21

### 4.1 Wiring Contracts

Every system (01–21) MUST:
1. Route all tool calls through `RuntimeKernel.execute()`
2. Publish lifecycle events via a `TypedPublisher` bound to its `SystemId`
3. Subscribe to relevant events from upstream systems

### 4.2 Per-System Wiring Table

| System | Publish Events | Subscribe To | Kernel Routing |
|--------|---------------|-------------|----------------|
| 1 Secure Tool Action | `tool.action.*` | — | All tool actions via kernel |
| 2 Skill Registry | `skill.registered`, `skill.selected` | `agent.assigned` | Skill lookup via kernel |
| 3 Sub-Agent Orchestration | `agent.assigned`, `agent.completed`, `agent.failed` | `skill.selected` | Task dispatch via kernel |
| 4 Structured Logging | `operation.logged` | `kernel.execution.*` | Log writes via kernel |
| 5 Validation Pipeline | `validation.gate.*` | `tool.action.completed` | Gate checks via kernel |
| 6 Prompt Templating | `prompt.template.rendered` | `skill.selected` | Template render via kernel |
| 7 Persistent Memory | — | `orchestration.completed` | Memory writes via kernel |
| 8 Security & Compliance | `security.violation.detected`, `compliance.check.completed` | `tool.action.*`, `kernel.policy.denied` | All checks via kernel |
| 9 SEO Intelligence | `seo.analysis.completed`, `content.optimized` | `validation.gate.passed` | Analysis via kernel |
| 10 CWV Performance | `performance.*` | `orchestration.started` | Measurement via kernel |
| 11 UX Polish | `ux.polish.applied` | `brand.check.completed` | Polish ops via kernel |
| 12 CRO System | `cro.*` | `seo.analysis.completed` | A/B ops via kernel |
| 13 Content Quality | `content.optimized` | `seo.analysis.completed` | Quality checks via kernel |
| 14 Structured Data | `structured.data.generated` | `content.optimized` | Schema gen via kernel |
| 15 Internal Linking | `internal.link.updated` | `seo.analysis.completed` | Graph updates via kernel |
| 16 Brand Consistency | `brand.check.completed`, `contrast.violation.found` | `ux.polish.applied` | Token checks via kernel |
| 17 Accessibility | `accessibility.audit.completed` | `brand.check.completed` | Audit via kernel |
| 18 Analytics & Feedback | `analytics.*` | `orchestration.completed` | Signal writes via kernel |
| 19 Deployment & Release | `deployment.*` | `completion.certified` | Release ops via kernel |
| 20 Reputation & Trust | `trust.*` | `content.optimized` | Signal checks via kernel |
| 21 Final Orchestrator | `orchestration.*`, `completion.certified` | ALL | All synthesis via kernel |

### 4.3 Integration Adapter Pattern

Each system adopts a `KernelAdapter` + `MeshAdapter`:

```python
class KernelAdapter:
    """Wraps RuntimeKernel for a specific system."""

    def __init__(self, kernel: RuntimeKernel, system_id: SystemId) -> None:
        self._kernel = kernel
        self._system_id = system_id

    async def execute(self, tool_name: str, input_data: dict, agent_id: str, correlation_id: str) -> ExecutionResponse:
        request = ExecutionRequest.create(
            tool_name=tool_name,
            agent_id=agent_id,
            system_id=self._system_id,
            correlation_id=correlation_id,
            input_data=input_data,
        )
        result = await self._kernel.execute(request)
        return result.unwrap()


class MeshAdapter:
    """Wraps TypedPublisher for a specific system."""

    def __init__(self, publisher: TypedPublisher) -> None:
        self._publisher = publisher

    async def emit(self, event_type: str, correlation_id: str, payload: dict) -> None:
        result = await self._publisher.emit(event_type, correlation_id, payload)
        if result.error:
            raise result.error
```

### 4.4 Bootstrap Sequence

```python
# 1. Initialize Event Infrastructure
store = EventStore()
registry = SubscriptionRegistry()
bus = AsyncEventBus()
router = EventRouter(registry, store)
observability = EventObservability(store, registry, router.dlq)

# 2. Initialize Runtime Kernel
kernel = RuntimeKernel(config=KernelConfig(), event_bus=bus)
await kernel.initialize()

# 3. Wire each system
for system_id in SystemId:
    publisher = TypedPublisher(system_id, bus)
    kernel_adapter = KernelAdapter(kernel, system_id)
    mesh_adapter = MeshAdapter(publisher)
    # inject into system via DI container

# 4. Start event bus processing
await bus.start()

# 5. Start supervisor
supervisor = ProcessSupervisor()
supervisor.on_abort(lambda eid: asyncio.create_task(kernel.cancel(eid)))
await supervisor.start()
```

---

## 5. API Reference

### System 22 — Runtime Kernel

```python
from runtime.kernel import (
    RuntimeKernel, KernelConfig,
    ExecutionRequest, ExecutionResponse,
    LifecycleState, ExecutionLifecycle,
    ToolPolicyRegistry, PolicyRule, PolicyAction,
    QuotaRegistry, QuotaSpec,
    ProcessSupervisor, WatchdogConfig,
    ExecutionTelemetry, TelemetrySink, KernelMetrics,
)

kernel = RuntimeKernel(KernelConfig(), event_bus=bus)
await kernel.initialize()

request = ExecutionRequest.create(
    tool_name="read_file",
    agent_id="agent-01",
    system_id=SystemId.VALIDATION_PIPELINE,
    correlation_id="corr-xyz",
    input_data={"path": "/workspace/file.py"},
)
result = await kernel.execute(request)
# result: Result[ExecutionResponse, Exception]
```

### System 23 — Event Intelligence Mesh

```python
from runtime.event_mesh import (
    EventTaxonomy, TAXONOMY, TaxonomyEntry,
    EventPublisher, TypedPublisher,
    SubscriptionRegistry, SubscriptionFilter,
    EventRouter, RouterConfig, DeadLetterQueue,
    EventStore, EventCursor, StoredEvent,
    EventReplayer, ReplayConfig,
    EventObservability,
)

# Publish
publisher = TypedPublisher(SystemId.VALIDATION_PIPELINE, bus)
await publisher.emit(
    "validation.gate.passed",
    correlation_id="corr-xyz",
    payload={"gate_id": "g1", "validated_artifact": "page.tsx"},
)

# Subscribe
async def on_validation_passed(event: DomainEvent) -> Result[None, Exception]:
    ...
    return Result.ok(None)

handle = await registry.subscribe(
    on_validation_passed,
    event_type_pattern="validation.gate.*",
)

# Health
report = await observability.get_health_report()
assert report.healthy
```

---

## 6. Data Models

### ExecutionRequest
```
execution_id: str         # UUID4
tool_name: str
agent_id: str
system_id: SystemId
correlation_id: str
input_data: Dict[str, Any]
role: str                 # default: "developer"
timeout_seconds: int      # default: 120
priority: EventPriority
resource_limits: Optional[ResourceLimits]
```

### ExecutionResponse
```
execution_id: str
correlation_id: str
success: bool
lifecycle_state: LifecycleState
output: Dict[str, Any]    # stdout, stderr, return_code
error: Optional[str]
error_code: Optional[str]
duration_ms: int
audit_trail_id: Optional[str]
```

### StoredEvent
```
position: int             # monotonic offset
event_id: str
event_type: str
source_system_id: int
source_cluster: str
correlation_id: str
payload: Dict[str, Any]
priority: int
stored_at: datetime
```

### TelemetryRecord
```
execution_id: str
tool_name: str
agent_id: str
system_id: int
success: bool
duration_ms: int
queue_depth_at_start: int
resource_cpu_ms: int
resource_memory_mb: int
error_code: Optional[str]
timestamp: datetime
labels: Dict[str, str]
```

---

## 7. Security Controls

| Control | Implementation | Location |
|---------|---------------|---------|
| Execution sandbox | Filesystem + network + process isolation | `runtime/execution/sandbox.py` |
| Permission RBAC | Role → capability set | `runtime/execution/permissions.py` |
| Tool policy | Pattern-matched ALLOW/DENY rules | `runtime/kernel/policy.py` |
| Resource quotas | Per-system + per-agent limits | `runtime/kernel/quota.py` |
| Tamper-evident audit | SHA-256 chained log entries | `runtime/execution/audit.py` |
| Cluster boundary enforcement | `ClusterBoundaryRule` in router | `runtime/event_mesh/router.py` |
| Source authorization | TypedPublisher validates system_id vs taxonomy | `runtime/event_mesh/publisher.py` |
| PII redaction | Audit log sanitization | `runtime/execution/audit.py` |
| Secret filtering | Payload scrubbing before persistence | Audit + store pipeline |
| DLQ monitoring | Alerting threshold on DLQ depth > 1000 | `runtime/event_mesh/observability.py` |

---

## 8. Migration Strategy

### Phase 0 — Parallel Operation (Week 1)

1. Deploy `runtime/kernel/` and `runtime/event_mesh/` modules
2. Bootstrap kernel + mesh in `main.py` (no existing code removed)
3. Wire System 22 events: `kernel.execution.*` flows through AsyncEventBus
4. All existing code continues using `runtime/execution/engine.py` directly (unchanged)
5. Validate kernel gate sequence with unit tests against mock `ExecutionEngine`

### Phase 1 — Adapter Injection (Week 2–3)

1. Create `KernelAdapter` + `MeshAdapter` for each cluster
2. Start with **Infrastructure Cluster** (Systems 4, 5, 8) — lowest risk
3. Route all System 5 (Validation) tool calls through `KernelAdapter`
4. Route all System 4 (Logging) writes through `KernelAdapter`
5. Confirm audit trail integrity: `AuditLog` entries match event bus events
6. Add `TypedPublisher` to Systems 4, 5, 8 — publish to `SubscriptionRegistry`

### Phase 2 — Cognitive Cluster (Week 3–4)

1. Wire Systems 1, 2, 3, 6, 7 through `KernelAdapter`
2. System 1 (Secure Tool) publishes `tool.action.*` events
3. System 3 (Sub-Agent Orchestration) subscribes to `skill.selected`
4. System 2 (Skill Registry) publishes `skill.registered`, `skill.selected`
5. Confirm cross-cluster event flow: Cognitive → Infrastructure verified

### Phase 3 — Growth + Polish Clusters (Week 4–5)

1. Wire Systems 9, 12, 13, 14, 15, 20 (Growth)
2. Wire Systems 11, 16, 17 (Polish)
3. Subscribe Growth systems to Infrastructure events
4. Subscribe Polish systems to Growth completion events
5. Validate cluster boundary rules via `ClusterBoundaryRule` + DLQ monitoring

### Phase 4 — Orchestrator (Week 5–6)

1. Wire System 21 (Final Orchestrator) through `KernelAdapter`
2. System 21 subscribes to ALL cluster completion events
3. System 21 publishes `orchestration.completed` + `completion.certified`
4. Enable `EventStore` persistence for full event replay capability
5. Run first end-to-end replay test: position 0 → head

### Phase 5 — Hardening (Week 6–7)

1. Enable `reject_unknown_types=True` on `PublisherConfig` (strict mode)
2. Configure production quotas per system (tune from telemetry)
3. Enable `TamperEvidentLog` integrity checks on startup
4. Integrate `ExecutionTelemetry` with Prometheus exporter
5. Connect `EventObservability` health report to `/health` endpoint
6. Configure DLQ alerting: `dlq_depth > 1000` → PagerDuty

---

## 9. Production Deployment Plan

### 9.1 Environment Configuration

```bash
# System 22
AMC_KERNEL_MAX_CONCURRENT=32
AMC_KERNEL_DEFAULT_TIMEOUT_SECONDS=120
AMC_KERNEL_AUDIT_LOG_DIR=/var/log/amc/kernel/audit
AMC_KERNEL_CHECKPOINT_DIR=/var/lib/amc/kernel/checkpoints
AMC_KERNEL_SANDBOX_ROOT=/var/run/amc/kernel/sandbox

# System 23
AMC_MESH_STORE_MAX_EVENTS=5000000
AMC_MESH_DLQ_CAPACITY=50000
AMC_MESH_ENFORCE_CLUSTER_BOUNDARIES=true
AMC_MESH_PERSIST_EVENTS=true
```

### 9.2 Health Endpoints

| Endpoint | Check |
|----------|-------|
| `GET /health/kernel` | `KernelState.READY`, active count, queue depth |
| `GET /health/mesh` | `MeshHealthReport.healthy`, DLQ depth, subscription count |
| `GET /metrics/kernel` | Prometheus: `kernel_executions_total`, `kernel_latency_ms` |
| `GET /metrics/mesh` | Prometheus: `mesh_events_published_total`, `mesh_dlq_depth` |

### 9.3 Rollback Procedure

1. Set `AMC_KERNEL_BYPASS=true` → all executions skip kernel, revert to direct `ExecutionEngine`
2. Set `AMC_MESH_BYPASS=true` → all publishes no-op (existing `AsyncEventBus` still active)
3. These flags must be checked in `KernelAdapter.execute()` and `MeshAdapter.emit()`

### 9.4 Observability Stack

```
ExecutionTelemetry → PrometheusExporter → Grafana
EventObservability → /health/mesh → Uptime Robot
AuditLog           → /var/log/amc → Loki
DLQ alerts         → EventObservability.get_health_report() → AlertManager
```

---

## 10. File Manifest

### New Files (Wave 1)

```
runtime/kernel/__init__.py
runtime/kernel/kernel.py
runtime/kernel/policy.py
runtime/kernel/supervisor.py
runtime/kernel/quota.py
runtime/kernel/telemetry.py

runtime/event_mesh/__init__.py
runtime/event_mesh/taxonomy.py
runtime/event_mesh/publisher.py
runtime/event_mesh/subscription.py
runtime/event_mesh/router.py
runtime/event_mesh/store.py
runtime/event_mesh/replay.py
runtime/event_mesh/observability.py
```

### Existing Files Referenced (Not Modified)

```
runtime/interfaces.py
runtime/events.py
runtime/execution/engine.py
runtime/execution/sandbox.py
runtime/execution/permissions.py
runtime/execution/resources.py
runtime/execution/audit.py
runtime/execution/recovery.py
```

### Files Requiring Wave 2 Wiring

```
main.py               → inject KernelAdapter + MeshAdapter
AMC_LangChain.py      → use TypedPublisher for orchestration events
runtime/agents/*.py   → publish agent lifecycle events
runtime/orchestration/*.py  → route through KernelAdapter
```

---

## 11. ADRs

### ADR-006: System 22 delegates execution to System 1 substrate

**Decision:** `RuntimeKernel` does not reimplement sandboxing. It delegates to `runtime/execution/engine.py` (System 1's substrate).

**Rationale:** Single implementation of sandbox. Kernel adds: lifecycle FSM, quota, policy, telemetry, event publication. No duplication.

**Consequences:** `ExecutionEngine` remains the sole execution authority. Kernel is a governance + observability wrapper.

### ADR-007: Event Store is in-memory by default; interface-replaceable

**Decision:** `EventStore` ships with an in-memory bounded implementation. Durable backends are injected via constructor.

**Rationale:** Production backends (Postgres, Kafka) require infrastructure setup outside the Mesh. Interface-first design allows swap without touching System 23's logic.

**Consequences:** Event replay in production requires a durable `EventStore` subclass. Document this as a prerequisite for Phase 5.

### ADR-008: TypedPublisher enforces taxonomy source authorization

**Decision:** `TypedPublisher` rejects events where the bound `system_id` is not in `TaxonomyEntry.source_system_ids`.

**Rationale:** Prevents event spoofing. Only authorized systems can publish specific event types.

**Consequences:** Every new event type must be registered in the taxonomy with its authorized source systems before first publish.

### ADR-009: Dead-Letter Queue is a ring buffer, not a persistent queue

**Decision:** DLQ is `deque(maxlen=N)` — oldest entries are evicted when full.

**Rationale:** The DLQ is an operational signal, not a recovery mechanism. Events that must survive process restart must be replayable from the `EventStore`.

**Consequences:** DLQ capacity must be monitored and tuned. Persistent DLQ is a Wave 2 item.

---

*End of Wave 1 Architecture Document*
