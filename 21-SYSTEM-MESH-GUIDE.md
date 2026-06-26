# 21-System Mesh — Complete Guide

> **Version:** 2026.06.17  
> **Package:** `21-system-mesh`  
> **Status:** Production-Ready (63/100 audit score)  
> **Language:** Python 3.11+

---

## Table of Contents

1. [Executive Summary](#executive-summary)
2. [System Architecture](#system-architecture)
3. [The 21 Subsystems](#the-21-subsystems)
4. [Cluster Communication](#cluster-communication)
5. [Agent System](#agent-system)
6. [Skills & Routing](#skills--routing)
7. [7-Phase Pipeline](#7-phase-pipeline)
8. [Core Files Reference](#core-files-reference)
9. [Security & Compliance](#security--compliance)
10. [Design System](#design-system)
11. [API Quick Reference](#api-quick-reference)

---

## Executive Summary

The **21-System Mesh** is a production-grade, multi-agent intelligent operating system for the AMC luxury medical platform. It orchestrates AI-assisted software development within IDE environments through 21 specialized subsystems organized into 5 clusters.

### Key Metrics

| Metric | Value |
|--------|-------|
| Subsystems | 21 (in 5 clusters) |
| Sub-agents | 116+ |
| Skills | 33 (32D embeddings) |
| Total LOC | ~15,130 |
| Master Launcher | `AMC_LangChain.py` (6,012 lines) |

---

## System Architecture

### Cluster Topology

```
COGNITIVE (1,2,3,6,7)
  ↓ Events
INFRASTRUCTURE (4,5,8,10,18,19)
  ↓ Events
  ├─→ GROWTH (9,12,13,14,15,20)
  └─→ POLISH (11,16,17)
        ↓ Events
        ORCHESTRATOR (21)
```

### Communication Rules

```python
ALLOWED_CROSS_CLUSTER = {
    Cluster.COGNITIVE: {Cluster.INFRASTRUCTURE},
    Cluster.INFRASTRUCTURE: {Cluster.GROWTH, Cluster.POLISH},
    Cluster.GROWTH: {Cluster.ORCHESTRATOR},
    Cluster.POLISH: {Cluster.ORCHESTRATOR},
    Cluster.ORCHESTRATOR: set(),
}
```

---

## The 21 Subsystems

### Cognitive Cluster — AI/ML Foundation

| ID | System | Module | Purpose |
|----|--------|--------|---------|
| 1 | Secure Tool Action Wrapping | `infrastructure/safe_tools.py` | Tool guardrails, hardened sandbox |
| 2 | Dynamic Skill Registry | `runtime/orchestration/skills.py` | Intent routing, skill ranking |
| 3 | Sub-Agent Orchestration | `runtime/orchestration/` | Agent assignment, parallel execution |
| 6 | Standardized Prompt Templating | `runtime/configuration.py` | CoT/ReACT templates |
| 7 | Persistent Memory & Context | `runtime/memory/` | Task history, vector store |

### Infrastructure Cluster — Observability & Security

| ID | System | Module | Purpose |
|----|--------|--------|---------|
| 4 | Structured Operation Logging | `runtime/execution/audit.py` | Dual logs, correlation IDs |
| 5 | Validation Pipeline | `runtime/validation/pipeline.py` | typecheck→lint→build→test |
| 8 | Security & Compliance | `infrastructure/compliance.py` | PII scrubbing, GDPR/HIPAA |
| 10 | Core Web Vitals | `AMC_LangChain.py` | LCP, CLS, INP optimization |
| 18 | Analytics Intelligence | `infrastructure/analytics_intel.py` | Heatmaps, session replay |
| 19 | Deployment Intelligence | `AMC_LangChain.py` | Canary, rollback, flags |

### Growth Cluster — SEO & Conversion

| ID | System | Module | Purpose |
|----|--------|--------|---------|
| 9 | SEO Intelligence Engine | `growth/seo_engine.py` | Keyword clustering, technical SEO |
| 12 | Conversion Rate Optimization | `growth/cro_system.py` | Consultation funnel, CTA |
| 13 | Content Quality & E-E-A-T | `growth/cro_system.py` | Medical-safe copy, authority |
| 14 | Structured Data Engine | `growth/seo_engine.py` | JSON-LD, Schema.org |
| 15 | Internal Linking Optimizer | `runtime/repository/graph.py` | PageRank, orphan detection |
| 20 | Trust Signal Engine | `growth/cro_system.py` | Testimonials, review schema |

### Polish Cluster — Design & Accessibility

| ID | System | Module | Purpose |
|----|--------|--------|---------|
| 11 | UX Polish & Microinteraction | `polish/brand_consistency.py` | Hover/focus transitions |
| 16 | Brand Consistency | `polish/brand_consistency.py` | 8px grid, token enforcement |
| 17 | Accessibility Enforcement | `polish/accessibility.py` | WCAG AAA, contrast ≥7:1 |

### Orchestrator Cluster

| ID | System | Module | Purpose |
|----|--------|--------|---------|
| 21 | Final Polish Orchestrator | `main.py` | Completion certification |

---

## Cluster Communication

### Event System

```python
# Event Priority Levels
CRITICAL = 0   # Stop-the-world
HIGH = 1       # System integrity
NORMAL = 2     # Standard operations
LOW = 3        # Telemetry
BACKGROUND = 4 # Deferred

# Event Flow Example
User Request
  → System 2 (SkillRegistry)
    → System 3 (SubAgentOrchestrator)
      → System 1 (SafeToolRegistry)
        → EventBus.publish(tool.action.completed)
          → System 4 (Logging)
            → System 5 (Validation)
              → System 21 (FinalPolishOrchestrator)
                → EventBus.publish(completion.certified)
```

---

## Agent System

### Agent Categories (116+ Total)

**Primary Platform Agents (17):**
`AMC`, `Explore`, `ContentWriter`, `EngineeringAgent`, `DesignAgent`, `MedicalAgent`, `SecurityAgent`, `PerformanceAgent`, `I18nAgent`, `UIFigmaAgent`, `AntigravityOrchestrator`, `PlannerAgent`, `ResearcherAgent`, `RAGKnowledgeAgent`, `ReviewerAgent`, `MemoryAgent`, `MonitorAgent`

**SEO Sub-Agents (16):**
`KeywordStrategist`, `ContentOptimizer`, `TechnicalSEOAuditor`, `BacklinkAnalyst`, `AnswerEngineOptimizer`, `EntityGraphArchitect`, `SchemaGraphEngineer`, `MultilingualSEOOrchestrator`, `YMYLComplianceAuditor`, `TopicalAuthorityArchitect`, `InternalLinkPlanner`, `SERPFeatureTargeter`, `LocalSEOManager`, `ContentDecayMonitor`, `CompetitorIntelligenceAgent`, `LogFileAnalyst`

**Performance Sub-Agents (12):**
`CriticalRenderPathAnalyzer`, `AssetCompressor`, `LazyLoadController`, `CacheStrategyManager`, `ResourceHintOrchestrator`, `FontStrategyTuner`, `ThirdPartyFacadeBroker`, `SpeculationRulesPlanner`, `LongTaskBudgeter`, `BFCacheEligibilityAuditor`, `RUMTelemetryCorrelator`, `ViewTransitionChoreographer`

**UX Polish Sub-Agents (20):**
`MicrointeractionOptimizer`, `VisualRhythmAuditor`, `CTAInteractionDesigner`, `AccessibilityPolisher`, `MotionChoreographer`, `HapticFeedbackDesigner`, `AuditoryDesignCurator`, `GestureVocabularyArchitect`, `CognitiveAccessibilityReviewer`, `VestibularSafetyAuditor`, `CopyToneCalibrator`, `EmptyLoadingErrorChoreographer`, `TrustSignalPlacementAnalyst`, `GlassMaterialHonestyReviewer`, `LocaleFeelCalibrator`, `FocusManagementEngineer`, `KeyboardShortcutArbiter`, `LoAFInteractionCorrelator`, `CalmModeOrchestrator`, `ModeratedUsabilitySynthesist`

**Internal Linking Sub-Agents (15):**
`TopicClusterModeler`, `LinkEquityCalculator`, `AnchorTextGenerator`, `OrphanPageDetector`, `GraphTopologyAuditor`, `CannibalizationDetector`, `CorridorLateralRouter`, `AnchorDiversityMonitor`, `ClusterBudgetEnforcer`, `ConsultationPathwayAuditor`, `LinkHygieneOfficer`, `ContextualInsertionStrategist`, `YMYLAnchorComplianceReviewer`, `OrphanAdoptionPlanner`, `LinkGraphExporter`

### Agent Base Class

```python
class BaseAgent(ABC):
    @property
    @abstractmethod
    def agent_id(self) -> str: ...
    
    @property
    @abstractmethod
    def capabilities(self) -> List[AgentCapability]: ...
    
    async def execute(self, context, input_data) -> Result[AgentResult, Exception]: ...
    async def can_handle(self, task_type: str) -> bool: ...
    async def health_check(self) -> HealthStatus: ...
```

---

## Skills & Routing

### Skills Registry (33 Skills)

All skills have **32-dimensional deterministic embedding vectors**.

| Risk | Skills |
|------|--------|
| `low` | `code_analysis`, `testing`, `task_management`, `headline_generator`, `cta_optimizer`, `faq_generator` |
| `medium` | `design_system`, `seo_optimization`, `ux_polish`, `amc_performance`, `amc_design`, `amc_medical`, `cro_system`, `eeat_engine`, `structured_data_engine`, `internal_linking_optimizer`, `brand_consistency_engine`, `reputation_trust_signal`, `final_polish_orchestration` |
| `high` | `file_editing`, `terminal_execution`, `security_audit`, `database_management`, `amc_engineering`, `amc_security`, `accessibility_enforcement`, `deployment_release_intelligence`, `antigravity_orchestrator` |

### Routing Algorithm

```python
skill_score = (
    semantic_score    * 0.15 +   # 32D cosine similarity
    description_score * 0.35 +   # Text overlap
    keyword_hint      * 0.50     # Keyword matching
)
```

### Intent Mapping

| Intent | Skills | Agent |
|--------|--------|-------|
| `hero`, `headline` | `headline_generator`, `cta_optimizer` | ContentWriter |
| `patient`, `faq` | `faq_generator`, `safety_validator` | MedicalAgent |
| `performance`, `lcp` | `amc_performance`, `performance_optimization` | PerformanceAgent |
| `ui`, `glassmorphism` | `amc_design`, `design_system`, `ux_polish` | DesignAgent |
| `schema`, `json-ld` | `structured_data_engine`, `seo_optimization` | AMC |
| `auth`, `waf` | `amc_security`, `security_audit` | SecurityAgent |
| `translation`, `i18n` | `i18n_management` | I18nAgent |
| `figma`, `token` | `ui_figma_pipeline`, `amc_design` | UIFigmaAgent |

---

## 7-Phase Pipeline

| Phase | Name | Systems | Action |
|-------|------|---------|--------|
| 1 | **Analyze** | 7 | Check memory; read architecture, roadmap, NEXT_STEPS |
| 2 | **Prune** | 1 | Remove unused imports, dead functions, orphaned files |
| 3 | **Upgrade** | 9, 10 | Check SEO/Perf impact; verify dependency compatibility |
| 4 | **Optimize** | 10 | O(n) efficiency; profile render path; CWV compliance |
| 5 | **Validate** | 5 | `npm run typecheck && lint && build && test` |
| 6 | **Polish** | 11, 16, 17 | UX Polish, Brand Consistency (8px grid), WCAG AAA |
| 7 | **Growth** | 14, 15 | Inject Schema.org; optimize internal links; verify E-E-A-T |

### UI Completion Gate (Phase 6)

```
┌─────────────────────────────────────────────────┐
│ UI COMPLETION GATE                              │
├─────────────────────────────────────────────────┤
│ System 16 (8px Spacing):   [PASS / FAIL]        │
│ System 17 (WCAG AAA):      [PASS / FAIL]        │
│ Gate Result: [PASS → complete | FAIL → blocked] │
└─────────────────────────────────────────────────┘
```

---

## Core Files Reference

### Entry Points

| File | Lines | Purpose |
|------|-------|---------|
| `AMC_LangChain.py` | 6,012 | Master launcher — all 21 subsystems |
| `main.py` | 523 | System 21 — FinalPolishOrchestrator |

### Runtime Layer (~15,130 LOC)

| Directory | LOC | Purpose |
|-----------|-----|---------|
| `runtime/orchestration/` | 2,081 | Agent routing, skill registry |
| `runtime/validation/` | 2,229 | Pipeline, security, compliance |
| `runtime/execution/` | 2,281 | Execution engine, sandbox |
| `runtime/memory/` | 1,765 | Vector store, knowledge graph |
| `runtime/agents/` | 2,500+ | BaseAgent, 16+ agent files |

### Core Contracts

| File | Lines | Purpose |
|------|-------|---------|
| `runtime/interfaces.py` | 790 | `Subsystem`, `Result`, `EventBus` protocols |
| `runtime/dependency_graph.py` | 697 | Cycle detection, Mermaid export |
| `runtime/events.py` | 452 | `AsyncEventBus`, `ClusterIsolatedEventBus` |

### Cluster Implementations

| File | Size | Purpose |
|------|------|---------|
| `infrastructure/safe_tools.py` | 185 lines | System 1 — tool safety |
| `infrastructure/compliance.py` | 356 lines | System 8 — PII/secrets |
| `polish/brand_consistency.py` | 41KB | System 16 — 8px grid |
| `polish/accessibility.py` | 9KB | System 17 — WCAG AAA |
| `growth/seo_engine.py` | 41KB | Systems 9, 14, 15 |
| `growth/cro_system.py` | 3,979 lines | Systems 12, 13, 20 |

---

## Security & Compliance

### ComplianceGuard

**PII Patterns:** Email, phone, SSN, credit card, PESEL, DOB, medical records, IP addresses

**Secret Patterns:** API keys, AWS keys, GitHub tokens, OpenAI keys, Bearer tokens, DB URLs

**Dangerous Commands (Blocked):**
- `rm -rf`, `sudo`, `curl | sh`, `eval`, `mkfs`
- Fork bombs, direct disk writes

### Compliance Tiers

| Tier | Vectorstore | Scrubbing | Network Commands |
|------|-------------|-----------|------------------|
| STANDARD | ✅ | ❌ | npm, git status, etc. |
| GDPR | ❌ | ✅ | Restricted npm, git |
| HIPAA | ❌ | ✅ | npm run, git only |

---

## Design System

### AMC Glassmorphism Palette

| Token | Value | Usage |
|-------|-------|-------|
| `brand-plum-deep` | `#775262` | Primary brand |
| `brand-champagne` | `#CEA378` | Gold accent |
| `surface-warm-1` | `#FFFDFA` | Primary background |
| `border-glass` | `rgba(206,163,120,0.18)` | Glass borders |

### GlassPanel Layers (L0–L5)

| Layer | CSS |
|-------|-----|
| L0 | `blur-2xl`, ambient gradient |
| L1 | glow gradient |
| L2 | `linear-gradient(135deg, rgba(255,255,255,0.5)...)` |
| L3 | `backdrop-blur-[24px] saturate-[1.45] brightness-[1.01]` |
| L4 | `bg-gradient-to-br from-white/45 via-white/30 to-white/40` |
| L5 | `ellipse at 30% 0%` + `ellipse at 70% 100%` |

### Spacing Grid

- **Base:** 4px — all spacing must be multiples
- **Preferred:** 8px multiples (`p-4`, `p-6`, `p-8`, `gap-4`)
- **Panel radius:** `2rem` (`rounded-[2rem]`)

---

## API Quick Reference

### Subsystem Interface

```python
class Subsystem(ABC):
    @property
    @abstractmethod
    def system_id(self) -> SystemId: ...

    @property
    @abstractmethod
    def cluster(self) -> Cluster: ...

    @abstractmethod
    async def initialize(self, config) -> Result[None, Exception]: ...

    @abstractmethod
    async def execute(self, context, input_data) 
                     -> Result[Dict[str, Any], Exception]: ...

    @abstractmethod
    async def shutdown(self) -> Result[None, Exception]: ...
```

### Result Type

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

### System 21 Usage

```python
from main import FinalPolishOrchestrator, TaskType

orchestrator = FinalPolishOrchestrator(workspace_root="/path")
await orchestrator.initialize({})

ok, diagnostic = await orchestrator.validate_completion(
    task_type=TaskType.UI_COMPONENT,
    code_delta=source_code,
    system_artifacts={
        14: {"status": "passed", "detail": "Schema generated"},
        16: {"status": "passed", "detail": "8px grid valid"},
        17: {"status": "passed", "detail": "WCAG AAA passed"},
    }
)

print(diagnostic.to_log_block())
```

### Validation Commands

```bash
# Check for circular dependencies
python -c "
from runtime.dependency_graph import SystemDependencyGraph
graph = SystemDependencyGraph()
assert len(graph.detect_circular()) == 0
print('✅ No circular dependencies')
"

# Generate Mermaid diagram
python -c "
from runtime.dependency_graph import SystemDependencyGraph
print(SystemDependencyGraph().to_mermaid())
"

# Validate skill mappings
python skills/validate-skill-system-map.mjs
```

---

## Index

### Subsystem Index

| ID | Name | Cluster | Status |
|----|------|---------|--------|
| 1 | Secure Tool Action Wrapping | Cognitive | ✅ Full |
| 2 | Dynamic Skill Registry | Cognitive | ✅ Full |
| 3 | Sub-Agent Orchestration | Cognitive | ✅ Full |
| 4 | Structured Operation Logging | Infrastructure | ✅ Full |
| 5 | Validation Pipeline | Infrastructure | ✅ Full |
| 6 | Standardized Prompt Templating | Cognitive | 🟡 Partial |
| 7 | Persistent Memory & Context | Cognitive | ✅ Full |
| 8 | Security & Compliance | Infrastructure | ✅ Full |
| 9 | SEO Intelligence | Growth | 📋 Doc only |
| 10 | Core Web Vitals | Infrastructure | 📋 Doc only |
| 11 | UX Polish & Microinteraction | Polish | 📋 Doc only |
| 12 | Conversion Rate Optimization | Growth | 📋 Doc only |
| 13 | Content Quality & E-E-A-T | Growth | 🟡 Partial |
| 14 | Structured Data Engine | Growth | 📋 Doc only |
| 15 | Internal Linking Optimizer | Growth | 🟡 Partial |
| 16 | Brand Consistency | Polish | 🟡 Partial |
| 17 | Accessibility Enforcement | Polish | ✅ Full |
| 18 | Analytics Intelligence | Infrastructure | ✅ Full |
| 19 | Deployment Intelligence | Infrastructure | 📋 Doc only |
| 20 | Trust Signal Engine | Growth | ✅ Full |
| 21 | Final Polish Orchestrator | Orchestrator | ✅ Full |

**Legend:** ✅ Full · 🟡 Partial · 📋 Documentation only

### File Index by Category

**Core Runtime:**
- `runtime/interfaces.py` — Core contracts
- `runtime/dependency_graph.py` — Dependency validation
- `runtime/events.py` — Event bus implementation
- `runtime/configuration.py` — Hierarchical config

**Agents:**
- `runtime/agents/base.py` — BaseAgent class
- `runtime/agents/registry.py` — Auto-discovery registry
- `runtime/agents/core/` — Core agents
- `runtime/agents/specialists/` — Specialist agents
- `runtime/agents/subagents/` — Sub-agents

**Skills:**
- `skills/skills.json` — 33 skill definitions
- `skills/skill-to-system-map.json` — System mappings
- `skills/allowed_commands.json` — Command allowlist

**Cluster Implementations:**
- `infrastructure/safe_tools.py` — System 1
- `infrastructure/compliance.py` — System 8
- `infrastructure/analytics_intel.py` — System 18
- `polish/brand_consistency.py` — Systems 11, 16
- `polish/accessibility.py` — System 17
- `growth/seo_engine.py` — Systems 9, 14, 15
- `growth/cro_system.py` — Systems 12, 13, 20

**Documentation:**
- `ECC-AMC-MASTER-DOCS.md` — Primary reference
- `MESH_INDEX.md` — System index
- `ARCHITECTURE.md` — Foundational architecture
- `ORCHESTRATION_ARCHITECTURE.md` — Agent orchestration
- `SECURITY_VALIDATION.md` — Security review
- `DESIGN.md` — Visual token registry

---

*End of Document — 21-System Mesh Complete Guide v2026.06.17*
