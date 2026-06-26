# 21-System Mesh — Foundational Architecture

> **Version:** 2026.06.16-v1  
> **Status:** Production-Ready Implementation  
> **Author:** Lead Systems Architect  

---

## 1. Architecture Overview

### 1.1 Purpose

The 21-System Mesh is a production-grade, multi-agent orchestration platform designed for the AMC Medical SaaS ecosystem. This document defines the foundational architecture required for all higher-level systems.

### 1.2 Design Principles

| Principle | Description |
|-----------|-------------|
| **Cluster Isolation** | Strict separation between Cognitive, Infrastructure, Growth, Polish, and Orchestrator clusters |
| **Dependency Flow** | Unidirectional dependencies: Cognitive → Infrastructure → Growth/Polish → Orchestrator |
| **Circuit Breaker** | No circular dependencies tolerated; detected at runtime and build time |
| **Event-Driven** | Async event bus for decoupled inter-system communication |
| **Contract-First** | All subsystems implement canonical interfaces defined in `runtime/interfaces.py` |
| **Production-Ready** | Every component includes health checks, metrics, and graceful degradation |

### 1.3 System Topology

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                           21-SYSTEM MESH                                     │
├─────────────────────────────────────────────────────────────────────────────┤
│                                                                              │
│  ┌─────────────┐    ┌─────────────┐    ┌─────────────┐    ┌─────────────┐  │
│  │  COGNITIVE  │───▶│INFRASTRUCTUR│───▶│   GROWTH    │───▶│   POLISH    │  │
│  │  (5 Systems)│    │ (6 Systems) │    │ (6 Systems) │    │ (3 Systems) │  │
│  └─────────────┘    └─────────────┘    └─────────────┘    └─────────────┘  │
│         │                  │                  │                  │         │
│         │                  │                  │                  │         │
│         └──────────────────┴──────────────────┴──────────────────┘         │
│                                    │                                       │
│                                    ▼                                       │
│                         ┌─────────────────────┐                            │
│                         │    ORCHESTRATOR    │                            │
│                         │   (System 21)      │                            │
│                         └─────────────────────┘                            │
│                                                                              │
└─────────────────────────────────────────────────────────────────────────────┘
```

---

## 2. System Boundaries

### 2.1 Cluster Definitions

#### Cognitive Cluster (Systems 1, 2, 3, 6, 7)

| ID | System | Purpose | Owner |
|----|--------|---------|-------|
| 1 | Secure Tool Action Wrapping | Tool input/output guardrails, action envelope checks | Platform Security Team |
| 2 | Dynamic Skill Registry | Intent routing, skill ranking, dependency expansion | AI Platform Team |
| 3 | Sub-Agent Orchestration Engine | Agent assignment, parallel execution, retry policies | Agent Platform Team |
| 6 | Standardized Prompt Templating | Constraint normalization, deterministic structure | AI Platform Team |
| 7 | Persistent Memory & Context | Scoped memory records, reusable context packets | Agent Platform Team |

**Cluster Responsibility:** AI/ML pipeline foundation, skill routing, agent lifecycle management

#### Infrastructure Cluster (Systems 4, 5, 8, 10, 18, 19)

| ID | System | Purpose | Owner |
|----|--------|---------|-------|
| 4 | Structured Operation Logging | Operation event schema, correlation IDs, audit traces | Platform Infrastructure Team |
| 5 | Validation Pipeline | Formal gates, failure aggregation, gate status model | Quality Assurance Team |
| 8 | Security & Compliance Enforcement | PII redaction, secret filtering, compliance classification | Platform Security Team |
| 10 | Core Web Vitals Performance Optimizer | Performance budgets, CWV checks, cache-readiness | Performance Engineering Team |
| 18 | Analytics & Feedback Intelligence | Consent-safe analytics signals, ranked UX insights | Data Engineering Team |
| 19 | Deployment & Release Intelligence | Canary controls, rollback criteria, release safety guards | DevOps Team |

**Cluster Responsibility:** Observability, security, performance, deployment infrastructure

#### Growth Cluster (Systems 9, 12, 13, 14, 15, 20)

| ID | System | Purpose | Owner |
|----|--------|---------|-------|
| 9 | SEO Intelligence Engine | Search intent mapping, on-page signals, metadata quality | Growth Team |
| 12 | Conversion Rate Optimization | Consultation funnel coherence, CTA sequencing | Growth Team |
| 13 | Content Quality & E-E-A-T | Authority signals, medical-safe copy checks | Content Team |
| 14 | Structured Data & Rich Snippets | Schema generation, rich snippet readiness | Growth Team |
| 15 | Internal Linking Graph Optimizer | Topic graph integrity, link equity, orphan detection | SEO Team |
| 20 | Reputation & Trust Signal Engine | Trust proof integrity, claim safety, reputation coherence | Growth Team |

**Cluster Responsibility:** SEO, conversion optimization, content quality, trust signals

#### Polish Cluster (Systems 11, 16, 17)

| ID | System | Purpose | Owner |
|----|--------|---------|-------|
| 11 | UX Polish & Microinteraction Engine | CTA rhythm, accessibility-safe polish, interaction quality | Design System Team |
| 16 | Visual & Brand Consistency Engine | Token consistency, spacing rhythm, visual governance | Design System Team |
| 17 | Accessibility Enforcement Engine | WCAG AAA checks, keyboard semantics, ARIA behavior | Accessibility Team |

**Cluster Responsibility:** Design system enforcement, accessibility, brand consistency

#### Orchestrator Cluster (System 21)

| ID | System | Purpose | Owner |
|----|--------|---------|-------|
| 21 | Final Polish Orchestrator | Safety-first final synthesis across all systems | Platform Architecture Team |

**Cluster Responsibility:** Meta-layer coordination, completion certification, cross-system orchestration

### 2.2 Boundary Enforcement

Cluster boundaries are enforced at multiple layers:

1. **Import-time enforcement:** Python module structure prevents cross-cluster imports
2. **Runtime enforcement:** `ClusterIsolatedEventBus` validates event flow directions
3. **Build-time enforcement:** `SystemDependencyGraph` validates dependency graph
4. **Test-time enforcement:** Unit tests verify no boundary violations

---

## 3. Interface Definitions

### 3.1 Core Protocols

All subsystems must implement the `Subsystem` abstract base class:

```python
class Subsystem(ABC):
    @property
    @abstractmethod
    def system_id(self) -> SystemId: ...

    @property
    @abstractmethod
    def cluster(self) -> Cluster: ...

    @abstractmethod
    async def initialize(self, config: Dict[str, Any]) -> Result[None, Exception]: ...

    @abstractmethod
    async def execute(self, context: ExecutionContext, input_data: Dict[str, Any]) 
                     -> Result[Dict[str, Any], Exception]: ...

    @abstractmethod
    async def shutdown(self) -> Result[None, Exception]: ...
```

### 3.2 Result Type

Railway-oriented programming for error handling:

```python
@dataclass(frozen=True)
class Result(Generic[T, E]):
    value: Optional[T] = None
    error: Optional[E] = None
    is_ok: bool = field(init=False)

    @staticmethod
    def ok(value: T) -> Result[T, Any]: ...

    @staticmethod
    def err(error: E) -> Result[Any, E]: ...
```

**Rationale:** Eliminates exception-based control flow, forces explicit error handling, enables composable operations via `map()`, `flatmap()`.

### 3.3 Event System

All inter-system communication uses the event bus:

```python
@dataclass(frozen=True)
class DomainEvent:
    event_id: str
    event_type: str
    timestamp: datetime
    source_system: SystemId
    source_cluster: Cluster
    correlation_id: str
    payload: Dict[str, Any]
    priority: EventPriority
```

**Event Types (Canonical):**

| Category | Event Types |
|----------|-------------|
| Tool | `tool.action.started`, `tool.action.completed`, `tool.action.failed` |
| Skill | `skill.registered`, `skill.selected` |
| Agent | `agent.assigned`, `agent.completed`, `agent.failed` |
| Validation | `validation.gate.passed`, `validation.gate.failed` |
| SEO | `seo.analysis.completed`, `content.optimized` |
| Brand | `brand.check.completed`, `contrast.violation.found` |
| Orchestrator | `orchestration.completed`, `completion.certified` |

### 3.4 Configuration Contract

Hierarchical configuration resolution:

1. **Environment variables** (highest priority): `AMC_*`
2. **Local config file**: `config/runtime.json`
3. **Default values** (lowest priority): Schema-defined defaults

All configuration is typed and validated against `ConfigSchema` definitions.

---

## 4. Dependency Map

### 4.1 Explicit Dependencies

The dependency graph is explicitly defined in `runtime/dependency_graph.py`. Key constraints:

```
Cognitive ───────▶ Infrastructure ───────▶ Growth
      │                                    │
      │                                    ▼
      └──────────────────────────────▶ Polish
                                            │
                                            ▼
                                    Orchestrator (21)
```

**Forbidden Dependencies (Enforced):**

| Violation | Detection |
|-----------|-----------|
| Growth → Cognitive | Build-time error |
| Polish → Cognitive | Build-time error |
| Polish → Growth | Build-time warning |
| Orchestrator → Cognitive | Event-only, no direct dependency |
| Any circular | Runtime exception + CI failure |

### 4.2 Dependency Chain Example

To find the dependency chain from System 21 (Orchestrator) to System 1 (Secure Tools):

```python
graph = SystemDependencyGraph()
chain = graph.get_dependency_chain(
    SystemId.FINAL_POLISH_ORCHESTRATOR,
    SystemId.SECURE_TOOL_ACTION_WRAPPING
)
# Returns: [21, 5, 4, 1]
```

This represents the path: Orchestrator → Validation → Logging → Secure Tools

### 4.3 Mermaid Diagram Generation

```bash
python -c "from runtime.dependency_graph import SystemDependencyGraph; 
           print(SystemDependencyGraph().to_mermaid())"
```

Generates Mermaid syntax for visualizing the dependency graph.

---

## 5. Service Boundaries

### 5.1 Service Ownership Matrix

| Service | System ID | Owner | SLA | Public APIs |
|---------|-----------|-------|-----|-------------|
| SecureToolService | 1 | Platform Security | 500ms | `safe_file_edit`, `safe_apply_patch` |
| SkillRegistryService | 2 | AI Platform | 100ms | `select_skills`, `get_skill_by_id` |
| SubAgentOrchestrator | 3 | Agent Platform | 200ms | `submit_task`, `get_task_result` |
| LoggingService | 4 | Platform Infrastructure | 50ms | `log_event`, `query_logs` |
| ValidationService | 5 | Quality Assurance | 500ms | `validate_gate` |
| PerformanceService | 10 | Performance Engineering | 2000ms | `measure_cwv`, `optimize_assets` |
| SeoService | 9 | Growth | 1000ms | `analyze_seo`, `optimize_content` |
| BrandService | 16 | Design System | 500ms | `verify_brand_consistency` |
| AccessibilityService | 17 | Accessibility | 1000ms | `audit_accessibility` |
| FinalPolishOrchestrator | 21 | Platform Architecture | 5000ms | `validate_completion` |

### 5.2 Data Ownership

Each service owns specific data domains:

| Service | Data Owned |
|---------|------------|
| SecureToolService | `tool_audit_log`, `command_execution_log` |
| SkillRegistryService | `skill_registry`, `skill_embeddings` |
| SubAgentOrchestrator | `task_queue`, `agent_assignments` |
| LoggingService | `operation_logs`, `audit_trail` |
| ValidationService | `validation_results`, `gate_status` |
| SeoService | `seo_scores`, `keyword_mappings` |
| BrandService | `design_tokens`, `brand_violations` |

---

## 6. Event Definitions

### 6.1 Event Priority Levels

| Priority | Value | Use Case |
|----------|-------|----------|
| CRITICAL | 0 | Stop-the-world events (completion certification) |
| HIGH | 1 | System integrity events (validation failures) |
| NORMAL | 2 | Standard operational events |
| LOW | 3 | Telemetry and analytics |
| BACKGROUND | 4 | Deferred processing |

### 6.2 Event Schema Validation

All events are validated against canonical schemas at publication time:

```python
validator = EventValidator()
result = validator.validate(event)
if result.is_err:
    logger.warning(f"Event validation failed: {result.error}")
```

### 6.3 Cross-Cluster Event Rules

```python
ALLOWED_CROSS_CLUSTER = {
    Cluster.COGNITIVE: {Cluster.INFRASTRUCTURE},
    Cluster.INFRASTRUCTURE: {Cluster.GROWTH, Cluster.POLISH},
    Cluster.GROWTH: {Cluster.ORCHESTRATOR},
    Cluster.POLISH: {Cluster.ORCHESTRATOR},
    Cluster.ORCHESTRATOR: set(),  # Only receives
}
```

Events violating these rules are rejected with `PermissionError`.

---

## 7. Configuration Strategy

### 7.1 Configuration Hierarchy

```
┌─────────────────────────────────────────────────┐
│ Environment Variables (AMC_* prefix)            │ ← Highest Priority
├─────────────────────────────────────────────────┤
│ Local Config File (config/runtime.json)           │
├─────────────────────────────────────────────────┤
│ Schema-Defined Defaults                           │ ← Lowest Priority
└─────────────────────────────────────────────────┘
```

### 7.2 Cluster-Specific Schemas

| Cluster | Key Configurations |
|---------|-------------------|
| Cognitive | `SKILL_REGISTRY_PATH`, `MAX_CONCURRENT_TASKS`, `DEFAULT_TASK_TIMEOUT_SECONDS` |
| Infrastructure | `LOG_LEVEL`, `METRICS_WINDOW_SECONDS`, `ENABLE_TELEMETRY` |
| Growth | `SEO_SCORE_THRESHOLD`, `MAX_SKILL_RESULTS`, `SEMANTIC_MIN_SCORE` |
| Polish | `SPACING_GRID_BASE`, `WCAG_TARGET_LEVEL`, `BRAND_TOKEN_REGISTRY_PATH` |
| Security | `PII_REDACTION_ENABLED`, `SECRET_KEY`, `ALLOWED_FILE_EXTENSIONS` |

### 7.3 Runtime Reload

Configuration can be reloaded without restart:

```python
provider = get_config_provider()
await provider.reload()
```

---

## 8. Risks and Mitigations

### 8.1 Architectural Risks

| Risk | Impact | Mitigation |
|------|--------|------------|
| Circular dependencies | System deadlock | Dependency graph validation at build time |
| Cluster boundary violation | Architectural erosion | Runtime enforcement in `ClusterIsolatedEventBus` |
| Event bus saturation | Memory exhaustion | Priority queues + backpressure handling |
| Configuration drift | Inconsistent behavior | Schema validation + type safety |
| Multi-agent deadlock | Task starvation | Timeout enforcement + circuit breakers |

### 8.2 Operational Risks

| Risk | Impact | Mitigation |
|------|--------|------------|
| Service degradation | Cascade failure | Per-service SLAs + circuit breakers |
| Memory leak in event bus | OOM | Bounded queues + metrics monitoring |
| Correlation ID exhaustion | Trace loss | UUID4 with 12-char truncation |
| Secret exposure in logs | Security breach | Automatic PII redaction |

---

## 9. Implementation Tasks

### 9.1 Completed (This Delivery)

| Task | File | Status |
|------|------|--------|
| Core interfaces | `runtime/interfaces.py` | ✅ |
| Configuration system | `runtime/configuration.py` | ✅ |
| Dependency graph | `runtime/dependency_graph.py` | ✅ |
| Event system | `runtime/events.py` | ✅ |
| Module exports | `runtime/__init__.py` | ✅ |

### 9.2 Integration Tasks (Pending)

| Task | Description | Priority |
|------|-------------|----------|
| Refactor AMC_LangChain.py | Use canonical interfaces | P1 |
| Refactor main.py | Use subsystem base class | P1 |
| Add event bus to core | Wire up AsyncEventBus | P2 |
| Configuration migration | Move hardcoded values to config | P2 |
| Dependency validation CI | Add graph validation to CI | P2 |
| Service health endpoints | Implement health checks | P3 |

---

## 10. Architectural Decisions

### ADR-001: Cluster-Based Organization

**Decision:** Organize 21 systems into 5 clusters based on functional domains.

**Rationale:**
- Cognitive systems form the AI/ML foundation
- Infrastructure provides platform capabilities
- Growth and Polish are consumer-facing optimization layers
- Orchestrator is a meta-layer coordinating all others

**Consequences:**
- Clear ownership boundaries
- Enforced dependency direction
- Easier reasoning about change impact

### ADR-002: Unidirectional Dependencies

**Decision:** Dependencies must flow: Cognitive → Infrastructure → Growth/Polish → Orchestrator

**Rationale:**
- Prevents circular dependencies
- Enables clear layering
- Supports incremental deployment

**Consequences:**
- Growth cannot directly use Cognitive systems (must go through Infrastructure)
- Event bus becomes important for cross-cluster communication

### ADR-003: Railway-Oriented Error Handling

**Decision:** Use `Result[T, E]` type instead of exceptions for control flow.

**Rationale:**
- Forces explicit error handling
- Composable error propagation
- Type-safe error channels

**Consequences:**
- Learning curve for developers
- Verbose but explicit code

### ADR-004: Event-Driven Inter-System Communication

**Decision:** All cross-system communication uses async event bus.

**Rationale:**
- Decouples systems
- Enables async processing
- Supports replay and debugging

**Consequences:**
- Eventual consistency
- Event schema maintenance required
- Ordering guarantees must be explicit

### ADR-005: Hierarchical Configuration

**Decision:** Configuration resolution: env > file > default

**Rationale:**
- 12-factor app compliance
- Environment-specific overrides
- Local development ease

**Consequences:**
- Configuration spread across sources
- Need for config validation at startup

---

## 11. Validation

### 11.1 Running Validation

```bash
# Validate dependency graph has no cycles
python -c "
from runtime.dependency_graph import SystemDependencyGraph
graph = SystemDependencyGraph()
cycles = graph.detect_circular()
assert len(cycles) == 0, f'Circular dependencies found: {cycles}'
print('✅ No circular dependencies')
"

# Validate cluster boundaries
python -c "
from runtime.dependency_graph import SystemDependencyGraph
graph = SystemDependencyGraph()
violations = graph.validate_cluster_boundaries()
assert len(violations) == 0, f'Boundary violations: {violations}'
print('✅ No cluster boundary violations')
"

# Validate configuration
python -c "
from runtime.configuration import ConfigurationValidator, HierarchicalConfigProvider
provider = HierarchicalConfigProvider()
validator = ConfigurationValidator(provider)
errors = validator.validate_all()
assert len(errors) == 0, f'Config errors: {errors}'
print('✅ Configuration valid')
"
```

### 11.2 Integration with Existing Code

The existing `AMC_LangChain.py` and `main.py` implement many of these concepts implicitly. The next phase involves:

1. Refactoring to use explicit `Subsystem` base class
2. Replacing ad-hoc configuration with `HierarchicalConfigProvider`
3. Wiring event bus for cross-system communication
4. Adding formal health checks to all services

---

## 12. References

- **System Specifications:** `ai-config/platform/amc-systems/`
- **Boundary Map:** `ai-config/platform/amc-systems/BOUNDARY_MAP.md`
- **Existing Architecture:** `ai-config/docs/architecture.md`
- **Next Steps:** `ai-config/docs/NEXT_STEPS.md`

---

## 13. Appendix: File Map

```
runtime/
├── __init__.py              # Module exports and version
├── interfaces.py            # Core protocols and contracts
├── configuration.py         # Configuration management
├── dependency_graph.py      # Dependency graph and service boundaries
└── events.py               # Event system implementation
```

---

*End of Document*
