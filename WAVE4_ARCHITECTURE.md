# Wave 4 — Durable Workflow Engine (28) & Complete System Integration

> **Version:** 2026.06.16-wave4  
> **Status:** Implementation-Ready  
> **Author:** Chief Systems Integration Architect  
> **Scope:** System 28 + full 01–28 integration. This document is the capstone specification for the Autonomous Agent OS.

---

## 1. Executive Summary

Wave 4 transforms the Mesh from 28 cooperating systems into a single **Autonomous Agent Operating System**. Two objectives are achieved simultaneously:

1. **System 28 — Durable Workflow Engine** — adds fault-tolerant, checkpointed, human-gate-aware long-running workflow orchestration as the top-level execution harness
2. **Complete cross-system integration** — every system is wired, validated for no isolation, no dead paths, no duplicate responsibilities, and no bypassed controls

**The Mesh after Wave 4:**

```
GOAL IN
  │
  ▼ System 21 accepts goal
  ▼ System 28 creates durable workflow
  ▼ System 26 selects model
  ▼ System 03 plans + routes agents
  ▼ System 22 executes via kernel
  ▼ System 05 validates outputs
  ▼ System 07 stores memory
  ▼ System 24 enriches knowledge graph
  ▼ System 18 captures analytics
  ▼ System 25 learns from outcome
  ▼ System 28 checkpoints + closes workflow
GOAL OUT — platform permanently improved
```

---

## 2. Foundational Design Decisions

### ADR-025: System 28 is the outer execution harness, not a replacement for System 03

**Decision:** `DurableWorkflowEngine` (System 28) wraps the full execution of a goal, managing durability, checkpoints, and human gates. System 03 (`Sub-Agent Orchestration Engine`) continues to own task decomposition, DAG planning, and agent routing within a workflow step.

**Rationale:** System 03 is already production-ready (2,081 LOC, fully implemented). Duplication is the highest-cost architectural error. System 28 adds what System 03 cannot provide: cross-session persistence, step-level rollback, and human approval integration.

**Consequences:** A workflow step is a `WorkflowStep` owned by System 28. Inside each step, System 03's `ParallelScheduler` runs. System 28 sees steps as atomic units; System 03 sees subtasks within a step.

### ADR-026: Checkpoints are stored in the EventStore

**Decision:** Workflow checkpoints are serialized and appended to the `EventStore` (System 23) as `workflow.checkpoint.created` events. Recovery replays from the last checkpoint position.

**Rationale:** Re-uses the existing durable, position-keyed store rather than adding a second persistence layer. EventStore already supports cursor-based reads needed for recovery replay.

**Consequences:** `EventStore` must be backed by durable storage (not in-memory) in production. This is a prerequisite documented in Wave 1 ADR-007 Phase 5.

### ADR-027: Human approval gates are workflow-native

**Decision:** `HumanApprovalGate` is a first-class `WorkflowStep` type. When the engine reaches one, it serializes state to a checkpoint, emits `workflow.approval.requested`, and suspends. On `workflow.approval.granted` the workflow resumes from checkpoint.

**Rationale:** Human-in-the-loop is not an exception path — in a medical platform it is a primary control. Embedding it in the workflow model ensures it is never accidentally bypassed.

**Consequences:** Workflow `timeout` must account for human approval time. Default human gate timeout: 48 hours. Expired gates escalate via `workflow.approval.expired`.

### ADR-028: Every workflow completion must close the Observe→Deploy loop

**Decision:** The final step of every `DurableWorkflow` is `WorkflowCloseStep`, which is non-optional and non-skippable. It: (a) emits telemetry, (b) writes to memory, (c) proposes graph entities, (d) emits learning signals.

**Rationale:** The core invariant of Wave 4 — "every completed workflow must contribute to platform improvement" — must be structurally enforced, not left to individual system implementations.

**Consequences:** Workflows that terminate via rollback or timeout still execute a `WorkflowCloseStep` in degraded mode (partial telemetry, failure signal).

---

## 3. Output 1 — Complete Wiring Matrix

All 28 systems. Every row shows what a system publishes, what it subscribes to, and which systems it directly calls or is called by.

```
┌────┬───────────────────────────────────┬────────────────────────────────────┬───────────────────────────────────┐
│ ID │ System                            │ Publishes                          │ Subscribes To                     │
├────┼───────────────────────────────────┼────────────────────────────────────┼───────────────────────────────────┤
│ 01 │ Secure Tool Action Wrapping       │ tool.action.*                      │ — (called directly by Sys 22)     │
│ 02 │ Dynamic Skill Registry            │ skill.registered, skill.selected   │ agent.assigned                    │
│ 03 │ Sub-Agent Orchestration Engine    │ agent.assigned/completed/failed    │ skill.selected, router.decision.*  │
│ 04 │ Structured Operation Logging      │ operation.logged                   │ kernel.execution.*                │
│ 05 │ Validation Pipeline               │ validation.gate.*                  │ tool.action.completed             │
│ 06 │ Standardized Prompt Templating    │ prompt.template.rendered           │ skill.selected                    │
│ 07 │ Persistent Memory Context         │ memory.record.stored               │ orchestration.completed           │
│ 08 │ Security & Compliance             │ security.violation.*, compliance.* │ tool.action.*, kernel.policy.*    │
│ 09 │ SEO Intelligence Engine           │ seo.analysis.completed             │ validation.gate.passed            │
│ 10 │ Core Web Vitals Optimizer         │ performance.*                      │ orchestration.started             │
│ 11 │ UX Polish Engine                  │ ux.polish.applied                  │ brand.check.completed             │
│ 12 │ CRO System                        │ cro.*                              │ seo.analysis.completed            │
│ 13 │ Content Quality E-E-A-T           │ content.optimized                  │ seo.analysis.completed            │
│ 14 │ Structured Data Engine            │ structured.data.generated          │ content.optimized                 │
│ 15 │ Internal Linking Graph Optimizer  │ internal.link.updated              │ seo.analysis.completed            │
│ 16 │ Visual Brand Consistency          │ brand.check.completed              │ ux.polish.applied                 │
│ 17 │ Accessibility Enforcement         │ accessibility.audit.completed      │ brand.check.completed             │
│ 18 │ Analytics & Feedback              │ analytics.*                        │ orchestration.completed           │
│ 19 │ Deployment & Release              │ deployment.*                       │ completion.certified              │
│ 20 │ Reputation & Trust Signals        │ trust.*                            │ content.optimized                 │
│ 21 │ Final Orchestrator                │ orchestration.*, completion.*      │ ALL clusters                      │
│ 22 │ Runtime Kernel                    │ kernel.execution.*, kernel.quota.* │ — (called directly)               │
│ 23 │ Event Intelligence Mesh           │ mesh.*                             │ — (infrastructure; all use it)    │
│ 24 │ Knowledge Graph Intelligence      │ graph.*                            │ repo.symbol.*, memory.record.*    │
│ 25 │ Self-Evolution Engine             │ evolution.*                        │ analytics.*, validation.gate.*    │
│    │                                   │                                    │ agent.completed/failed, memory.*  │
│    │                                   │                                    │ graph.reasoning.*, router.*       │
│ 26 │ Model Intelligence Router         │ router.*                           │ agent.assigned, kernel.execution.*│
│    │                                   │                                    │ evolution.routing.weights.*       │
│ 27 │ Repository Cognition Engine       │ repo.*                             │ kernel.execution.completed        │
│ 28 │ Durable Workflow Engine           │ workflow.*                         │ ALL (supervisor role)             │
└────┴───────────────────────────────────┴────────────────────────────────────┴───────────────────────────────────┘
```

### Direct Call Graph (synchronous / within-request)

```
Sys 21 (Goal entry)
  └─► Sys 28 (create workflow)
        └─► Sys 26 (classify task + select model)
              └─► Sys 03 (decompose + route)
                    ├─► Sys 02 (skill lookup)
                    ├─► Sys 06 (prompt template)
                    └─► Sys 22 (execute via kernel)
                          ├─► Sys 01 (tool wrapping)
                          ├─► Sys 04 (audit logging)
                          └─► Sys 08 (security check)
```

---

## 4. Output 2 — Dependency Graph

### 4.1 Cluster Dependency Topology (Wave 4)

```
┌──────────────────────────────────────────────────────────────────────────────────┐
│                            AUTONOMOUS AGENT OS                                   │
│                                                                                  │
│  ┌─────────────────────────────────────────────────────────────────────────────┐ │
│  │                    DURABLE WORKFLOW LAYER (System 28)                       │ │
│  │          Goal reception · Checkpoint · Human gates · Close loop             │ │
│  └────────────────────────────────┬────────────────────────────────────────────┘ │
│                                   │ governs all                                  │
│  ┌──────────────┐  ┌──────────────▼──────────────┐  ┌──────────────────────────┐ │
│  │ INTELLIGENCE │  │     ORCHESTRATION LAYER      │  │    EVOLUTION LAYER       │ │
│  │   LAYER      │  │  Sys 21 · Sys 03 · Sys 26    │  │  Sys 25 · Sys 18         │ │
│  │  Sys 24 · 27 │  └──────────────┬───────────────┘  └──────────┬───────────────┘ │
│  └──────┬───────┘                 │                              │               │
│         │                         ▼                              │               │
│  ┌──────▼─────────────────────────────────────────────────────┐  │               │
│  │                   EXECUTION SUBSTRATE                       │  │               │
│  │            Sys 22 (Kernel) · Sys 23 (Event Mesh)            │◄─┘               │
│  └──────────────────────────────┬──────────────────────────────┘                 │
│                                 │                                                │
│  ┌──────────────────────────────▼───────────────────────────────────────────────┐ │
│  │                       COGNITIVE CLUSTER                                      │ │
│  │   Sys 01 · 02 · 03 · 06 · 07                                                 │ │
│  └──────────────────────────────────────────────────────────────────────────────┘ │
│                                 │                                                │
│  ┌──────────────────────────────▼───────────────────────────────────────────────┐ │
│  │                    INFRASTRUCTURE CLUSTER                                    │ │
│  │   Sys 04 · 05 · 08 · 10 · 18 · 19                                            │ │
│  └──────────────────────────────────────────────────────────────────────────────┘ │
│                                 │                                                │
│  ┌───────────────────────┬──────▼───────────────────────────────────────────────┐ │
│  │   GROWTH CLUSTER      │         POLISH CLUSTER                               │ │
│  │   Sys 09·12·13·14·15·20│        Sys 11·16·17                                  │ │
│  └───────────────────────┴──────────────────────────────────────────────────────┘ │
└──────────────────────────────────────────────────────────────────────────────────┘
```

### 4.2 Critical Path — Goal to Completion

```
Goal → Sys28 → Sys21 → Sys26 → Sys03 → Sys22 → Sys05 → Sys07 → Sys24 → Sys25 → Sys28.close
  │                                │                                              │
  │                            Sys01,04,08                                        │
  │                            (per tool call)                                    │
  └──────────────────────────────────────────────────────────────────────────────┘
  Post-completion (async):
  Sys18 (analytics) · Sys09-20 (cluster-specific outputs) · Sys27 (repo index update)
```

### 4.3 No-Isolation Verification

Every system has ≥1 subscription or ≥1 direct caller:

| System | Entry Point Verified |
|--------|---------------------|
| 01 | Called by Sys 22 kernel gate |
| 02 | Subscribed by Sys 03; called by Sys 03 router |
| 03 | Called by Sys 28 step execution |
| 04 | Subscribes `kernel.execution.*` |
| 05 | Subscribes `tool.action.completed`; called by Sys 03 |
| 06 | Subscribes `skill.selected`; called by Sys 03 |
| 07 | Subscribes `orchestration.completed` |
| 08 | Subscribes `tool.action.*` |
| 09 | Subscribes `validation.gate.passed` |
| 10 | Subscribes `orchestration.started` |
| 11 | Subscribes `brand.check.completed` |
| 12 | Subscribes `seo.analysis.completed` |
| 13 | Subscribes `seo.analysis.completed` |
| 14 | Subscribes `content.optimized` |
| 15 | Subscribes `seo.analysis.completed` |
| 16 | Subscribes `ux.polish.applied` |
| 17 | Subscribes `brand.check.completed` |
| 18 | Subscribes `orchestration.completed` |
| 19 | Subscribes `completion.certified` |
| 20 | Subscribes `content.optimized` |
| 21 | Subscribed to ALL cluster completion events; called by Sys 28 |
| 22 | Called by Sys 28 / Sys 03 for every execution |
| 23 | Used by all 28 systems for publish/subscribe |
| 24 | Subscribes `repo.symbol.*`, `memory.record.*` |
| 25 | Subscribes `analytics.*`, `agent.completed`, `validation.gate.*` |
| 26 | Called by Sys 28 before each workflow step |
| 27 | Subscribes `kernel.execution.completed` |
| 28 | Entry point; subscribes `workflow.approval.granted`, `workflow.*` |

**Result: zero isolated systems.**

---

## 5. Output 3 — Integration Architecture

### 5.1 System 28 Module Map

```
runtime/workflow/
├── __init__.py               # Public API
├── engine.py                 # DurableWorkflowEngine — top-level harness
├── model.py                  # WorkflowDefinition, WorkflowStep, StepType
├── checkpoint.py             # CheckpointManager — serialize/restore via EventStore
├── gate.py                   # HumanApprovalGate — suspension + resume protocol
├── executor.py               # StepExecutor — routes step type to handler
├── recovery.py               # WorkflowRecovery — failure detection + replay
├── close.py                  # WorkflowCloseStep — mandatory telemetry/memory/graph close
└── registry.py               # WorkflowRegistry — named workflow templates
```

### 5.2 Workflow Data Model

```python
class StepType(str, Enum):
    GOAL_INTAKE      = "goal_intake"       # Parse and validate incoming goal
    MODEL_SELECT     = "model_select"      # System 26: classify + route model
    AGENT_DISPATCH   = "agent_dispatch"    # System 03: decompose + execute
    VALIDATE         = "validate"          # System 05: run validation gates
    HUMAN_GATE       = "human_gate"        # Suspend + await human approval
    MEMORY_WRITE     = "memory_write"      # System 07: persist knowledge
    GRAPH_UPDATE     = "graph_update"      # System 24: commit entities
    DEPLOY           = "deploy"            # System 19: release action
    CLOSE            = "close"             # Mandatory telemetry/signal close

class WorkflowStep:
    step_id: str
    step_type: StepType
    name: str
    depends_on: List[str]        # step_ids that must complete first
    input_mapping: Dict[str, str]  # maps prior step outputs → this step inputs
    timeout_seconds: int
    max_retries: int             # 0 = no retry
    retry_backoff: BackoffStrategy
    on_failure: FailureAction    # RETRY | ROLLBACK_TO | ABORT | ESCALATE
    rollback_to_step: Optional[str]
    requires_approval: bool      # True → becomes HumanApprovalGate
    approval_timeout_hours: int  # Default: 48

@dataclass
class WorkflowDefinition:
    workflow_id: str
    name: str
    description: str
    version: int
    steps: List[WorkflowStep]
    global_timeout_hours: int    # Default: 72
    checkpoint_every_n_steps: int  # Default: 1 (checkpoint after every step)
    owner_system: int            # SystemId of initiator
    tags: Set[str]
```

### 5.3 Workflow Instance State Machine

```
CREATED ──► RUNNING ──► SUSPENDED (human gate)
   │            │              │
   │            │              └──► RUNNING (on approval.granted)
   │            │              └──► TIMED_OUT (on approval.expired)
   │            │
   │            ├──► CHECKPOINT_SAVED
   │            │
   │            ├──► ROLLING_BACK ──► ROLLED_BACK
   │            │
   │            └──► CLOSING ──► COMPLETED
   │                                   │
   └───────────────────────────────────┘ (terminal)
              FAILED (non-recoverable)
              CANCELLED (operator)
```

### 5.4 Cross-System Integration Adapter Registry

Every system exposes a `SystemAdapter` to System 28's `StepExecutor`:

```python
STEP_EXECUTOR_REGISTRY: Dict[StepType, SystemAdapter] = {
    StepType.GOAL_INTAKE:    GoalIntakeAdapter(sys21),    # System 21
    StepType.MODEL_SELECT:   ModelSelectAdapter(sys26),   # System 26
    StepType.AGENT_DISPATCH: AgentDispatchAdapter(sys03), # System 03
    StepType.VALIDATE:       ValidationAdapter(sys05),    # System 05
    StepType.HUMAN_GATE:     HumanGateAdapter(gate),      # System 28 internal
    StepType.MEMORY_WRITE:   MemoryAdapter(sys07),        # System 07
    StepType.GRAPH_UPDATE:   GraphAdapter(sys24),         # System 24
    StepType.DEPLOY:         DeployAdapter(sys19),        # System 19
    StepType.CLOSE:          CloseAdapter(close_engine),  # System 28 internal
}
```

---

## 6. Output 4 — Event Flow Architecture

### 6.1 Complete Event Flow: Goal → Completion

```
[EXTERNAL] Goal submitted
        │
        ▼
[Sys 28] workflow.created
        │
        ▼
[Sys 21] orchestration.started              ◄── Sys 10 subscribes (perf budget)
        │
        ▼
[Sys 26] router.decision.made               ◄── Sys 03 subscribes (model context)
        │
        ▼
[Sys 03] agent.assigned                     ◄── Sys 02 subscribes (skill lookup)
        │                                   ◄── Sys 06 subscribes (prompt template)
        ▼
[Sys 22] kernel.execution.started
        │
        ├──► [Sys 01] tool.action.started
        │        │
        │        └──► [Sys 08] security check inline
        │
        ├──► [Sys 04] operation.logged
        │
        └──► kernel.execution.completed
                │
                ├──► [Sys 05] validation.gate.passed/failed
                │        │
                │        ├──► [Sys 25] signal: validation.gate.* (learning)
                │        │
                │        └──► [Sys 09] seo.analysis.completed
                │                  ├──► [Sys 12] cro.*
                │                  ├──► [Sys 13] content.optimized
                │                  │        ├──► [Sys 14] structured.data.generated
                │                  │        ├──► [Sys 20] trust.*
                │                  │        └──► [Sys 16] brand.check.completed
                │                  │                  ├──► [Sys 11] ux.polish.applied
                │                  │                  └──► [Sys 17] accessibility.audit.completed
                │                  └──► [Sys 15] internal.link.updated
                │
                └──► [Sys 27] repo.snapshot.created (if code changed)
                         └──► [Sys 24] graph.entity.proposed
        │
        ▼
[Sys 03] agent.completed
        │
        ▼
[Sys 21] orchestration.completed / completion.certified
        │
        ├──► [Sys 07] memory.record.stored
        │        └──► [Sys 24] graph.entity.proposed (promotion)
        │
        ├──► [Sys 18] analytics.*
        │        └──► [Sys 25] evolution.signal.received
        │
        └──► [Sys 19] deployment.* (if release action)
        │
        ▼
[Sys 28] workflow.step.completed → workflow.checkpoint.created
        │
        ▼
[Sys 28] WorkflowCloseStep
        ├── telemetry emitted
        ├── memory written (Sys 07)
        ├── graph updated (Sys 24)
        └── learning signal (Sys 25)
        │
        ▼
[Sys 28] workflow.completed
```

### 6.2 Failure Event Flow

```
[Sys 22] kernel.execution.failed
        │
        ├──► [Sys 08] security.violation.detected (if policy related)
        │
        ├──► [Sys 04] operation.logged (error level)
        │
        └──► [Sys 28] workflow.step.failed
                │
                ├── on_failure=RETRY    → workflow.step.retrying (with backoff)
                │
                ├── on_failure=ROLLBACK → workflow.rolling_back
                │                        → per-step compensating actions
                │                        → workflow.rolled_back
                │                        → WorkflowCloseStep (degraded)
                │
                ├── on_failure=ESCALATE → workflow.approval.requested
                │                        (human gate inserted dynamically)
                │
                └── on_failure=ABORT   → workflow.failed
                                         → WorkflowCloseStep (failure telemetry)
```

### 6.3 Dead Letter Queue Integration

Events that fail all handlers land in DLQ (System 23). System 28 subscribes to `mesh.dlq.event_added` and:

1. If event.correlation_id matches an active workflow → escalate to `ESCALATE` failure path
2. If event is `workflow.*` type → immediate operator alert
3. All DLQ entries for workflow events → stored in checkpoint for post-mortem

---

## 7. Output 5 — Autonomous Loop Design

### 7.1 The Observe→Deploy Loop

```
┌──────────────────────────────────────────────────────────────────────────┐
│                    AUTONOMOUS OPERATING LOOP                              │
│                                                                          │
│    ┌─────────┐                                                           │
│    │ OBSERVE │  Sys 18 (analytics) + Sys 27 (repo) + Sys 22 (kernel)    │
│    └────┬────┘                                                           │
│         │ signal streams                                                 │
│         ▼                                                                │
│    ┌─────────┐                                                           │
│    │ ANALYZE │  Sys 25 (evolution) + Sys 24 (graph reasoning)           │
│    └────┬────┘                                                           │
│         │ patterns, anomalies, recommendations                          │
│         ▼                                                                │
│    ┌─────────┐                                                           │
│    │  LEARN  │  Sys 25 AgentRanker + SkillOptimizer + Sys 26 profiles   │
│    └────┬────┘                                                           │
│         │ updated routing weights, model preferences, skill versions    │
│         ▼                                                                │
│    ┌─────────┐                                                           │
│    │  ADAPT  │  Sys 25 EvolutionAction → Sys 03 routing update          │
│    └────┬────┘  Sys 26 ModelCapabilityProfile update                    │
│         │ adaptation plan                                                │
│         ▼                                                                │
│    ┌──────────┐                                                          │
│    │ VALIDATE │  Sys 05 gates + Sys 08 compliance check                 │
│    └────┬─────┘                                                          │
│         │ validated change (or human gate if requires_approval)         │
│         ▼                                                                │
│    ┌────────┐                                                            │
│    │ DEPLOY │  Sys 19 (release) + Sys 28 (durable workflow)             │
│    └────┬───┘                                                            │
│         │ deployed change                                                │
│         ▼                                                                │
│    ┌─────────┐                                                           │
│    │ MEASURE │  Sys 18 captures outcome metrics                         │
│    └────┬────┘  Sys 22 kernel telemetry                                 │
│         │ measurement                                                    │
│         └─────────────────────────────────────────────────► OBSERVE     │
└──────────────────────────────────────────────────────────────────────────┘
```

### 7.2 Loop Timing Budget

| Phase | System(s) | Target Latency | Frequency |
|-------|-----------|---------------|-----------|
| Observe | 18, 22, 27 | Continuous | Per-event |
| Analyze | 25, 24 | < 60s | Every 5 min |
| Learn | 25, 26 | < 5 min | Hourly |
| Adapt | 25 → 03, 26 | < 30s | Per action |
| Validate | 05, 08 | < 10s | Per action |
| Deploy | 19, 28 | < 2 min | Per release |
| Measure | 18, 22 | Continuous | Per-event |

**Total loop latency (non-human gate path): < 10 minutes per full cycle**

### 7.3 Loop Invariants

These must hold after every loop iteration:

```python
LOOP_INVARIANTS = [
    # 1. Platform must not regress
    Invariant("quality_floor",
        assertion=lambda kpi: kpi.p10_quality_score >= QUALITY_FLOOR,
        on_violation=TriggerHumanGate(reason="quality regression"),
    ),

    # 2. Cost must not spike
    Invariant("cost_ceiling",
        assertion=lambda kpi: kpi.cost_per_task_usd <= COST_CEILING,
        on_violation=EvolutionAction(QUARANTINE_AGENT, requires_human_approval=True),
    ),

    # 3. No security regression
    Invariant("security_baseline",
        assertion=lambda: compliance_report.passing_rate >= 1.0,
        on_violation=HaltLoop(reason="compliance failure"),
    ),

    # 4. Feedback loops remain healthy
    Invariant("feedback_loop_health",
        assertion=lambda report: report.is_healthy,
        on_violation=TriggerAlert(channel="pagerduty"),
    ),
]
```

### 7.4 Goal Intake Protocol

How the Mesh accepts a new goal and begins autonomous execution:

```python
class GoalIntakeProtocol:
    """Canonical protocol for submitting a goal to the Mesh."""

    async def submit(self, goal: Goal) -> WorkflowHandle:
        # 1. Validate goal schema
        validated = GoalValidator.validate(goal)

        # 2. Classify complexity + required systems
        classification = await sys26.classifier.classify_goal(validated)

        # 3. Select workflow template
        template = WorkflowRegistry.select(classification)

        # 4. Instantiate durable workflow
        workflow = await sys28.create_workflow(
            definition=template.instantiate(goal=validated),
            owner=goal.submitted_by,
            correlation_id=goal.goal_id,
        )

        # 5. Emit goal accepted event
        await mesh.emit("workflow.created", correlation_id=goal.goal_id, payload={
            "workflow_id": workflow.workflow_id,
            "classification": classification,
            "estimated_steps": len(template.steps),
        })

        return WorkflowHandle(workflow_id=workflow.workflow_id)
```

---

## 8. Output 6 — Workflow Architecture (System 28)

### 8.1 Checkpoint Protocol

```
AFTER EACH STEP COMPLETION:
        │
        ▼
[1] Serialize workflow state
        WorkflowCheckpoint {
          workflow_id, step_completed, step_index,
          accumulated_outputs: Dict[step_id, StepOutput],
          global_context: Dict[str, Any],
          timestamp, checksum: SHA-256
        }
        │
        ▼
[2] Append to EventStore
        EventStore.append(StoredEvent(
          event_type="workflow.checkpoint.created",
          payload=checkpoint.to_dict(),
          correlation_id=workflow_id,
        ))
        │
        ▼
[3] Confirm write
        position = EventStore.last_position(workflow_id)
        checkpoint.store_position = position
        │
        ▼
[4] Emit workflow.checkpoint.created
        (System 18 records as analytics signal)
```

### 8.2 Recovery Protocol

```
TRIGGER: workflow.engine.restart OR workflow.step.failed (RETRY path)
        │
        ▼
[1] Query EventStore for last checkpoint
        cursor = EventCursor(
          event_type_filter="workflow.checkpoint.created",
          correlation_id=workflow_id,
          limit=1,
          sort=DESCENDING,
        )
        checkpoint = EventStore.read_from(cursor).events[0]
        │
        ▼
[2] Validate checkpoint integrity
        assert sha256(checkpoint.payload) == checkpoint.checksum
        │
        ▼
[3] Restore workflow state
        workflow.restore_from_checkpoint(checkpoint)
        workflow.state = WorkflowState.RUNNING
        │
        ▼
[4] Identify resume step
        resume_index = checkpoint.step_index + 1
        │
        ▼
[5] Re-execute from resume_index
        (steps before resume_index: outputs restored from checkpoint)
        │
        ▼
[6] Emit workflow.resumed event
```

### 8.3 Retry & Backoff

```python
class BackoffStrategy(str, Enum):
    IMMEDIATE  = "immediate"   # Retry at once (only for transient errors)
    LINEAR     = "linear"      # Wait N * attempt_number seconds
    EXPONENTIAL = "exponential"# Wait 2^attempt seconds, cap at max_backoff
    JITTER     = "jitter"      # Exponential with random jitter (default)

@dataclass
class RetryPolicy:
    max_attempts: int          # Default: 3
    backoff: BackoffStrategy   # Default: JITTER
    initial_wait_seconds: int  # Default: 5
    max_backoff_seconds: int   # Default: 300 (5 min)
    retryable_errors: Set[str] # Error codes eligible for retry
    # Non-retryable: PermissionError, SchemaViolation, SecurityViolation
```

### 8.4 Standard Workflow Templates

```python
WORKFLOW_TEMPLATES = {
    "content-generation": WorkflowDefinition(
        steps=[
            WorkflowStep("goal_intake",   StepType.GOAL_INTAKE),
            WorkflowStep("model_select",  StepType.MODEL_SELECT),
            WorkflowStep("seo_context",   StepType.AGENT_DISPATCH, depends_on=["model_select"]),
            WorkflowStep("generate",      StepType.AGENT_DISPATCH, depends_on=["seo_context"]),
            WorkflowStep("validate_eeat", StepType.VALIDATE,        depends_on=["generate"]),
            WorkflowStep("human_review",  StepType.HUMAN_GATE,      depends_on=["validate_eeat"],
                         requires_approval=True),
            WorkflowStep("deploy",        StepType.DEPLOY,           depends_on=["human_review"]),
            WorkflowStep("close",         StepType.CLOSE,            depends_on=["deploy"]),
        ]
    ),

    "code-change": WorkflowDefinition(
        steps=[
            WorkflowStep("goal_intake",    StepType.GOAL_INTAKE),
            WorkflowStep("repo_analysis",  StepType.AGENT_DISPATCH),  # Sys 27
            WorkflowStep("model_select",   StepType.MODEL_SELECT,      depends_on=["repo_analysis"]),
            WorkflowStep("impact_check",   StepType.AGENT_DISPATCH,    depends_on=["repo_analysis"]),
            WorkflowStep("implement",      StepType.AGENT_DISPATCH,    depends_on=["model_select", "impact_check"]),
            WorkflowStep("validate_code",  StepType.VALIDATE,          depends_on=["implement"]),
            WorkflowStep("security_gate",  StepType.VALIDATE,          depends_on=["validate_code"]),
            WorkflowStep("human_approval", StepType.HUMAN_GATE,        depends_on=["security_gate"],
                         requires_approval=True),
            WorkflowStep("deploy",         StepType.DEPLOY,            depends_on=["human_approval"]),
            WorkflowStep("close",          StepType.CLOSE,             depends_on=["deploy"]),
        ]
    ),

    "autonomous-optimization": WorkflowDefinition(
        steps=[
            WorkflowStep("observe",       StepType.AGENT_DISPATCH),   # Sys 18 signals
            WorkflowStep("analyze",       StepType.AGENT_DISPATCH,    depends_on=["observe"]),  # Sys 25
            WorkflowStep("learn",         StepType.AGENT_DISPATCH,    depends_on=["analyze"]),  # Sys 25
            WorkflowStep("validate_plan", StepType.VALIDATE,          depends_on=["learn"]),
            WorkflowStep("adapt",         StepType.AGENT_DISPATCH,    depends_on=["validate_plan"]),
            WorkflowStep("measure",       StepType.AGENT_DISPATCH,    depends_on=["adapt"]),
            WorkflowStep("close",         StepType.CLOSE,             depends_on=["measure"]),
        ]
    ),
}
```

### 8.5 WorkflowCloseStep — Mandatory Loop Closure

```python
class WorkflowCloseStep:
    """
    Non-skippable final step in every DurableWorkflow.
    Ensures every execution enriches platform knowledge.
    """

    async def execute(self, workflow: WorkflowInstance, mode: CloseMode) -> CloseResult:
        results = await asyncio.gather(
            self._emit_telemetry(workflow, mode),      # → Prometheus / Sys 18
            self._write_memory(workflow, mode),         # → Sys 07
            self._update_graph(workflow, mode),         # → Sys 24
            self._emit_learning_signal(workflow, mode), # → Sys 25
            return_exceptions=True,
        )

        # Close step failures are logged but never block workflow completion
        errors = [r for r in results if isinstance(r, Exception)]
        if errors:
            await self._log_close_errors(errors, workflow.workflow_id)

        await self._mesh.emit("workflow.closed", payload={
            "workflow_id": workflow.workflow_id,
            "mode": mode.value,  # "success" | "degraded" | "failure"
            "close_errors": len(errors),
        })
```

---

## 9. Output 7 — Failure Recovery Plan

### 9.1 Failure Taxonomy

| Failure Class | Examples | Recovery Path |
|---------------|----------|---------------|
| **Transient** | Network timeout, rate limit | Automatic retry with backoff |
| **Functional** | Validation gate failure, low quality score | Retry different agent/model |
| **Structural** | Schema violation, bad input | Rollback + human gate |
| **Security** | PII leak, compliance failure | Immediate halt + escalate |
| **Infrastructure** | EventStore unavailable, kernel crash | Circuit breaker + operator alert |
| **Semantic** | All models produce low quality | Human gate + feedback signal |
| **Loop failure** | Feedback loop health report unhealthy | Pause evolution loop + alert |

### 9.2 Circuit Breaker Configuration

```python
CIRCUIT_BREAKERS: Dict[str, CircuitBreaker] = {
    "kernel": CircuitBreaker(
        failure_threshold=5,       # 5 failures in window
        window_seconds=60,
        half_open_after_seconds=30,
        on_open=lambda: emit("kernel.circuit_breaker.open"),
    ),
    "event_store": CircuitBreaker(
        failure_threshold=3,
        window_seconds=30,
        on_open=lambda: switch_to_in_memory_fallback(),
    ),
    "model_endpoint": CircuitBreaker(
        failure_threshold=3,
        window_seconds=120,
        on_open=lambda model_id: sys26.mark_unavailable(model_id),
    ),
    "knowledge_graph": CircuitBreaker(
        failure_threshold=10,
        window_seconds=60,
        on_open=lambda: sys24.disable_writes(),  # Reads still served
    ),
}
```

### 9.3 Rollback Strategy by Step Type

| Step Type | Rollback Action | Compensating Action |
|-----------|-----------------|---------------------|
| `GOAL_INTAKE` | Delete workflow instance | None |
| `MODEL_SELECT` | Revert model preference | Signal to Sys 25 |
| `AGENT_DISPATCH` | Cancel in-flight tasks; undo file writes | Sys 01 tool undo |
| `VALIDATE` | No rollback needed | Flag failure to Sys 25 |
| `HUMAN_GATE` | Mark as cancelled | Notify approver |
| `MEMORY_WRITE` | Remove written records | Sys 07 delete by correlation_id |
| `GRAPH_UPDATE` | Rollback transaction | GraphTransaction.rollback() |
| `DEPLOY` | Sys 19 rollback plan | Canary abort / version revert |
| `CLOSE` | Log failure only | Emit degraded close event |

### 9.4 Supervisor Escalation Ladder

```
Level 0: Automatic retry (System 22 supervisor, max 3 attempts)
   │
   ▼ Still failing
Level 1: Alternate agent selected (System 25 quarantine + re-route)
   │
   ▼ Still failing
Level 2: Alternate model selected (System 26 fallback_model_id)
   │
   ▼ Still failing
Level 3: Human approval gate inserted (workflow suspended)
   │
   ▼ Human approves rollback
Level 4: Workflow rolled back to last checkpoint
   │
   ▼ Rollback fails
Level 5: Workflow FAILED + operator alert (PagerDuty / Slack)
          Full post-mortem from EventStore replay
```

---

## 10. Output 8 — Production Readiness Assessment

### 10.1 System Readiness Matrix (Wave 4 Target)

| System | Pre-Wave4 Status | Wave 4 Action | Post-Wave4 Status |
|--------|-----------------|---------------|-------------------|
| 01 | ✅ 100% | Wire to Sys 22 gate formally | ✅ 100% |
| 02 | ✅ 100% | Wire to Sys 03 routing event | ✅ 100% |
| 03 | ✅ 100% | Wire to Sys 28 StepExecutor | ✅ 100% |
| 04 | ✅ 100% | Subscribe `kernel.execution.*` | ✅ 100% |
| 05 | ✅ 100% | Wire to Sys 28 VALIDATE step | ✅ 100% |
| 06 | 🟡 75% | Complete prompt-specific adapter | ✅ 100% |
| 07 | ✅ 100% | Wire to WorkflowCloseStep | ✅ 100% |
| 08 | ✅ 100% | Subscribe `tool.action.*` verified | ✅ 100% |
| 09 | 📋 25% | Implement `runtime/seo/` stub → full | ✅ 100% |
| 10 | 📋 25% | Implement `runtime/performance/` stub → full | ✅ 100% |
| 11 | 📋 25% | Implement `runtime/ux/` stub → full | ✅ 100% |
| 12 | 📋 25% | Implement `runtime/cro/` stub → full | ✅ 100% |
| 13 | 🟡 75% | Add E-E-A-T specific gates | ✅ 100% |
| 14 | 📋 25% | Implement `runtime/structured_data/` | ✅ 100% |
| 15 | 🟡 75% | Add linking-specific optimizer | ✅ 100% |
| 16 | 🟡 50% | Complete brand compliance runtime | ✅ 100% |
| 17 | ✅ 100% | Subscribe to brand event verified | ✅ 100% |
| 18 | ✅ 100% | Wire to WorkflowCloseStep | ✅ 100% |
| 19 | 📋 25% | Implement `runtime/deployment/` stub → full | ✅ 100% |
| 20 | 📋 25% | Implement trust signal runtime | ✅ 100% |
| 21 | 🟡 75% | Add goal intake + mesh coordination | ✅ 100% |
| 22 | ✅ 100% | Wave 1 — already production | ✅ 100% |
| 23 | ✅ 100% | Wave 1 — already production | ✅ 100% |
| 24 | 🆕 New | Wave 2 implementation | ✅ 100% |
| 25 | 🆕 New | Wave 3 implementation | ✅ 100% |
| 26 | 🆕 New | Wave 3 implementation | ✅ 100% |
| 27 | 🆕 New | Wave 2 implementation | ✅ 100% |
| 28 | 🆕 New | Wave 4 implementation | ✅ 100% |

### 10.2 Health Endpoint Inventory

| Endpoint | Owner | Check |
|----------|-------|-------|
| `GET /health/kernel` | Sys 22 | `KernelState.READY`, queue depth |
| `GET /health/mesh` | Sys 23 | `MeshHealthReport.healthy`, DLQ depth |
| `GET /health/knowledge` | Sys 24 | Entity count, relation count, reasoning queue |
| `GET /health/cognition` | Sys 27 | Last snapshot age, index staleness |
| `GET /health/evolution` | Sys 25 | All 4 feedback loops active, no safeguard saturation |
| `GET /health/router` | Sys 26 | Available model count, benchmark staleness |
| `GET /health/workflow` | Sys 28 | Active workflows, suspended count, DLQ correlation |
| `GET /health` | Sys 21 | Aggregate: all above must be healthy |

### 10.3 Observability Stack

```
Kernel Telemetry      → PrometheusExporter      → Grafana
Event Mesh Metrics    → /health/mesh             → Uptime Robot
Audit Log             → /var/log/amc             → Loki
Evolution KPI         → evolution.kpi.report     → Grafana
Workflow Metrics      → workflow.*               → Grafana
DLQ Alerts            → dlq_depth > 1000         → AlertManager → PagerDuty
Human Gate Expiry     → workflow.approval.expired → Slack + PagerDuty
Loop Invariant Breach → HaltLoop event           → PagerDuty P1
Security Violation    → security.violation.*     → PagerDuty P0
```

---

## 11. Output 9 — Gap Analysis

### 11.1 Implementation Gaps (Pre-Wave 4)

| Gap | Severity | Systems Affected | Resolution |
|-----|----------|-----------------|------------|
| Systems 09,10,11,12,14,19,20 have no runtime | **CRITICAL** | Growth + Polish clusters | Implement stubs in `runtime/` for each |
| Zero cross-module integration wiring | **CRITICAL** | All | Wave 4 adapter registry + bootstrap |
| Zero test coverage | **HIGH** | All | Test framework (Phase 0 roadmap) |
| No durable workflow | **HIGH** | Sys 21, 28 | System 28 (this Wave) |
| No model routing | **HIGH** | All agents | System 26 (Wave 3) |
| No knowledge graph authority | **HIGH** | Sys 24 | Wave 2 |
| EventStore is in-memory | **HIGH** | Sys 23, 28 | Durable backend prerequisite |
| No human approval gate | **MEDIUM** | Medical workflows | System 28 `HumanApprovalGate` |
| Sys 06 not prompt-specific | **MEDIUM** | Sys 06 | Adapter to be written |
| No feedback loop health monitor | **MEDIUM** | Sys 25 | `FeedbackLoopHealthReport` |
| No production monitoring | **MEDIUM** | All | Wave 4 observability stack |

### 11.2 Duplicate Responsibility Audit

| Concern | Systems | Resolution |
|---------|---------|------------|
| Two routing concepts: `RoutingDecision` in Sys 03 and Sys 26 | 03, 26 | Sys 03 = agent routing. Sys 26 = model routing. Namespace distinct |
| `CostModel` exists in `runtime/orchestration/router.py` and `runtime/model_router/cost_model.py` | 03, 26 | Sys 03 cost model is agent selection cost. Sys 26 is LLM token cost. Distinct domains. |
| `KnowledgeGraph` in `runtime/memory/graph.py` and System 24 | 07, 24 | Sys 24 wraps Sys 07's graph. No direct writes to graph.py allowed (ADR-010) |
| `SkillRegistry` in `runtime/orchestration/skills.py` and Sys 02 | 02, 03 | Sys 02 IS the skill registry. Sys 03 uses it. No duplication. |

**Result: no unresolved duplicate responsibilities.**

### 11.3 Dead Path Audit

| Path | Pre-Wave 4 | Post-Wave 4 |
|------|------------|-------------|
| `completion.certified` → Sys 19 | Dead (Sys 19 not implemented) | Live (Sys 19 stub + adapter) |
| `memory.record.stored` → Sys 24 | Dead (Sys 24 not built) | Live (GraphSyncBridge) |
| `evolution.routing.weights.updated` → Sys 03 | Dead (Sys 25 not built) | Live (routing table update) |
| `router.decision.made` → Sys 03 | Dead (Sys 26 not built) | Live (StepExecutor adapter) |
| `workflow.approval.granted` → Sys 28 | Dead (Sys 28 not built) | Live (HumanGateAdapter) |
| `repo.symbol.indexed` → Sys 24 | Dead | Live (GraphSyncBridge) |

**Result: zero dead paths after Wave 4.**

### 11.4 Bypassed Control Audit

| Control | Risk | Mitigation |
|---------|------|-----------|
| Security check (Sys 08) bypass | Agent dispatched without tool.action event | Sys 01 wrapping is mandatory for ALL tool calls via Sys 22 kernel gate |
| Validation gate bypass | Agent output used without Sys 05 | WorkflowCloseStep cannot run before VALIDATE step in any template |
| Human gate bypass | Medical content deployed without review | `medical_content=True` workflows must include `StepType.HUMAN_GATE` (enforced by WorkflowRegistry) |
| Quota bypass | Agent runs without quota check | Sys 22 kernel gate is the sole execution entry; quota is step 1 |
| Audit bypass | Execution not logged | Sys 04 subscribes `kernel.execution.*` — fired for every kernel execution |

**Result: no bypassed controls.**

---

## 12. Output 10 — Final Implementation Roadmap

### 12.1 Wave 4 Implementation Phases

#### Phase 0 — Prerequisite: Durable EventStore (Week 1)

1. Replace in-memory `EventStore` with PostgreSQL backend (`runtime/event_mesh/store.py`)
2. Schema: `events(position BIGSERIAL, event_id UUID, event_type TEXT, correlation_id TEXT, payload JSONB, stored_at TIMESTAMPTZ)`
3. Validate cursor-based reads still work with DB backend
4. Confirm `workflow.checkpoint.created` events persisted across restart

#### Phase 1 — System 28 Core (Week 2)

1. Implement `runtime/workflow/` modules (engine, model, checkpoint, gate, executor, recovery, close, registry)
2. Register `SystemId.DURABLE_WORKFLOW_ENGINE = 28` in `runtime/interfaces.py`
3. Register 10 new workflow event types in taxonomy
4. Implement `WorkflowCloseStep` — validate it always runs
5. Implement `content-generation` workflow template end-to-end in test environment

#### Phase 2 — Stub System Implementations (Weeks 2–3)

Priority order (by cluster dependency):

```
Growth cluster (blocks Orchestrator):
  runtime/seo/engine.py         → System 09 (SEO Intelligence)
  runtime/performance/cwv.py    → System 10 (Core Web Vitals)
  runtime/cro/optimizer.py      → System 12 (CRO System)
  runtime/structured_data/gen.py → System 14 (Structured Data)
  runtime/deployment/release.py → System 19 (Deployment)
  runtime/seo/trust.py          → System 20 (Reputation)

Polish cluster:
  runtime/ux/polish.py          → System 11 (UX Polish) — already partial
  runtime/validation/brand.py   → System 16 (Brand) — already partial
```

#### Phase 3 — Adapter Registry + Bootstrap Wiring (Week 3)

1. Implement `STEP_EXECUTOR_REGISTRY` with all 9 step types
2. Wire System 26 → System 28 `MODEL_SELECT` step
3. Wire System 03 → System 28 `AGENT_DISPATCH` step
4. Wire System 05 → System 28 `VALIDATE` step
5. Wire System 19 → System 28 `DEPLOY` step
6. Wire System 07 + 24 + 25 → `WorkflowCloseStep`
7. Bootstrap sequence extension (§12.5)

#### Phase 4 — Autonomous Loop Activation (Week 4)

1. Enable `autonomous-optimization` workflow template on 1-hour schedule
2. Verify Observe → Analyze → Learn cycle produces `evolution.kpi.report`
3. Verify Loop D: every `EvolutionAction` creates graph `DECISION` entity
4. Run first full 28-system end-to-end integration test

#### Phase 5 — Production Hardening (Weeks 5–6)

1. Enable all circuit breakers
2. Configure all health endpoints
3. Wire observability stack (Prometheus → Grafana)
4. Run chaos tests: kill EventStore mid-workflow → verify checkpoint recovery
5. Run security audit: attempt to bypass human gate → verify blocked
6. Run performance test: 100 concurrent workflows
7. Loop invariant monitoring live

### 12.2 New Event Types (Wave 4)

```python
# System 28
TAXONOMY.register(TaxonomyEntry("workflow.created",            source_system_ids={28}))
TAXONOMY.register(TaxonomyEntry("workflow.step.started",       source_system_ids={28}))
TAXONOMY.register(TaxonomyEntry("workflow.step.completed",     source_system_ids={28}))
TAXONOMY.register(TaxonomyEntry("workflow.step.failed",        source_system_ids={28}))
TAXONOMY.register(TaxonomyEntry("workflow.step.retrying",      source_system_ids={28}))
TAXONOMY.register(TaxonomyEntry("workflow.checkpoint.created", source_system_ids={28}))
TAXONOMY.register(TaxonomyEntry("workflow.approval.requested", source_system_ids={28}))
TAXONOMY.register(TaxonomyEntry("workflow.approval.granted",   source_system_ids={28, 0})) # 0 = human
TAXONOMY.register(TaxonomyEntry("workflow.approval.expired",   source_system_ids={28}))
TAXONOMY.register(TaxonomyEntry("workflow.rolling_back",       source_system_ids={28}))
TAXONOMY.register(TaxonomyEntry("workflow.rolled_back",        source_system_ids={28}))
TAXONOMY.register(TaxonomyEntry("workflow.resumed",            source_system_ids={28}))
TAXONOMY.register(TaxonomyEntry("workflow.suspended",          source_system_ids={28}))
TAXONOMY.register(TaxonomyEntry("workflow.closed",             source_system_ids={28}))
TAXONOMY.register(TaxonomyEntry("workflow.completed",          source_system_ids={28}))
TAXONOMY.register(TaxonomyEntry("workflow.failed",             source_system_ids={28}))
TAXONOMY.register(TaxonomyEntry("workflow.cancelled",          source_system_ids={28}))
```

### 12.3 Final File Manifest (Wave 4)

**New Files:**

```
runtime/workflow/__init__.py
runtime/workflow/engine.py
runtime/workflow/model.py
runtime/workflow/checkpoint.py
runtime/workflow/gate.py
runtime/workflow/executor.py
runtime/workflow/recovery.py
runtime/workflow/close.py
runtime/workflow/registry.py
```

**Existing Files Extended (Non-Breaking):**

```
runtime/interfaces.py              → SystemId.DURABLE_WORKFLOW_ENGINE = 28
runtime/event_mesh/taxonomy.py    → 17 new event types
runtime/event_mesh/store.py       → PostgreSQL backend option
main.py                            → Wave 4 bootstrap
```

**Stub Systems to Implement:**

```
runtime/seo/engine.py             (System 09)
runtime/performance/cwv.py        (System 10 — partial already)
runtime/ux/polish.py              (System 11 — partial already)
runtime/cro/optimizer.py          (System 12)
runtime/structured_data/gen.py    (System 14)
runtime/deployment/release.py     (System 19)
runtime/seo/trust.py              (System 20)
```

### 12.4 ADRs (Wave 4)

ADR-025 through ADR-028 documented in §2.

### ADR-029: WorkflowCloseStep failures are non-blocking

**Decision:** If any close step sub-operation fails (memory write, graph update, learning signal), the failure is logged and the workflow still transitions to `COMPLETED`. The close step itself never causes a workflow to enter `FAILED`.

**Rationale:** Blocking workflow completion on observability side-effects would mean a Prometheus outage prevents users from completing work. Observability must never be on the critical path.

**Consequences:** Close step errors surface via `workflow.closed` payload field `close_errors: int`. Monitoring alerts on `close_errors > 0`.

### ADR-030: Workflows are the unit of platform improvement

**Decision:** The `MeshPerformanceKPI` is computed per-workflow-type, not per-system. Improvement is measured as "workflow success rate", "workflow p95 latency", "workflow cost per completion".

**Rationale:** Individual system metrics are necessary but not sufficient. A system may be fast but produce outputs that cause downstream failures. The workflow is the meaningful unit of value.

**Consequences:** System 25 `MeshPerformanceKPI` must be annotated with `workflow_type: str`. Evolution actions must reference which workflow type they are optimizing.

---

## 13. Autonomous Agent OS — Capability Demonstration

The following demonstrates how the fully integrated Mesh handles a complete goal lifecycle:

```
GOAL: "Generate SEO-optimised medical content for treatment page /treatments/botox"

═══ STEP 1: GOAL INTAKE (Sys 28 + Sys 21) ═══
  GoalValidator validates schema
  GoalClassifier: type=content-generation, medical_content=True
  WorkflowRegistry selects "content-generation" template
  → workflow.created (workflow_id=wf-001)

═══ STEP 2: MODEL SELECT (Sys 26) ═══
  TaskClassifier: TaskType.MEDICAL_COPY, complexity=HIGH
  Hard constraint: medical_accuracy ≥ 0.85
  ModelScorer evaluates all registered models
  → Selected: claude-3-5-sonnet (medical_accuracy=0.94, cost_efficient)
  → router.decision.made (logged, replayable)

═══ STEP 3: AGENT DISPATCH / SEO CONTEXT (Sys 03) ═══
  TaskPlanner decomposes: [seo_research, content_brief, competitor_analysis]
  ParallelScheduler runs 3 subtasks concurrently
  Each subtask: Sys 22 kernel → Sys 01 tool wrap → Sys 08 security check
  → agent.completed for each subtask
  → Sys 05 validates: validation.gate.passed

═══ STEP 4: AGENT DISPATCH / GENERATE (Sys 03 + Sys 06) ═══
  Sys 06 renders medical-safe prompt template
  Sys 24 injects graph context (treatment entity, related concepts)
  Sys 22 executes with selected model
  → content generated
  → Sys 05: E-E-A-T gate — content.optimized
  → Sys 09: seo.analysis.completed → Sys 12, 13, 14, 15, 20 fire concurrently

═══ STEP 5: VALIDATE (Sys 05) ═══
  Gate: medical_safe_copy → PASSED (no diagnosis language)
  Gate: hedging_language  → PASSED ("results may vary" present)
  Gate: wcag_accessibility → PASSED (Sys 17)
  Gate: brand_consistency  → PASSED (Sys 16)
  → validation.gate.passed (all 4 gates)
  → Sys 25 receives 4 positive learning signals

═══ STEP 6: HUMAN GATE ═══
  (medical_content=True → mandatory)
  → workflow.approval.requested (notifies medical content reviewer)
  Workflow SUSPENDED, checkpoint saved to EventStore
  ... reviewer approves after 2 hours ...
  → workflow.approval.granted
  → workflow.resumed from checkpoint

═══ STEP 7: DEPLOY (Sys 19) ═══
  Canary release: 10% traffic → treatment page
  Canary metrics: CWV within budget (Sys 10)
  → deployment.canary.healthy
  → Full release
  → deployment.completed
  → completion.certified (Sys 21)

═══ STEP 8: WORKFLOW CLOSE (Sys 28) ═══
  Parallel close operations:
  ├── Sys 18: analytics signal (quality=91, latency=3.2s, cost=$0.18)
  ├── Sys 07: memory.record.stored (content, decision, SEO result)
  ├── Sys 24: graph.entity.proposed (treatment page, linked concepts, SEO score)
  └── Sys 25: evolution.signal.received (positive, model=claude-3-5-sonnet)
  → workflow.closed (mode=success)
  → workflow.completed

═══ IMPROVEMENT LOOP (Sys 25, async) ═══
  Signal aggregated: medical content quality 91/100
  AgentRanker: ELO(medical-content-agent, TaskType.MEDICAL_COPY) += 12
  ModelCapabilityProfile(claude-3-5-sonnet).medical_accuracy EMA updated
  → Next medical content workflow will be routed even more confidently
  → Knowledge graph now contains this treatment page entity
  → Future content generation for related treatments benefits from graph context

RESULT: Goal completed. Platform permanently improved.
```

---

## 14. Cumulative System Registry

| ID | System | Wave | Cluster | Status After Wave 4 |
|----|--------|------|---------|---------------------|
| 01 | Secure Tool Action Wrapping | Baseline | Cognitive | ✅ Wired |
| 02 | Dynamic Skill Registry | Baseline | Cognitive | ✅ Wired |
| 03 | Sub-Agent Orchestration Engine | Baseline | Cognitive | ✅ Wired |
| 04 | Structured Operation Logging | Baseline | Infrastructure | ✅ Wired |
| 05 | Validation Pipeline | Baseline | Infrastructure | ✅ Wired |
| 06 | Standardized Prompt Templating | Baseline | Cognitive | ✅ Completed + Wired |
| 07 | Persistent Memory Context | Baseline | Cognitive | ✅ Wired |
| 08 | Security & Compliance | Baseline | Infrastructure | ✅ Wired |
| 09 | SEO Intelligence Engine | Baseline | Growth | ✅ Implemented + Wired |
| 10 | Core Web Vitals Optimizer | Baseline | Infrastructure | ✅ Implemented + Wired |
| 11 | UX Polish Engine | Baseline | Polish | ✅ Implemented + Wired |
| 12 | CRO System | Baseline | Growth | ✅ Implemented + Wired |
| 13 | Content Quality E-E-A-T | Baseline | Growth | ✅ Completed + Wired |
| 14 | Structured Data Engine | Baseline | Growth | ✅ Implemented + Wired |
| 15 | Internal Linking Optimizer | Baseline | Growth | ✅ Completed + Wired |
| 16 | Visual Brand Consistency | Baseline | Polish | ✅ Completed + Wired |
| 17 | Accessibility Enforcement | Baseline | Polish | ✅ Wired |
| 18 | Analytics & Feedback | Baseline | Infrastructure | ✅ Wired |
| 19 | Deployment & Release | Baseline | Infrastructure | ✅ Implemented + Wired |
| 20 | Reputation & Trust Signals | Baseline | Growth | ✅ Implemented + Wired |
| 21 | Final Orchestrator | Baseline | Orchestrator | ✅ Completed + Wired |
| 22 | Runtime Kernel | Wave 1 | Infrastructure | ✅ Production |
| 23 | Event Intelligence Mesh | Wave 1 | Infrastructure | ✅ Production |
| 24 | Knowledge Graph Intelligence | Wave 2 | Intelligence | ✅ Production |
| 25 | Self-Evolution Engine | Wave 3 | Evolution | ✅ Production |
| 26 | Model Intelligence Router | Wave 3 | Evolution | ✅ Production |
| 27 | Repository Cognition Engine | Wave 2 | Intelligence | ✅ Production |
| 28 | Durable Workflow Engine | Wave 4 | Orchestration | ✅ Production |

---

*End of Wave 4 Architecture Document — Autonomous Agent OS Complete*
