# Wave 2 — Knowledge Graph Intelligence (24) & Repository Cognition Engine (27)

> **Version:** 2026.06.16-wave2  
> **Status:** Implementation-Ready  
> **Author:** Chief Intelligence Architect  
> **Scope:** Systems 24 and 27 — cognitive intelligence layer. No existing business logic modified.

---

## 1. Executive Summary

Wave 2 elevates the 21-System Mesh from workflow orchestration into **knowledge-driven reasoning**. Two new systems are introduced:

| System | Name | Role |
|--------|------|------|
| **24** | Knowledge Graph Intelligence | Authoritative knowledge graph with schema-governed entities, relationship inference, graph reasoning, and context-aware retrieval |
| **27** | Repository Cognition Engine | Deep repository awareness via full-fidelity AST analysis, symbol indexing, multi-level dependency mapping, and impact-safe reasoning |

Both systems are infrastructure-intelligence hybrids. They produce no user-facing output directly — they enrich every upstream decision with structured knowledge.

**Platform Transformation:**

```
Wave 1:  Execution substrate + event backbone
Wave 2:  + Knowledge graph reasoning + Repository awareness
Result:  Every agent execution enriches platform knowledge
         Every repository change is understood before it happens
```

---

## 2. Foundational Design Decisions

### ADR-010: System 24 is the sole graph authority

**Decision:** All graph writes go through `KnowledgeGraphIntelligence`. No subsystem writes directly to `runtime/memory/graph.py`.

**Rationale:** Prevents schema drift, ensures provenance tracking, and enables consistency enforcement across concurrent writers.

**Consequences:** Systems that currently write to `KnowledgeGraph` must be migrated to emit `graph.entity.proposed` events that System 24 validates and commits.

### ADR-011: System 27 produces immutable cognitive snapshots

**Decision:** Repository analysis produces versioned, immutable `CognitiveSnapshot` objects. Mutations produce new snapshots; old snapshots are retained for diff.

**Rationale:** Enables temporal reasoning ("what did the repository look like before this change?"), regression detection, and safe rollback planning.

**Consequences:** Snapshot storage must be managed via lifecycle policy (see §8.4). Snapshots older than 30 days compress to summary form.

### ADR-012: Graph updates are transactional

**Decision:** Multi-entity graph updates apply atomically via `GraphTransaction`. Partial commits are rejected and rolled back.

**Rationale:** Prevents graph corruption from failed multi-step operations (e.g., indexing a file that defines 12 symbols, where the 7th fails mid-write).

**Consequences:** `GraphTransaction` holds a write-lock for its duration. Long-running indexing operations must batch into bounded transactions of ≤ 500 entities.

### ADR-013: System 27 feeds System 24, not the reverse

**Decision:** Repository intelligence flows into the knowledge graph as raw facts. System 24 infers relationships. System 27 does not query System 24.

**Rationale:** Preserves separation of concerns. System 27 is observation; System 24 is reasoning.

**Consequences:** The interface between them is a one-way event stream: `repo.symbol.indexed` → System 24 graph enrichment pipeline.

---

## 3. Output 1 — Graph Architecture

### 3.1 System 24 Module Map

```
runtime/knowledge/
├── __init__.py               # Public API
├── intelligence.py           # KnowledgeGraphIntelligence — main facade
├── schema.py                 # GraphSchema — entity + relation type registry
├── transaction.py            # GraphTransaction — atomic write coordination
├── enrichment.py             # GraphEnrichmentPipeline — inference + linking
├── retrieval.py              # GraphRetrieval — query, path, subgraph, semantic
├── reasoning.py              # GraphReasoning — inference chains, causal paths
└── sync.py                   # GraphSyncBridge — memory/repository event bridge
```

### 3.2 Architecture Diagram

```
┌──────────────────────────────────────────────────────────────────────────────┐
│                    SYSTEM 24 — KNOWLEDGE GRAPH INTELLIGENCE                  │
├──────────────────────────────────────────────────────────────────────────────┤
│                                                                              │
│  ┌─────────────────────────────────────────────────────────────────────┐    │
│  │                    GRAPH SCHEMA REGISTRY                            │    │
│  │   EntityTypeRegistry   RelationTypeRegistry   ConstraintRegistry    │    │
│  └────────────────────────────┬────────────────────────────────────────┘    │
│                               │                                             │
│  ┌────────────────────────────▼────────────────────────────────────────┐    │
│  │                    GRAPH TRANSACTION LAYER                          │    │
│  │   GraphTransaction   TransactionCoordinator   RollbackManager       │    │
│  └────────────────────────────┬────────────────────────────────────────┘    │
│                               │                                             │
│  ┌────────────────────────────▼────────────────────────────────────────┐    │
│  │                  GRAPH STORE (runtime/memory/graph.py)              │    │
│  │       KnowledgeGraph      Entity      Relation      RelationType    │    │
│  └────────────┬──────────────────────────────────────┬────────────────┘    │
│               │                                      │                     │
│  ┌────────────▼────────────┐         ┌───────────────▼────────────────┐    │
│  │  ENRICHMENT PIPELINE    │         │       RETRIEVAL ENGINE         │    │
│  │  • Entity normalization │         │  • Semantic graph search       │    │
│  │  • Relation inference   │         │  • Path finding                │    │
│  │  • Contradiction detect │         │  • Subgraph extraction         │    │
│  │  • Confidence scoring   │         │  • Context-aware ranking       │    │
│  └────────────┬────────────┘         └───────────────┬────────────────┘    │
│               │                                      │                     │
│  ┌────────────▼──────────────────────────────────────▼────────────────┐    │
│  │                      REASONING ENGINE                               │    │
│  │   InferenceChain   CausalPath   ContradictionResolver   Confidence  │    │
│  └────────────────────────────────────────────────────────────────────┘    │
│                                                                              │
└──────────────────────────────────────────────────────────────────────────────┘
```

### 3.3 Event Flow (System 24)

```
External Input (event / direct call)
        │
        ▼
[1] Schema Validation        GraphSchema.validate_entity_type(entity)
        │  ↓ invalid → Result.err(SchemaViolation)
        ▼
[2] Duplicate Detection      GraphStore.find_by_canonical_name(entity)
        │  ↓ duplicate → merge strategy applied
        ▼
[3] GraphTransaction.begin() acquire write lock
        │
        ▼
[4] Entity Commit            KnowledgeGraph.add_entity(entity)
        │
        ▼
[5] Relation Inference       EnrichmentPipeline.infer_relations(entity)
        │
        ▼
[6] Contradiction Check      EnrichmentPipeline.check_contradictions(relations)
        │  ↓ contradiction → flag + emit graph.contradiction.detected
        ▼
[7] Transaction Commit       GraphTransaction.commit()
        │
        ▼
[8] Event Publication        mesh.emit("graph.entity.committed", payload)
        │
        ▼
[9] Reasoning Trigger        ReasoningEngine.schedule_inference(entity_id)
```

---

## 4. Output 2 — Entity Schema

### 4.1 Core Entity Types

```python
class EntityType(str, Enum):
    """Canonical entity types in the knowledge graph."""

    # Code structure
    FILE        = "file"         # Source file on disk
    MODULE      = "module"       # Importable module/package
    CLASS       = "class"        # Class definition
    FUNCTION    = "function"     # Standalone function
    METHOD      = "method"       # Class-bound method
    VARIABLE    = "variable"     # Variable / constant
    INTERFACE   = "interface"    # TypeScript interface / Protocol
    TYPE_ALIAS  = "type_alias"   # Type alias

    # Architecture constructs
    COMPONENT   = "component"    # React component / UI unit
    SERVICE     = "service"      # Business service layer
    API_ROUTE   = "api_route"    # HTTP route handler
    MIDDLEWARE  = "middleware"   # Middleware function

    # Knowledge constructs
    CONCEPT     = "concept"      # Abstract domain concept
    PATTERN     = "pattern"      # Architectural / design pattern
    DECISION    = "decision"     # Architectural decision (ADR)
    CONSTRAINT  = "constraint"   # System constraint / invariant

    # Repository constructs
    REPOSITORY  = "repository"   # Git repository
    CLUSTER     = "cluster"      # System cluster (Cognitive, etc.)
    SYSTEM      = "system"       # Numbered mesh system
    AGENT       = "agent"        # Named agent definition
```

### 4.2 Entity Data Model

```python
@dataclass
class GraphEntity:
    """Rich entity node in the knowledge graph."""

    entity_id: str               # UUID4 — globally unique
    canonical_name: str          # Normalized unique name (e.g. "class:src/auth.py:UserController")
    entity_type: EntityType
    display_name: str            # Human-readable label
    source_file: Optional[str]   # Originating file path
    source_lines: Optional[Tuple[int, int]]  # (start, end) line range
    language: Optional[str]      # python, typescript, etc.
    attributes: Dict[str, Any]   # Extensible metadata
    tags: Set[str]               # Free-form labels
    confidence: float            # 0.0 – 1.0 (1.0 = ground truth from AST)
    provenance: Provenance       # Source of this entity (who added it, when)
    embedding: Optional[List[float]]  # 256-dim vector for semantic similarity
    created_at: datetime
    updated_at: datetime
    version: int                 # Monotonic counter, increments on each update
```

### 4.3 Provenance Model

```python
@dataclass(frozen=True)
class Provenance:
    """Records who asserted this entity and how confident we should be."""

    source_system: int           # SystemId that created this entity
    source_type: ProvenanceType  # ast_parse | event | manual | inference
    correlation_id: str          # Correlates to originating execution
    assertion_confidence: float  # Source's confidence in this assertion
    evidence: List[str]          # Supporting evidence references
    created_at: datetime
```

### 4.4 Entity Lifecycle States

```
PROPOSED ──► VALIDATING ──► ACTIVE ──► DEPRECATED ──► ARCHIVED
    │              │
    └──────────────┴──► REJECTED
```

- **PROPOSED** — Submitted but not yet schema-validated
- **VALIDATING** — Schema and constraint checks in progress
- **ACTIVE** — In canonical graph, available for retrieval
- **DEPRECATED** — Superseded; still retrievable, flagged as stale
- **ARCHIVED** — Compressed, query-only, no writes
- **REJECTED** — Schema or constraint violation; not stored

---

## 5. Output 3 — Relationship Schema

### 5.1 Canonical Relation Types

```python
class RelationClass(str, Enum):
    """Semantic class groupings for relations."""
    STRUCTURAL  = "structural"   # Physical code structure
    BEHAVIORAL  = "behavioral"   # Runtime behavior
    SEMANTIC    = "semantic"     # Conceptual meaning
    TEMPORAL    = "temporal"     # Time-ordered relationships
    CAUSAL      = "causal"       # Cause-effect chains
    GOVERNANCE  = "governance"   # Policy and constraint
```

| Relation | Class | Direction | Inverse | Confidence |
|----------|-------|-----------|---------|------------|
| `imports` | STRUCTURAL | A → B | `imported_by` | 1.0 (AST) |
| `calls` | BEHAVIORAL | A → B | `called_by` | 0.95 (AST) |
| `inherits` | STRUCTURAL | A → B | `parent_of` | 1.0 (AST) |
| `implements` | STRUCTURAL | A → B | `implemented_by` | 1.0 (AST) |
| `part_of` | STRUCTURAL | A → B | `contains` | 1.0 (AST) |
| `uses` | BEHAVIORAL | A → B | `used_by` | 0.85 (inferred) |
| `depends_on` | STRUCTURAL | A → B | `depended_on_by` | 0.9 (graph) |
| `documents` | SEMANTIC | A → B | `documented_by` | 0.9 |
| `explains` | SEMANTIC | A → B | `explained_by` | 0.8 |
| `references` | SEMANTIC | A → B | `referenced_by` | 0.75 |
| `is_a` | SEMANTIC | A → B | — | 1.0 |
| `has_a` | SEMANTIC | A → B | — | 1.0 |
| `related_to` | SEMANTIC | A ↔ B | `related_to` | 0.7 (inferred) |
| `causes` | CAUSAL | A → B | `caused_by` | 0.8 |
| `enables` | CAUSAL | A → B | `enabled_by` | 0.75 |
| `prevents` | CAUSAL | A → B | `prevented_by` | 0.75 |
| `before` | TEMPORAL | A → B | `after` | 1.0 |
| `governs` | GOVERNANCE | A → B | `governed_by` | 0.9 |
| `violates` | GOVERNANCE | A → B | `violated_by` | 0.95 |

### 5.2 Relation Data Model

```python
@dataclass
class GraphRelation:
    """A directed, typed, weighted edge in the knowledge graph."""

    relation_id: str             # UUID4
    source_entity_id: str
    target_entity_id: str
    relation_type: RelationType
    relation_class: RelationClass
    weight: float                # 0.0 – 1.0 (edge strength)
    confidence: float            # 0.0 – 1.0 (assertion confidence)
    bidirectional: bool          # True → inverse edge auto-maintained
    attributes: Dict[str, Any]   # e.g., {"call_count": 42, "line": 88}
    provenance: Provenance
    created_at: datetime
    valid_until: Optional[datetime]  # None = permanent
```

### 5.3 Relation Constraints

```python
# Defined in GraphSchema — enforced at transaction commit time
RELATION_CONSTRAINTS: Dict[RelationType, RelationConstraint] = {
    RelationType.INHERITS: RelationConstraint(
        allowed_source_types={EntityType.CLASS},
        allowed_target_types={EntityType.CLASS},
        max_cardinality=ConstraintCardinality.MANY_TO_ONE,
        cycles_allowed=False,
    ),
    RelationType.IMPORTS: RelationConstraint(
        allowed_source_types={EntityType.FILE, EntityType.MODULE},
        allowed_target_types={EntityType.FILE, EntityType.MODULE},
        max_cardinality=ConstraintCardinality.MANY_TO_MANY,
        cycles_allowed=False,   # Circular imports flagged as smell
    ),
    RelationType.PART_OF: RelationConstraint(
        allowed_source_types={EntityType.CLASS, EntityType.FUNCTION, EntityType.METHOD, EntityType.VARIABLE},
        allowed_target_types={EntityType.FILE, EntityType.CLASS, EntityType.MODULE},
        max_cardinality=ConstraintCardinality.MANY_TO_ONE,
        cycles_allowed=False,
    ),
}
```

### 5.4 Inverse Relation Maintenance

Every `bidirectional=True` relation automatically maintains its inverse:

```
graph.add_relation(
    source="class:A",
    target="class:B",
    relation_type=RelationType.INHERITS,  # A inherits B
)
# Auto-creates: B --[parent_of]--> A
# Constraint check: no cycle (A inherits B inherits A → rejected)
```

---

## 6. Output 4 — Repository Intelligence Design (System 27)

### 6.1 System 27 Module Map

```
runtime/cognition/
├── __init__.py               # Public API
├── engine.py                 # RepoCognitionEngine — main facade + scheduler
├── snapshot.py               # CognitiveSnapshot — immutable repository state
├── ast_pipeline.py           # ASTAnalysisPipeline — multi-language parse orchestration
├── symbol_registry.py        # SymbolRegistry — enriched, cross-referenced symbol store
├── dependency_graph.py       # CognitiveDependencyGraph — layered dependency model
├── architecture_model.py     # ArchitectureModel — cluster/system/layer reasoning
├── impact_engine.py          # ImpactEngine — change risk computation
└── repo_knowledge_model.py   # RepoKnowledgeModel — graph-ready knowledge export
```

### 6.2 Architecture Diagram

```
┌──────────────────────────────────────────────────────────────────────────────┐
│                  SYSTEM 27 — REPOSITORY COGNITION ENGINE                     │
├──────────────────────────────────────────────────────────────────────────────┤
│                                                                              │
│  ┌─────────────────────────────────────────────────────────────────────┐    │
│  │                    COGNITIVE SNAPSHOT MANAGER                       │    │
│  │   SnapshotScheduler   SnapshotStore   SnapshotDiff   SnapshotPolicy │    │
│  └────────────────────────────┬────────────────────────────────────────┘    │
│                               │                                             │
│         ┌─────────────────────▼──────────────────────┐                     │
│         │            AST ANALYSIS PIPELINE            │                     │
│         │  PythonParser   TypeScriptParser   CacheLayer│                    │
│         └─────────────────────┬──────────────────────┘                     │
│                               │                                             │
│    ┌──────────────────────────▼───────────────────────────────────┐        │
│    │                   SYMBOL REGISTRY                             │        │
│    │  SymbolTable   CrossRefIndex   NameIndex   FileIndex          │        │
│    └──────────────────────────┬───────────────────────────────────┘        │
│                               │                                             │
│    ┌──────────────────────────▼───────────────────────────────────┐        │
│    │              COGNITIVE DEPENDENCY GRAPH                       │        │
│    │  ModuleGraph   SymbolGraph   LayeredView   CycleDetector      │        │
│    └──────────────────────────┬───────────────────────────────────┘        │
│                               │                                             │
│    ┌──────────────────────────▼───────────────────────────────────┐        │
│    │                 ARCHITECTURE MODEL                            │        │
│    │  ClusterMapper   SystemBoundary   PatternDetector   Metrics   │        │
│    └──────────────────────────┬───────────────────────────────────┘        │
│                               │                                             │
│    ┌──────────────────────────▼───────────────────────────────────┐        │
│    │                    IMPACT ENGINE                              │        │
│    │  ChangeSimulator   RiskScorer   PropagationGraph   Report     │        │
│    └──────────────────────────┬───────────────────────────────────┘        │
│                               │                                             │
│    ┌──────────────────────────▼───────────────────────────────────┐        │
│    │              REPO KNOWLEDGE MODEL (→ System 24)               │        │
│    │  EntityExporter   RelationExporter   SnapshotSerializer       │        │
│    └──────────────────────────────────────────────────────────────┘        │
│                                                                              │
└──────────────────────────────────────────────────────────────────────────────┘
```

### 6.3 Cognitive Snapshot

```python
@dataclass(frozen=True)
class CognitiveSnapshot:
    """Immutable, versioned repository knowledge state."""

    snapshot_id: str             # UUID4
    repository_root: str         # Absolute path
    snapshot_version: int        # Monotonic counter
    created_at: datetime
    triggered_by: str            # correlation_id of triggering event

    symbol_count: int
    file_count: int
    relation_count: int
    cycle_count: int             # Circular dependency count

    architecture_health: ArchitectureHealthScore
    dependency_graph_hash: str   # SHA-256 of serialized graph
    symbol_registry_hash: str    # SHA-256 of serialized index

    # Diff metadata (populated when compared to prior snapshot)
    prior_snapshot_id: Optional[str] = None
    symbols_added: int = 0
    symbols_removed: int = 0
    symbols_modified: int = 0
    relations_added: int = 0
    relations_removed: int = 0
```

---

## 7. Output 5 — AST Strategy

### 7.1 Multi-Language Parse Orchestration

```
FILE SUBMISSION
      │
      ├─── extension: .py  ──► PythonASTParser   (Python ast module — full fidelity)
      │
      ├─── extension: .ts  ──► TypeScriptParser  (Regex heuristics → typed AST nodes)
      │
      ├─── extension: .tsx ──► TypeScriptParser  (+ JSX node awareness)
      │
      ├─── extension: .js  ──► TypeScriptParser  (shared parser, ES module mode)
      │
      └─── unknown         ──► NullParser         (returns empty result, logs warning)
```

### 7.2 Parse Fidelity Levels

| Level | Languages | Coverage | Confidence |
|-------|-----------|----------|------------|
| **FULL_AST** | Python | All node types, types, decorators, docstrings | 1.0 |
| **REGEX_AST** | TypeScript, JavaScript | Classes, functions, imports, exports | 0.85 |
| **HEURISTIC** | Other | Module-level patterns only | 0.6 |

### 7.3 ASTNode Extended Model (Wave 2)

```python
@dataclass
class ASTNode:
    """Full-fidelity AST node with Wave 2 enrichment."""

    node_id: str
    node_type: ASTNodeType
    name: str
    start_line: int
    end_line: int
    parent_id: Optional[str]
    children: List[str]

    # Wave 2 extensions
    qualified_name: str              # Full dotted path: "module.Class.method"
    docstring: Optional[str]         # Extracted docstring
    decorators: List[str]            # Applied decorator names
    type_annotations: Dict[str, str] # param/return type hints
    complexity: int                  # Cyclomatic complexity (functions)
    is_public: bool                  # Public API surface (no leading _)
    is_exported: bool                # Exported from module
    call_sites: List[CallSite]       # Outgoing call graph edges from this node
    metadata: Dict[str, Any]
```

### 7.4 Incremental Indexing Strategy

```
CHANGE EVENT (file modified)
        │
        ▼
[1] File Hash Check         Compare SHA-256 to last-indexed hash
        │  ↓ unchanged → skip (cache hit)
        ▼
[2] Selective Re-parse      Parse only modified file
        │
        ▼
[3] Symbol Diff             Old symbols ∩ new symbols
        │
        ├──► Added symbols   → SymbolRegistry.add() + emit repo.symbol.added
        ├──► Removed symbols → SymbolRegistry.remove() + emit repo.symbol.removed
        └──► Modified symbols→ SymbolRegistry.update() + emit repo.symbol.modified
        │
        ▼
[4] Relation Re-inference   Re-compute edges for modified symbols only
        │
        ▼
[5] Snapshot Delta          Produce CognitiveSnapshot with diff metadata
        │
        ▼
[6] Knowledge Export        RepoKnowledgeModel.export_delta() → System 24
```

### 7.5 AST Cache Layer

```python
class ASTCache:
    """Content-addressable parse cache with LRU eviction."""

    # Key: SHA-256(file_content)  Value: ParseResult
    _cache: LRUCache[str, ParseResult]  # default capacity: 2,000 files

    def get_or_parse(self, file_path: Path, parser: ASTParser) -> ParseResult:
        content = file_path.read_bytes()
        key = sha256(content).hexdigest()
        if key in self._cache:
            return self._cache[key]
        result = parser.parse(file_path)
        self._cache[key] = result
        return result
```

---

## 8. Output 6 — Retrieval Strategy

### 8.1 System 24 — Graph Retrieval Modes

| Mode | Method | Use Case | Latency Target |
|------|--------|----------|----------------|
| **Direct lookup** | `get_entity(entity_id)` | Known ID, exact fetch | < 1ms |
| **Name search** | `find_by_name(name, type)` | Human-provided symbol name | < 5ms |
| **Semantic search** | `semantic_search(query, k)` | Natural language → embedding → cosine | < 50ms |
| **Neighborhood** | `get_neighbors(id, relation, depth)` | BFS from entity, bounded depth | < 20ms |
| **Path finding** | `find_path(source, target, max_hops)` | Shortest relation path | < 100ms |
| **Subgraph** | `extract_subgraph(seeds, radius)` | Context-window graph | < 150ms |
| **Pattern query** | `query_pattern(source_type, relation, target_type)` | Schema-level pattern | < 30ms |
| **Reasoning chain** | `explain(entity_id, question)` | Multi-hop inference | < 500ms |

### 8.2 Retrieval Pipeline — Semantic Graph Search

```
QUERY STRING
      │
      ▼
[1] Embedding Generation    EmbeddingGenerator.generate(query)  → 256-dim vector
      │
      ▼
[2] Vector Search           SemanticIndex.search(vector, k=50)  → candidate entity_ids
      │
      ▼
[3] Graph Expansion         For each candidate: get_neighbors(depth=1)
      │                     → expanded entity set
      ▼
[4] Relation Scoring        Score each relation by: weight × confidence × recency
      │
      ▼
[5] Subgraph Assembly       Select top-N entities by composite score
      │                     Budget: max_entities=20, max_relations=60
      ▼
[6] Context Serialization   SubgraphSerializer → structured context block
      │
      ▼
CONTEXT WINDOW (ready for agent prompt injection)
```

### 8.3 GraphRetrieval API

```python
class GraphRetrieval:
    """Query interface for System 24."""

    def get_entity(self, entity_id: str) -> Result[GraphEntity, KeyError]: ...

    def find_by_name(
        self,
        name: str,
        entity_type: Optional[EntityType] = None,
        source_file: Optional[str] = None,
    ) -> List[GraphEntity]: ...

    def semantic_search(
        self,
        query: str,
        k: int = 20,
        entity_types: Optional[Set[EntityType]] = None,
        min_confidence: float = 0.5,
    ) -> List[ScoredEntity]: ...

    def get_neighbors(
        self,
        entity_id: str,
        relation_type: Optional[RelationType] = None,
        direction: Literal["outgoing", "incoming", "both"] = "both",
        depth: int = 1,
        min_confidence: float = 0.0,
    ) -> List[GraphEntity]: ...

    def find_path(
        self,
        source_id: str,
        target_id: str,
        max_hops: int = 6,
        via_relation: Optional[RelationType] = None,
    ) -> Optional[GraphPath]: ...

    def extract_subgraph(
        self,
        seed_entity_ids: List[str],
        radius: int = 2,
        max_entities: int = 30,
    ) -> Subgraph: ...

    def explain(
        self,
        entity_id: str,
        question: str,
        max_reasoning_steps: int = 5,
    ) -> ReasoningResult: ...
```

### 8.4 System 27 — Repository Query API

```python
class RepoCognitionEngine:
    """Primary interface for System 27."""

    def get_symbol(self, symbol_id: str) -> Optional[SymbolInfo]: ...

    def find_symbols(
        self,
        name: Optional[str] = None,
        file_path: Optional[str] = None,
        symbol_type: Optional[SymbolType] = None,
    ) -> List[SymbolInfo]: ...

    def get_file_symbols(self, file_path: str) -> List[SymbolInfo]: ...

    def get_dependencies(
        self,
        file_path: str,
        transitive: bool = False,
    ) -> DependencyView: ...

    def get_dependents(
        self,
        file_path: str,
        transitive: bool = False,
    ) -> DependencyView: ...

    def analyze_impact(
        self,
        changes: List[SymbolChange],
    ) -> ImpactReport: ...

    def get_snapshot(self) -> CognitiveSnapshot: ...

    def diff_snapshots(
        self,
        before_id: str,
        after_id: str,
    ) -> SnapshotDiff: ...

    def get_architecture_model(self) -> ArchitectureModel: ...
```

---

## 9. Output 7 — Memory Integration Plan

### 9.1 Integration Overview

```
SYSTEM 24 (Knowledge Graph Intelligence)
        │
        │── reads ──────────────────────────────────────── runtime/memory/graph.py
        │── enriches ──────────────────────────────────── runtime/memory/semantic.py (embeddings)
        │── subscribes ──── "repo.symbol.indexed"  ─────► GraphSyncBridge
        │── subscribes ──── "memory.record.stored" ─────► GraphSyncBridge
        │── publishes ───── "graph.entity.committed"
        │── publishes ───── "graph.relation.inferred"
        │── publishes ───── "graph.contradiction.detected"
        │── publishes ───── "graph.reasoning.completed"
        │
SYSTEM 27 (Repository Cognition Engine)
        │
        │── reads ──────────────────────────────────────── runtime/repository/*.py
        │── writes delta ──────────────────────────────── runtime/repository/memory_sync.py
        │── subscribes ──── "kernel.execution.completed"  (trigger re-index check)
        │── publishes ───── "repo.symbol.indexed"
        │── publishes ───── "repo.snapshot.created"
        │── publishes ───── "repo.impact.computed"
        │── publishes ───── "repo.architecture.analyzed"
```

### 9.2 System-by-System Integration

#### System 03 — Sub-Agent Orchestration Engine

| Integration Point | Direction | Mechanism |
|-------------------|-----------|-----------|
| Agent task context enrichment | 03 ← 24 | Before task dispatch: `GraphRetrieval.extract_subgraph(seed_entities)` injected into agent context |
| Task outcome knowledge capture | 03 → 24 | On `agent.completed`: extract entities from output, emit `graph.entity.proposed` |
| Repository-aware routing | 03 ← 27 | `RepoCognitionEngine.get_dependencies()` informs which agents are needed for a file change |

#### System 07 — Persistent Memory & Context

| Integration Point | Direction | Mechanism |
|-------------------|-----------|-----------|
| Memory → Graph promotion | 07 → 24 | High-importance `MemoryRecord` types (code, decision) auto-promoted to graph entities via `GraphSyncBridge` |
| Graph → Memory seeding | 24 → 07 | Graph subgraphs serialized as `MemoryRecord` for fast context injection |
| Episodic trace linking | 07 ↔ 24 | `Episode.correlation_id` linked to graph entities via `CAUSES` / `ENABLES` relations |

#### System 18 — Analytics & Feedback Intelligence

| Integration Point | Direction | Mechanism |
|-------------------|-----------|-----------|
| Knowledge graph health metrics | 24 → 18 | `graph.entity_count`, `graph.relation_count`, `graph.reasoning.latency_ms` exported as analytics signals |
| Repository health metrics | 27 → 18 | `cycle_count`, `maintainability_index`, `coupling` from `ArchitectureHealthScore` |
| Feedback loops | 18 → 24 | User correction signals update entity confidence scores |

#### System 25 — (External: Mesh Evolution)

| Integration Point | Direction | Mechanism |
|-------------------|-----------|-----------|
| Skill graph enrichment | 25 ← 24 | Skill nodes registered as `EntityType.AGENT` with `governs` relations to systems |
| Evolution feedback | 25 → 24 | Optimization recommendations stored as `EntityType.DECISION` entities |
| Repository cognition for routing | 25 ← 27 | Architecture model informs routing optimization (cluster affinity) |

### 9.3 GraphSyncBridge

The `GraphSyncBridge` (`runtime/knowledge/sync.py`) is the single subscription point that bridges incoming events to graph operations:

```python
class GraphSyncBridge:
    """Translates mesh events into graph mutations."""

    SUBSCRIPTIONS: ClassVar[List[str]] = [
        "repo.symbol.indexed",       # System 27 → new code entity
        "memory.record.stored",      # System 07 → new memory record
        "agent.completed",           # System 03 → task outcome
        "analytics.signal.captured", # System 18 → usage/feedback
    ]

    async def handle_event(self, event: DomainEvent) -> Result[None, Exception]:
        handler = self._handlers.get(event.event_type)
        if handler:
            return await handler(event)
        return Result.ok(None)

    async def _on_symbol_indexed(self, event: DomainEvent) -> Result[None, Exception]:
        entity = self._symbol_to_entity(event.payload)
        return await self._intelligence.propose_entity(entity)

    async def _on_memory_record_stored(self, event: DomainEvent) -> Result[None, Exception]:
        record = event.payload["record"]
        if record["record_type"] in ("code", "decision", "architecture"):
            entity = self._memory_to_entity(record)
            return await self._intelligence.propose_entity(entity)
        return Result.ok(None)
```

### 9.4 Memory Promotion Thresholds

```python
PROMOTION_RULES: Dict[str, PromotionRule] = {
    "code": PromotionRule(
        min_importance=0.7,
        min_access_count=3,
        target_entity_type=EntityType.FUNCTION,
    ),
    "decision": PromotionRule(
        min_importance=0.5,
        min_access_count=1,
        target_entity_type=EntityType.DECISION,
    ),
    "architecture": PromotionRule(
        min_importance=0.6,
        min_access_count=2,
        target_entity_type=EntityType.PATTERN,
    ),
}
```

---

## 10. Output 8 — Scaling Strategy

### 10.1 Current Capacity Targets (Wave 2 Baseline)

| Resource | Target | Notes |
|----------|--------|-------|
| Graph entities | 100,000 | In-memory + JSON persistence |
| Graph relations | 500,000 | Adjacency list + inverted index |
| Symbol index | 50,000 symbols | Per repository |
| Snapshot history | 30 rolling snapshots | Compress → summary at 30 days |
| Graph retrieval p95 | < 100ms | Semantic search included |
| Symbol lookup | < 5ms | Hash index |
| Impact analysis | < 2s | 10,000-node graph |
| Incremental indexing | < 500ms | Single file change |

### 10.2 Sharding Strategy — Knowledge Graph

```
┌──────────────────────────────────────────────┐
│           GRAPH SHARDING MODEL               │
├──────────────────────────────────────────────┤
│  Shard 0: Code Entities (file, class, fn)   │
│  • High write frequency                      │
│  • Hot shard — in-memory primary            │
│                                              │
│  Shard 1: Semantic Entities (concept, doc)  │
│  • Medium write frequency                   │
│  • Warm shard — partially cached            │
│                                              │
│  Shard 2: Governance Entities (ADR, policy) │
│  • Low write frequency                      │
│  • Cold shard — persistence-first           │
│                                              │
│  Cross-shard relations: maintained via       │
│  relation index (entity_id → shard_id)      │
└──────────────────────────────────────────────┘
```

### 10.3 Graph Backend Migration Path

```python
# Phase 1 (Wave 2 baseline): In-memory + JSON
KnowledgeGraphIntelligence(
    backend=InMemoryGraphBackend(persist_dir=Path("./graph"))
)

# Phase 2 (Wave 3): FAISS semantic index
KnowledgeGraphIntelligence(
    backend=InMemoryGraphBackend(...),
    semantic_index=FAISSSemanticIndex(dim=256),
)

# Phase 3 (Wave 4): Neo4j (graph) + Qdrant (semantic)
KnowledgeGraphIntelligence(
    backend=Neo4jGraphBackend(uri="bolt://localhost:7687"),
    semantic_index=QdrantSemanticIndex(collection="graph-entities"),
)
```

### 10.4 Repository Cognition Scaling

| Scale Tier | Repository Size | Strategy |
|------------|-----------------|----------|
| **Small** | < 1,000 files | Full re-index on change |
| **Medium** | 1,000 – 10,000 files | Incremental indexing (file-level diff) |
| **Large** | 10,000 – 100,000 files | Worker pool + priority queue (changed files first) |
| **Enterprise** | > 100,000 files | Distributed workers + Kafka-backed job queue |

```python
class IndexingScheduler:
    """Priority-queue based incremental indexing."""

    def schedule(self, changed_files: List[Path], priority: IndexPriority) -> None:
        for file in changed_files:
            self._queue.push(IndexJob(file_path=file, priority=priority))

    async def run_workers(self, worker_count: int = 4) -> None:
        workers = [self._worker_loop() for _ in range(worker_count)]
        await asyncio.gather(*workers)
```

### 10.5 Performance Budgets

```python
PERFORMANCE_BUDGETS = {
    "graph.entity.commit": SLA(p50_ms=10, p95_ms=50, p99_ms=200),
    "graph.semantic_search": SLA(p50_ms=20, p95_ms=80, p99_ms=300),
    "graph.path_find": SLA(p50_ms=30, p95_ms=100, p99_ms=500),
    "graph.reasoning": SLA(p50_ms=100, p95_ms=400, p99_ms=1000),
    "repo.full_index": SLA(p50_ms=5000, p95_ms=30000, p99_ms=120000),
    "repo.incremental_index": SLA(p50_ms=100, p95_ms=500, p99_ms=2000),
    "repo.impact_analysis": SLA(p50_ms=200, p95_ms=1000, p99_ms=5000),
}
```

---

## 11. Wave 2 Event Taxonomy Extensions

New event types required in `runtime/event_mesh/taxonomy.py`:

```python
# System 24 events
TAXONOMY.register(TaxonomyEntry("graph.entity.proposed",     source_system_ids={24, 27, 3, 7}))
TAXONOMY.register(TaxonomyEntry("graph.entity.committed",    source_system_ids={24}))
TAXONOMY.register(TaxonomyEntry("graph.entity.rejected",     source_system_ids={24}))
TAXONOMY.register(TaxonomyEntry("graph.relation.inferred",   source_system_ids={24}))
TAXONOMY.register(TaxonomyEntry("graph.contradiction.detected", source_system_ids={24}))
TAXONOMY.register(TaxonomyEntry("graph.reasoning.completed", source_system_ids={24}))
TAXONOMY.register(TaxonomyEntry("graph.snapshot.ready",      source_system_ids={24}))

# System 27 events
TAXONOMY.register(TaxonomyEntry("repo.symbol.indexed",       source_system_ids={27}))
TAXONOMY.register(TaxonomyEntry("repo.symbol.added",         source_system_ids={27}))
TAXONOMY.register(TaxonomyEntry("repo.symbol.removed",       source_system_ids={27}))
TAXONOMY.register(TaxonomyEntry("repo.symbol.modified",      source_system_ids={27}))
TAXONOMY.register(TaxonomyEntry("repo.snapshot.created",     source_system_ids={27}))
TAXONOMY.register(TaxonomyEntry("repo.impact.computed",      source_system_ids={27}))
TAXONOMY.register(TaxonomyEntry("repo.cycle.detected",       source_system_ids={27}))
TAXONOMY.register(TaxonomyEntry("repo.architecture.analyzed",source_system_ids={27}))
```

---

## 12. Integration Wiring Table (Wave 2)

Extends `WAVE1_ARCHITECTURE.md §4.2`:

| System | Publish Events | Subscribe To | Kernel Routing |
|--------|---------------|-------------|----------------|
| **24 Knowledge Graph** | `graph.entity.*`, `graph.relation.*`, `graph.reasoning.*`, `graph.contradiction.*` | `repo.symbol.indexed`, `memory.record.stored`, `agent.completed`, `analytics.signal.captured` | All graph writes via kernel |
| **27 Repository Cognition** | `repo.symbol.*`, `repo.snapshot.*`, `repo.impact.*`, `repo.architecture.*` | `kernel.execution.completed`, `tool.action.completed` | All AST + index ops via kernel |

---

## 13. Security Controls (Wave 2 Additions)

| Control | Implementation | Location |
|---------|---------------|---------|
| Graph write authorization | `GraphSchema.validate_provenance(source_system)` | `runtime/knowledge/schema.py` |
| Entity PII redaction | Strip personal data from `attributes` dict before commit | `runtime/knowledge/enrichment.py` |
| Snapshot access control | Snapshots scoped to originating system; cross-system access requires `ALLOW` policy | `runtime/cognition/snapshot.py` |
| Contradiction suppression | Contradictions logged but not surfaced to untrusted callers | `runtime/knowledge/reasoning.py` |
| AST sandbox | File parsing executes inside existing `runtime/execution/sandbox.py` | `runtime/cognition/ast_pipeline.py` |
| Cyclic import alerting | `repo.cycle.detected` triggers `security.violation.detected` (advisory) | `runtime/cognition/dependency_graph.py` |

---

## 14. Bootstrap Sequence (Wave 2)

Extends `WAVE1_ARCHITECTURE.md §4.4`:

```python
# After Wave 1 bootstrap completes:

# 5. Initialize System 27 — Repository Cognition Engine
cognition_engine = RepoCognitionEngine(
    repository_root=Path(os.environ["REPO_ROOT"]),
    ast_cache=ASTCache(capacity=2000),
    snapshot_policy=SnapshotPolicy(max_snapshots=30, compress_after_days=30),
    kernel_adapter=KernelAdapter(kernel, SystemId.REPOSITORY_COGNITION_ENGINE),
    mesh_adapter=MeshAdapter(TypedPublisher(SystemId.REPOSITORY_COGNITION_ENGINE, bus)),
)
await cognition_engine.initialize()

# 6. Initialize System 24 — Knowledge Graph Intelligence
graph_intelligence = KnowledgeGraphIntelligence(
    graph=KnowledgeGraph(persist_dir=Path("./graph")),
    schema=GraphSchema.default(),
    semantic_index=SemanticIndex(),
    kernel_adapter=KernelAdapter(kernel, SystemId.KNOWLEDGE_GRAPH_INTELLIGENCE),
    mesh_adapter=MeshAdapter(TypedPublisher(SystemId.KNOWLEDGE_GRAPH_INTELLIGENCE, bus)),
)
await graph_intelligence.initialize()

# 7. Wire GraphSyncBridge
bridge = GraphSyncBridge(intelligence=graph_intelligence)
for event_type in GraphSyncBridge.SUBSCRIPTIONS:
    await registry.subscribe(bridge.handle_event, event_type_pattern=event_type)

# 8. Run initial repository scan (async, non-blocking)
asyncio.create_task(cognition_engine.full_scan())
```

---

## 15. File Manifest

### New Files (Wave 2)

```
runtime/knowledge/__init__.py
runtime/knowledge/intelligence.py
runtime/knowledge/schema.py
runtime/knowledge/transaction.py
runtime/knowledge/enrichment.py
runtime/knowledge/retrieval.py
runtime/knowledge/reasoning.py
runtime/knowledge/sync.py

runtime/cognition/__init__.py
runtime/cognition/engine.py
runtime/cognition/snapshot.py
runtime/cognition/ast_pipeline.py
runtime/cognition/symbol_registry.py
runtime/cognition/dependency_graph.py
runtime/cognition/architecture_model.py
runtime/cognition/impact_engine.py
runtime/cognition/repo_knowledge_model.py
```

### Existing Files Extended (Non-Breaking)

```
runtime/interfaces.py          → add SystemId.KNOWLEDGE_GRAPH_INTELLIGENCE = 24
                                → add SystemId.REPOSITORY_COGNITION_ENGINE = 27
runtime/event_mesh/taxonomy.py → register 15 new event types (§11)
main.py                        → add Wave 2 bootstrap steps (§14)
```

### Existing Files Referenced (Not Modified)

```
runtime/memory/graph.py        → KnowledgeGraph, Entity, Relation (System 24 wraps)
runtime/memory/semantic.py     → SemanticIndex, SimilaritySearch (System 24 uses)
runtime/repository/ast_parser.py  → ASTParser (System 27 delegates to)
runtime/repository/indexer.py     → SymbolIndex (System 27 promotes to SymbolRegistry)
runtime/repository/mapper.py      → DependencyMapper (System 27 elevates)
runtime/repository/impact.py      → ImpactAnalyzer (System 27 wraps in ImpactEngine)
runtime/repository/memory_sync.py → RepositoryMemorySync (System 27 calls)
```

---

## 16. Migration Strategy

### Phase 0 — Infrastructure Readiness (Week 1)

1. Add `SystemId.KNOWLEDGE_GRAPH_INTELLIGENCE = 24` and `REPOSITORY_COGNITION_ENGINE = 27` to `runtime/interfaces.py`
2. Register 15 new event types in taxonomy (`runtime/event_mesh/taxonomy.py`)
3. Deploy `runtime/knowledge/` and `runtime/cognition/` skeletons
4. No existing code path modified — parallel deployment

### Phase 1 — Repository Cognition Active (Week 2)

1. `RepoCognitionEngine.full_scan()` runs on startup (read-only, no writes)
2. Produces first `CognitiveSnapshot` — verify entity/relation counts
3. Publish `repo.symbol.indexed` events — confirm delivery via DLQ monitoring
4. Validate AST cache hit rates ≥ 80% on second scan

### Phase 2 — Knowledge Graph Ingestion (Week 3)

1. `GraphSyncBridge` begins processing `repo.symbol.indexed` events
2. Graph entity count confirmed growing; no contradictions flagged
3. `graph.entity.committed` events appearing in `EventStore`
4. Verify `GraphTransaction` atomicity: inject one deliberate failure mid-batch

### Phase 3 — Memory Integration (Week 4)

1. Wire System 07: high-importance `MemoryRecord` → `graph.entity.proposed`
2. Wire System 03: `agent.completed` → entity extraction → `graph.entity.proposed`
3. Confirm `GraphSyncBridge.handle_event` processing rate in telemetry
4. Run first `GraphRetrieval.semantic_search()` end-to-end

### Phase 4 — Reasoning Layer (Week 5)

1. Enable `ReasoningEngine.schedule_inference()` on commit pipeline
2. First `graph.reasoning.completed` events flowing
3. Contradiction detection enabled — confirm no false positives in healthy graph
4. Wire System 18: export graph health metrics as analytics signals

### Phase 5 — Hardening (Week 6)

1. Tune `PERFORMANCE_BUDGETS` thresholds from observed telemetry
2. Enable snapshot compression for snapshots > 30 days
3. Load test with simulated 1,000-file repository change
4. Add `GET /health/knowledge` and `GET /health/cognition` endpoints
5. Review entity confidence distribution — prune `confidence < 0.4` entities

---

## 17. ADRs

### ADR-010: System 24 is the sole graph authority

*(See §2 above)*

### ADR-011: System 27 produces immutable cognitive snapshots

*(See §2 above)*

### ADR-012: Graph updates are transactional

*(See §2 above)*

### ADR-013: System 27 feeds System 24, not the reverse

*(See §2 above)*

### ADR-014: Entity confidence is first-class

**Decision:** Every `GraphEntity` carries a `confidence: float` score. AST-derived facts = 1.0. Inferred relations = 0.7–0.9. Heuristic extractions = 0.5–0.7. Retrieval filters default to `min_confidence=0.5`.

**Rationale:** Mixed provenance (AST + inference + user assertion + LLM extraction) demands explicit confidence. Prevents inferred facts from being treated as ground truth.

**Consequences:** Confidence must be propagated through relation chains. A derived relation confidence = `min(source_confidence, target_confidence) × relation_weight`.

### ADR-015: Cyclic imports are advisory, not blocking

**Decision:** Detected import cycles emit `repo.cycle.detected` but do not block indexing or graph commits.

**Rationale:** Legacy codebases often have cycles. Blocking on cycles would make System 27 unusable at onboarding. Cycles are surfaced as architectural smells for the `ArchitecturalAnalyzer`.

**Consequences:** Impact analysis must correctly handle cyclic graphs. `DependencyView.transitive_deps()` must detect cycles and halt traversal rather than looping infinitely.

### ADR-016: Graph reasoning is eventually consistent

**Decision:** `ReasoningEngine.schedule_inference()` is async and non-blocking. Inference results are committed in a background task. Callers may receive stale reasoning until inference completes.

**Rationale:** Blocking each graph commit on inference would create unacceptable latency for high-frequency indexing (thousands of symbols/minute during full scan).

**Consequences:** `GraphRetrieval.explain()` must clearly mark results with `freshness: datetime` so callers know whether they are seeing the latest inference.

---

*End of Wave 2 Architecture Document*
