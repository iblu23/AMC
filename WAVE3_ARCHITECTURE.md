# Wave 3 — Self-Evolution Engine (25) & Model Intelligence Router (26)

> **Version:** 2026.06.16-wave3  
> **Status:** Implementation-Ready  
> **Author:** Chief Autonomous Systems Architect  
> **Scope:** Systems 25 and 26 — continuous self-improvement and intelligent model selection. No existing business logic modified.

---

## 1. Executive Summary

Wave 3 closes the feedback loop. The Mesh gains the ability to observe its own performance, learn from every outcome, and continuously improve routing, workflows, and model selection without human intervention.

| System | Name | Role |
|--------|------|------|
| **25** | Self-Evolution Engine | Aggregates learning signals, ranks agents, optimizes workflows and skills, and issues actionable improvement recommendations |
| **26** | Model Intelligence Router | Classifies task requirements, benchmarks model capabilities, and selects the optimal model per task on cost/latency/quality dimensions |

**Platform Transformation:**

```
Wave 1:  Execution substrate + event backbone
Wave 2:  + Knowledge graph reasoning + Repository awareness
Wave 3:  + Self-improvement + Intelligent model selection
Result:  Every completed task improves future performance
         Every routing decision is informed by measured capability
```

**Invariant:** Neither system modifies live agent behaviour directly. System 25 emits recommendations; System 26 emits routing decisions. Actuation is always mediated by System 03 (Orchestration) and System 22 (Runtime Kernel).

---

## 2. Foundational Design Decisions

### ADR-017: System 25 never self-modifies system code

**Decision:** The Self-Evolution Engine produces `OptimizationRecommendation` and `EvolutionAction` objects. It does not write to any source files, prompt templates, or system configuration directly.

**Rationale:** Autonomous code modification in a medical production platform is a safety boundary. Recommendations must be reviewed and applied by System 03 (orchestrated actions) or a human operator.

**Consequences:** `EvolutionAction.apply()` is always gated by a `requires_human_approval: bool` field. Actions with `requires_human_approval=True` emit a `evolution.action.pending_approval` event and halt until acknowledged.

### ADR-018: Model routing decisions are logged and replayable

**Decision:** Every `RoutingDecision` produced by System 26 is persisted to `EventStore` with full justification (`reasoning`, `scores`, `alternatives_considered`).

**Rationale:** Enables post-hoc auditing of why a specific model was chosen, supports regression analysis when a model change causes quality degradation, and feeds System 25's learning loop.

**Consequences:** `RoutingDecision` objects are immutable. Corrections produce a new decision with a `corrects_decision_id` reference.

### ADR-019: Learning signals are timestamped and versioned

**Decision:** All learning signals carry `signal_version: int` and `collected_at: datetime`. Signals older than the `retention_window` are compressed to aggregate statistics before archival.

**Rationale:** Prevents stale signals from corrupting current optimization state. A model or agent that underperformed 90 days ago may have been updated since.

**Consequences:** `LearningSignalStore` enforces a rolling window (default 30 days full-fidelity, 365 days aggregated).

### ADR-020: Cost is a first-class optimization dimension

**Decision:** Every routing decision and optimization recommendation carries explicit cost impact in USD. Cost reduction is a named optimization type alongside latency and quality.

**Rationale:** Production LLM spend is a real operational constraint for AMC. Unconstrained quality optimization may be economically unsustainable.

**Consequences:** `ModelCapabilityProfile` must include `cost_per_1k_input_tokens` and `cost_per_1k_output_tokens`. Routing decisions include `estimated_cost_usd`.

---

## 3. Output 1 — Learning Architecture

### 3.1 System 25 Module Map

```
runtime/self_evolution/
├── __init__.py               # Public API
├── engine.py                 # SelfEvolutionEngine — main facade + scheduler
├── signal_store.py           # LearningSignalStore — timestamped signal ingestion
├── agent_ranker.py           # AgentRanker — multi-dimensional agent scoring
├── workflow_optimizer.py     # EvolutionWorkflowOptimizer — workflow mutation engine
├── skill_optimizer.py        # SkillOptimizer — skill version promotion/rollback
├── routing_optimizer.py      # EvolutionRoutingOptimizer — routing rule mutation
├── aggregator.py             # SignalAggregator — multi-source signal fusion
└── action.py                 # EvolutionAction — typed, gated improvement actions
```

### 3.2 Learning Signal Taxonomy

```
SIGNAL SOURCE          SIGNAL TYPE                   CONSUMER
─────────────────────────────────────────────────────────────
System 18 Analytics  → execution.outcome             AgentRanker
                     → quality.score                 SkillOptimizer
                     → latency.measurement            RoutingOptimizer
                     → cost.measurement               RoutingOptimizer
                     → user.feedback                  SkillOptimizer + AgentRanker

System 05 Validation → validation.gate.passed        AgentRanker (positive signal)
                     → validation.gate.failed         AgentRanker (negative signal)
                     → gate.failure.category          SkillOptimizer (targeted)

System 03 Orchestration → agent.completed            AgentRanker
                        → agent.failed               AgentRanker
                        → retry.triggered            RoutingOptimizer
                        → routing.decision.applied   RoutingOptimizer (feedback)

System 07 Memory     → memory.record.stored          SkillOptimizer (context quality)
                     → context.retrieval.score       AgentRanker

System 24 Knowledge  → graph.entity.committed        WorkflowOptimizer (coverage)
                     → graph.reasoning.completed     AgentRanker (reasoning quality)
```

### 3.3 Signal Data Model

```python
@dataclass(frozen=True)
class LearningSignal:
    """A single atomic learning observation."""

    signal_id: str               # UUID4
    signal_type: SignalType      # Enum — see taxonomy above
    signal_version: int          # Monotonic, per signal_type
    source_system: int           # SystemId that emitted this signal
    correlation_id: str          # Links to originating execution
    subject_id: str              # Agent ID, skill ID, or model ID being evaluated
    subject_type: SubjectType    # AGENT | SKILL | MODEL | WORKFLOW | ROUTE

    # Observation
    observed_value: float        # Numeric value (score, latency, cost, etc.)
    unit: str                    # "ms", "usd", "score_0_100", "bool"
    context: Dict[str, Any]      # Task type, system, input size, etc.

    # Confidence
    observation_confidence: float  # 0.0 – 1.0
    sample_weight: float           # For weighted aggregation

    collected_at: datetime
    expires_at: Optional[datetime]  # None = uses default retention window
```

### 3.4 Learning Architecture Diagram

```
┌──────────────────────────────────────────────────────────────────────────────┐
│                    SYSTEM 25 — SELF-EVOLUTION ENGINE                         │
├──────────────────────────────────────────────────────────────────────────────┤
│                                                                              │
│  INPUT SIGNALS (from Systems 18, 05, 03, 07, 24)                            │
│  ┌─────────────────────────────────────────────────────────────────────┐    │
│  │                   SIGNAL AGGREGATOR                                 │    │
│  │  Multi-source fusion  ·  Deduplication  ·  Confidence weighting    │    │
│  │  Temporal decay       ·  Outlier detection                         │    │
│  └────────────────────────────┬────────────────────────────────────────┘    │
│                               │                                             │
│   ┌───────────────────────────▼────────────────────────────────────────┐   │
│   │                   LEARNING SIGNAL STORE                            │   │
│   │  Full-fidelity (30d)  ·  Aggregated (365d)  ·  Compressed archive │   │
│   └────────────┬───────────────────────────┬──────────────────────────┘   │
│                │                           │                               │
│   ┌────────────▼──────┐   ┌───────────────▼──────────────────────────┐   │
│   │   AGENT RANKER    │   │           OPTIMIZER SUITE                 │   │
│   │  ELO-like scoring │   │  WorkflowOptimizer  SkillOptimizer        │   │
│   │  Capability map   │   │  RoutingOptimizer                         │   │
│   │  Trend detection  │   └───────────────────────────────────────────┘   │
│   └────────────┬──────┘                   │                               │
│                │                           │                               │
│   ┌────────────▼───────────────────────────▼──────────────────────────┐   │
│   │                    EVOLUTION ACTION LAYER                          │   │
│   │  EvolutionAction  ·  Approval gating  ·  Rollback plan            │   │
│   │  Impact estimation  ·  Conflict resolution                        │   │
│   └────────────────────────────────────────────────────────────────────┘   │
│                                                                              │
│  OUTPUT: routing decisions · optimization actions · learning updates        │
└──────────────────────────────────────────────────────────────────────────────┘
```

---

## 4. Output 2 — Optimization Framework

### 4.1 Agent Ranking Model

```python
@dataclass
class AgentCapabilityProfile:
    """Multi-dimensional agent performance profile."""

    agent_id: str
    skill_ids: Set[str]          # Skills this agent claims

    # Scored dimensions (0.0 – 1.0 each)
    quality_score: float         # Output quality (from System 18 + 05)
    reliability_score: float     # 1 - error_rate (from System 03)
    latency_score: float         # Normalized: 1 - (p95_ms / worst_p95_ms)
    cost_efficiency_score: float # quality / cost_per_task
    context_fit_score: float     # Graph-informed task affinity (System 24)

    # Composite
    elo_rating: float            # ELO-like rating, updated per outcome
    confidence: float            # How many observations back this profile

    # Trends
    quality_trend: Trend         # IMPROVING | STABLE | DEGRADING
    reliability_trend: Trend
    last_updated: datetime
    observation_count: int
```

### 4.2 ELO-Inspired Agent Ranking

```python
class AgentRanker:
    """ELO-inspired multi-dimensional agent ranking."""

    K_FACTOR: ClassVar[float] = 32.0   # Rating sensitivity
    BASE_RATING: ClassVar[float] = 1500.0

    def update_rating(
        self,
        agent_id: str,
        outcome: Literal["win", "loss", "draw"],
        opponent_rating: float,
    ) -> float:
        """Update ELO after task completion vs expected performance."""
        current = self._ratings[agent_id]
        expected = 1 / (1 + 10 ** ((opponent_rating - current) / 400))
        score = {"win": 1.0, "draw": 0.5, "loss": 0.0}[outcome]
        new_rating = current + self.K_FACTOR * (score - expected)
        self._ratings[agent_id] = new_rating
        return new_rating

    def rank_for_task(
        self,
        task_type: str,
        required_skills: Set[str],
        constraints: TaskConstraints,
    ) -> List[RankedAgent]:
        """Return agents sorted by composite fitness for a task."""
        candidates = self._filter_by_skills(required_skills)
        scored = [
            RankedAgent(
                agent_id=a,
                composite_score=self._composite_score(a, task_type, constraints),
                breakdown=self._score_breakdown(a, task_type),
            )
            for a in candidates
        ]
        return sorted(scored, key=lambda r: r.composite_score, reverse=True)
```

### 4.3 Optimization Action Types

```python
class EvolutionActionType(str, Enum):
    """Typed optimization actions System 25 can emit."""

    # Routing actions
    PROMOTE_AGENT       = "promote_agent"        # Increase routing weight
    DEMOTE_AGENT        = "demote_agent"          # Decrease routing weight
    QUARANTINE_AGENT    = "quarantine_agent"      # Temporarily exclude from routing
    RESTORE_AGENT       = "restore_agent"         # Re-admit quarantined agent

    # Skill actions
    PROMOTE_SKILL_VERSION  = "promote_skill_version"   # Make new version default
    ROLLBACK_SKILL_VERSION = "rollback_skill_version"  # Revert to prior version
    FLAG_SKILL_REGRESSION  = "flag_skill_regression"   # Alert, do not auto-act

    # Workflow actions
    SUGGEST_PARALLELIZATION = "suggest_parallelization" # Independent step batching
    SUGGEST_CACHING         = "suggest_caching"          # Expensive step results
    SUGGEST_STEP_REMOVAL    = "suggest_step_removal"     # Redundant step detected

    # Model routing actions
    PREFER_MODEL_FOR_TASK   = "prefer_model_for_task"   # Route task class → model
    DEPRECATE_MODEL_ROUTE   = "deprecate_model_route"   # Stop routing to model
    TRIGGER_BENCHMARK       = "trigger_benchmark"        # Request fresh benchmark


@dataclass
class EvolutionAction:
    """A typed, gated improvement action."""

    action_id: str
    action_type: EvolutionActionType
    subject_id: str              # Agent, skill, model, or workflow ID
    rationale: str               # Human-readable justification
    evidence: List[str]          # Signal IDs supporting this action
    expected_impact: ImpactEstimate
    requires_human_approval: bool
    rollback_plan: Optional[str] # How to undo if outcome is negative
    created_at: datetime
    expires_at: Optional[datetime]  # Action is void if not applied by this time
    correlation_id: str
```

### 4.4 Impact Estimation

```python
@dataclass(frozen=True)
class ImpactEstimate:
    """Predicted impact of applying an EvolutionAction."""

    quality_delta: float         # Expected quality score change (+/-)
    latency_delta_ms: float      # Expected latency change (+/-)
    cost_delta_usd_per_1k: float # Expected cost change per 1,000 tasks
    reliability_delta: float     # Expected reliability change (+/-)
    confidence: float            # 0.0 – 1.0 confidence in this estimate
    based_on_n_samples: int      # Number of observations used
    estimated_affected_tasks_per_day: int
```

### 4.5 Workflow Optimization Engine

```python
class EvolutionWorkflowOptimizer:
    """Detects structural workflow improvements from execution telemetry."""

    def analyze(self, workflow_id: str) -> WorkflowAnalysis:
        """
        Returns:
          - bottlenecks: steps with p95 > threshold
          - error_hotspots: steps with error_rate > threshold
          - parallelization_candidates: independent step pairs
          - redundant_steps: steps with identical outputs as prior step
          - caching_candidates: steps with high latency + low output variance
        """

    def generate_actions(self, analysis: WorkflowAnalysis) -> List[EvolutionAction]:
        """Convert analysis findings into typed EvolutionAction objects."""
```

---

## 5. Output 3 — Routing Framework

### 5.1 System 26 Module Map

```
runtime/model_router/
├── __init__.py               # Public API
├── router.py                 # ModelIntelligenceRouter — main facade
├── classifier.py             # TaskClassifier — task type + requirement extraction
├── capability_registry.py    # ModelCapabilityRegistry — model profiles + benchmarks
├── scorer.py                 # ModelScorer — multi-objective scoring
├── decision.py               # RoutingDecision — immutable decision record
├── benchmark_runner.py       # BenchmarkRunner — scheduled capability evaluation
└── cost_model.py             # CostModel — per-model cost computation
```

### 5.2 Task Classification

```python
class TaskClassifier:
    """Extracts routing requirements from a task description."""

    def classify(self, task: TaskRequest) -> TaskProfile:
        return TaskProfile(
            task_type=self._infer_type(task),       # code, reasoning, summarize, etc.
            complexity=self._estimate_complexity(task),  # LOW | MEDIUM | HIGH | EXTREME
            input_token_estimate=self._estimate_tokens(task.input),
            output_token_estimate=self._estimate_output_tokens(task),
            required_capabilities=self._extract_capabilities(task),
            latency_sensitivity=task.constraints.max_latency_ms is not None,
            cost_sensitivity=task.constraints.max_cost_usd is not None,
            quality_floor=task.constraints.min_quality_score,
            medical_content=self._is_medical_content(task),   # AMC: YMYL flag
            pii_risk=self._contains_pii_risk(task),
        )
```

### 5.3 Task Types

```python
class TaskType(str, Enum):
    CODE_GENERATION     = "code_generation"
    CODE_REVIEW         = "code_review"
    CODE_REFACTORING    = "code_refactoring"
    DOCUMENTATION       = "documentation"
    SUMMARIZATION       = "summarization"
    REASONING           = "reasoning"
    STRUCTURED_DATA     = "structured_data"    # JSON/schema output
    MEDICAL_COPY        = "medical_copy"       # YMYL — elevated quality floor
    SEO_ANALYSIS        = "seo_analysis"
    CONTENT_QUALITY     = "content_quality"
    ROUTING_DECISION    = "routing_decision"   # Meta-task: classify another task
    GRAPH_REASONING     = "graph_reasoning"    # System 24 integration
```

### 5.4 Model Capability Profile

```python
@dataclass
class ModelCapabilityProfile:
    """Measured capability profile for a specific model endpoint."""

    model_id: str                # e.g., "claude-3-5-sonnet-20241022"
    provider: str                # anthropic | openai | google | local
    endpoint: str                # API endpoint URL or alias

    # Capabilities (0.0 – 1.0 measured via benchmark)
    code_quality: float
    reasoning_depth: float
    instruction_following: float
    context_utilization: float   # How well it uses long contexts
    structured_output: float     # JSON fidelity, schema adherence
    medical_accuracy: float      # AMC-specific: YMYL content quality

    # Performance (measured p50/p95)
    latency_p50_ms: int
    latency_p95_ms: int
    throughput_tokens_per_sec: float

    # Economics
    cost_per_1k_input_tokens: float   # USD
    cost_per_1k_output_tokens: float  # USD

    # Context
    max_context_tokens: int
    max_output_tokens: int

    # Meta
    benchmark_version: int
    benchmarked_at: datetime
    benchmark_confidence: float      # 0.0 – 1.0, based on sample size
    is_available: bool
    requires_pii_scrubbing: bool     # True for models with data retention
```

### 5.5 Multi-Objective Routing Scorer

```python
class ModelScorer:
    """
    Scores each candidate model on a weighted multi-objective function.

    Score = w_q * quality_fit
          + w_l * latency_fit
          + w_c * cost_fit
          + w_r * reliability_fit

    Weights are derived from TaskProfile constraints.
    """

    def score_candidates(
        self,
        candidates: List[ModelCapabilityProfile],
        task: TaskProfile,
        budget: RoutingBudget,
    ) -> List[ScoredModel]:

        weights = self._derive_weights(task, budget)
        scores = []

        for model in candidates:
            if not self._passes_hard_constraints(model, task, budget):
                continue   # Eliminated — does not meet floor requirements

            q_fit = self._quality_fit(model, task)
            l_fit = self._latency_fit(model, task, budget)
            c_fit = self._cost_fit(model, task, budget)
            r_fit = model.benchmark_confidence      # Reliability proxy

            composite = (
                weights.quality    * q_fit +
                weights.latency    * l_fit +
                weights.cost       * c_fit +
                weights.reliability * r_fit
            )
            scores.append(ScoredModel(model=model, score=composite, breakdown={
                "quality_fit": q_fit,
                "latency_fit": l_fit,
                "cost_fit": c_fit,
                "reliability_fit": r_fit,
                "composite": composite,
            }))

        return sorted(scores, key=lambda s: s.score, reverse=True)
```

### 5.6 Hard Constraint Elimination

```
FOR EACH candidate model:
  ├── model.is_available == True                    → else ELIMINATED
  ├── model.max_context_tokens >= estimated_input   → else ELIMINATED
  ├── model.latency_p95_ms <= budget.max_latency_ms → else ELIMINATED (if set)
  ├── estimated_cost <= budget.max_cost_usd          → else ELIMINATED (if set)
  ├── quality_floor met (from benchmark scores)      → else ELIMINATED (if set)
  └── medical_content → model.medical_accuracy ≥ 0.85 → else ELIMINATED (AMC rule)
```

### 5.7 Routing Decision Model

```python
@dataclass(frozen=True)
class RoutingDecision:
    """Immutable record of a model routing decision."""

    decision_id: str             # UUID4
    correlation_id: str
    task_profile: TaskProfile    # Classified task that triggered this decision
    selected_model_id: str
    fallback_model_id: Optional[str]  # Used if primary fails
    score_breakdown: Dict[str, float]
    alternatives_considered: List[ScoredModel]
    reasoning: str               # Human-readable justification
    estimated_cost_usd: float
    estimated_latency_p95_ms: int
    routing_budget: RoutingBudget
    decided_at: datetime

    # Audit
    corrects_decision_id: Optional[str]  # If this corrects a prior decision
    decision_source: Literal["automatic", "fallback", "override", "benchmark_forced"]
```

### 5.8 Adaptive Routing — Feedback Loop

```
ROUTING DECISION APPLIED
        │
        ▼
EXECUTION COMPLETES (System 22 emits kernel.execution.completed)
        │
        ▼
OUTCOME OBSERVED (System 18 records quality, latency, cost)
        │
        ▼
SIGNAL EMITTED → System 25 LearningSignalStore
        │         subject_id = selected_model_id
        │         signal_type = execution.outcome
        │
        ▼
CAPABILITY PROFILE UPDATED
        │  if N_recent_samples ≥ MIN_SAMPLES:
        │      model.benchmark_confidence increases
        │      scored dimensions updated (exponential moving average)
        │
        ▼
FUTURE ROUTING DECISIONS use updated profile
```

---

## 6. Output 4 — Metrics Schema

### 6.1 Core Metrics Namespace

```
evolution.*        — Self-Evolution Engine metrics
router.*           — Model Intelligence Router metrics
```

### 6.2 System 25 Metrics

```python
EVOLUTION_METRICS_SCHEMA = {
    # Signal ingestion
    "evolution.signals.received_total":       Counter,  # Labels: source_system, signal_type
    "evolution.signals.aggregated_total":     Counter,
    "evolution.signals.dropped_total":        Counter,  # Labels: reason (expired, outlier, dup)

    # Agent ranking
    "evolution.agent.elo_rating":             Gauge,    # Labels: agent_id
    "evolution.agent.quality_score":          Gauge,    # Labels: agent_id
    "evolution.agent.reliability_score":      Gauge,    # Labels: agent_id
    "evolution.agent.quarantine_count":       Counter,  # Labels: agent_id

    # Actions
    "evolution.actions.emitted_total":        Counter,  # Labels: action_type
    "evolution.actions.pending_approval":     Gauge,
    "evolution.actions.applied_total":        Counter,  # Labels: action_type
    "evolution.actions.rolled_back_total":    Counter,  # Labels: action_type

    # Skill evolution
    "evolution.skill.version":                Gauge,    # Labels: skill_id
    "evolution.skill.quality_score":          Gauge,    # Labels: skill_id
    "evolution.skill.regressions_detected":   Counter,  # Labels: skill_id

    # Optimization impact
    "evolution.optimization.quality_delta":   Histogram,   # Post-action quality change
    "evolution.optimization.latency_delta_ms":Histogram,
    "evolution.optimization.cost_delta_usd":  Histogram,
}
```

### 6.3 System 26 Metrics

```python
ROUTER_METRICS_SCHEMA = {
    # Decision making
    "router.decisions.total":                 Counter,  # Labels: task_type, selected_model
    "router.decisions.fallback_triggered":    Counter,  # Labels: task_type, reason
    "router.decisions.override_applied":      Counter,

    # Model selection
    "router.model.selected_count":            Counter,  # Labels: model_id
    "router.model.eliminated_count":          Counter,  # Labels: model_id, reason
    "router.model.is_available":              Gauge,    # Labels: model_id

    # Scoring
    "router.score.quality_fit":               Histogram,  # Labels: model_id
    "router.score.latency_fit":               Histogram,
    "router.score.cost_fit":                  Histogram,
    "router.score.composite":                 Histogram,

    # Economics
    "router.cost.estimated_usd":              Histogram,  # Labels: task_type, model_id
    "router.cost.actual_usd":                 Histogram,  # Post-execution
    "router.cost.savings_vs_default_usd":     Histogram,  # Savings vs always using most expensive

    # Latency
    "router.latency.decision_ms":             Histogram,  # Time to make routing decision
    "router.latency.execution_p95_ms":        Histogram,  # Labels: model_id
}
```

### 6.4 Composite Performance KPI Schema

```python
@dataclass
class MeshPerformanceKPI:
    """Top-level KPIs emitted periodically (default: 5-minute intervals)."""

    window_start: datetime
    window_end: datetime

    # Throughput
    tasks_completed: int
    tasks_failed: int
    success_rate: float          # tasks_completed / (completed + failed)

    # Quality
    mean_quality_score: float
    p10_quality_score: float     # Low-end quality floor
    quality_trend: Trend         # IMPROVING | STABLE | DEGRADING

    # Speed
    mean_latency_ms: float
    p95_latency_ms: float
    p99_latency_ms: float
    latency_trend: Trend

    # Cost
    total_cost_usd: float
    cost_per_task_usd: float
    cost_trend: Trend

    # Routing
    model_diversity_score: float  # Entropy of model selections (0 = single model)
    routing_confidence: float     # Mean benchmark_confidence of selected models

    # Evolution
    actions_applied_this_window: int
    net_quality_impact: float    # Cumulative quality delta from applied actions
    net_cost_impact_usd: float
```

---

## 7. Output 5 — Benchmarking Strategy

### 7.1 Benchmark Trigger Conditions

| Trigger | Condition | Priority |
|---------|-----------|----------|
| **Scheduled** | Every 7 days per model | LOW |
| **Degradation detected** | Model quality drop > 10% in 24h | HIGH |
| **New model registered** | `capability_registry.register()` called | HIGH |
| **Cost anomaly** | Actual cost > 2× estimated for 3 consecutive tasks | MEDIUM |
| **Forced by System 25** | `evolution.action.TRIGGER_BENCHMARK` received | HIGH |
| **Post-incident** | After `security.violation.detected` involving model output | CRITICAL |

### 7.2 Benchmark Suite Structure

```python
BENCHMARK_SUITES: Dict[TaskType, BenchmarkSuite] = {
    TaskType.CODE_GENERATION: BenchmarkSuite(
        suite_id="code-gen-v2",
        tasks=[
            BenchmarkTask("fibonacci",     weight=0.15, evaluator=CodeCorrectnessEvaluator()),
            BenchmarkTask("refactor-auth", weight=0.20, evaluator=CodeQualityEvaluator()),
            BenchmarkTask("write-test",    weight=0.20, evaluator=TestCoverageEvaluator()),
            BenchmarkTask("debug-race",    weight=0.25, evaluator=BugResolutionEvaluator()),
            BenchmarkTask("typescript-types", weight=0.20, evaluator=TypeSafetyEvaluator()),
        ],
    ),
    TaskType.MEDICAL_COPY: BenchmarkSuite(
        suite_id="medical-copy-v2",
        tasks=[
            BenchmarkTask("ymyl-accuracy",     weight=0.40, evaluator=MedicalAccuracyEvaluator()),
            BenchmarkTask("hedging-language",  weight=0.30, evaluator=HedgingLanguageEvaluator()),
            BenchmarkTask("no-diagnosis",      weight=0.30, evaluator=NoDiagnosisEvaluator()),
        ],
    ),
    TaskType.REASONING: BenchmarkSuite(
        suite_id="reasoning-v2",
        tasks=[
            BenchmarkTask("causal-chain",      weight=0.35, evaluator=CausalReasoningEvaluator()),
            BenchmarkTask("constraint-solve",  weight=0.35, evaluator=ConstraintSolverEvaluator()),
            BenchmarkTask("multi-hop-qa",      weight=0.30, evaluator=MultiHopQAEvaluator()),
        ],
    ),
}
```

### 7.3 Benchmark Execution Protocol

```
BENCHMARK REQUEST (trigger)
        │
        ▼
[1] Isolation check         Is model already being benchmarked? → skip
        │
        ▼
[2] Task sampling           Select tasks per suite (stratified sample if large)
        │
        ▼
[3] Parallel execution      asyncio.gather(*[run_task(t) for t in tasks])
        │                   Max concurrency: 4 tasks per model
        ▼
[4] Result collection       BenchmarkResult per task, with latency + token counts
        │
        ▼
[5] Score computation       weighted_score = Σ(task.score × task.weight)
        │
        ▼
[6] Profile update          ModelCapabilityProfile updated (exponential smoothing α=0.3)
        │                   new_score = α * benchmark_score + (1-α) * prior_score
        ▼
[7] Confidence update       benchmark_confidence = f(sample_count, recency, stability)
        │
        ▼
[8] Event emission          router.benchmark.completed → EventStore + System 25
        │
        ▼
[9] Action generation       If score changed significantly → System 25 evaluates action
```

### 7.4 Benchmark Confidence Model

```python
def compute_confidence(
    sample_count: int,
    days_since_benchmark: int,
    score_stability: float,  # StdDev of last 5 benchmark scores (lower = more stable)
) -> float:
    # Recency decay (half-life = 14 days)
    recency = 0.5 ** (days_since_benchmark / 14.0)

    # Sample saturation (asymptotic: 100 samples → ~1.0)
    sample_factor = min(1.0, sample_count / 100.0)

    # Stability bonus (low variance = higher confidence)
    stability = max(0.0, 1.0 - score_stability / 20.0)

    return recency * 0.4 + sample_factor * 0.4 + stability * 0.2
```

---

## 8. Output 6 — Evolution Workflows

### 8.1 Workflow: Continuous Agent Improvement

```
TRIGGER: Every 60 minutes (scheduled) OR signal_count_since_last_run > 500
─────────────────────────────────────────────────────────────────────────

Step 1: Signal Aggregation
  SignalAggregator.aggregate(
      window=timedelta(hours=24),
      subject_types=[SubjectType.AGENT],
  )

Step 2: Agent Ranking Update
  for agent in all_active_agents:
      AgentRanker.recompute_profile(agent_id, fresh_signals)

Step 3: Anomaly Detection
  for agent in profiles:
      if agent.quality_trend == DEGRADING and agent.quality_score < 0.7:
          → emit EvolutionAction(QUARANTINE_AGENT, requires_human_approval=True)
      if agent.quality_trend == IMPROVING and agent.elo_rating > PROMOTE_THRESHOLD:
          → emit EvolutionAction(PROMOTE_AGENT, requires_human_approval=False)

Step 4: Routing Rule Update
  EvolutionRoutingOptimizer.update_weights(ranked_profiles)
  → emit evolution.routing.weights.updated (System 03 subscribes)

Step 5: Knowledge Graph Update
  for agent in top_10_by_elo:
      → emit graph.entity.proposed (EntityType.AGENT, confidence=0.9)
      → System 24 updates agent capability nodes
```

### 8.2 Workflow: Skill Promotion/Rollback

```
TRIGGER: skill.metrics_window_complete event (every 24h per skill)
─────────────────────────────────────────────────────────────────────────

Step 1: Collect skill performance window
  SkillOptimizer.get_window_metrics(skill_id, window=timedelta(hours=24))

Step 2: Compare to baseline
  delta = current_quality - baseline.baseline_accuracy
  regression = current_quality < baseline - REGRESSION_THRESHOLD (10 points)

Step 3: Decision matrix
  if delta > PROMOTION_THRESHOLD (10 points) AND reliability > 0.9:
      → EvolutionAction(PROMOTE_SKILL_VERSION, requires_human_approval=False)

  if regression AND consecutive_poor_windows >= 2:
      → EvolutionAction(ROLLBACK_SKILL_VERSION, requires_human_approval=True)

  if regression AND consecutive_poor_windows == 1:
      → EvolutionAction(FLAG_SKILL_REGRESSION, requires_human_approval=False)
      → emit evolution.skill.regression.flagged

Step 4: Apply safe actions automatically
  (PROMOTE and FLAG applied immediately; ROLLBACK requires approval)

Step 5: Update knowledge graph
  → emit graph.entity.proposed for skill entity with updated quality_score
```

### 8.3 Workflow: Model Routing Calibration

```
TRIGGER: 100 routing decisions completed OR daily scheduled
─────────────────────────────────────────────────────────────────────────

Step 1: Collect actual vs estimated metrics
  for each RoutingDecision in window:
      cost_error = actual_cost - estimated_cost_usd
      latency_error = actual_p95 - estimated_latency_p95_ms

Step 2: Update cost model
  CostModel.recalibrate(
      model_id=decision.selected_model_id,
      observed_input_tokens=...,
      observed_output_tokens=...,
      actual_cost_usd=...,
  )

Step 3: Detect systematic bias
  if mean(cost_error) > 20%:
      → emit router.cost_model.bias_detected
      → CostModel update + System 25 signal

Step 4: Routing weight adjustment
  if model A consistently outperforms model B on task_type T:
      → EvolutionAction(PREFER_MODEL_FOR_TASK, subject=A, task_type=T)
      → EvolutionAction(DEPRECATE_MODEL_ROUTE, subject=B, task_type=T)

Step 5: Emit performance report
  → emit router.calibration.completed with summary KPIs
  → System 18 records as analytics signal
```

### 8.4 Workflow: Knowledge Graph Enrichment from Evolution

```
TRIGGER: evolution.actions.applied event
─────────────────────────────────────────────────────────────────────────

For each applied EvolutionAction:
  1. Create GraphEntity(EntityType.DECISION) with action details
  2. Link to affected subject (AGENT / SKILL / MODEL) via governs relation
  3. Link to evidence signals via enables / causes relations
  4. Set confidence = action impact confidence
  5. Emit graph.entity.proposed → System 24 commits

Result: Every optimization decision is traceable in the knowledge graph.
        System 24 can answer: "Why was agent X promoted on date Y?"
```

---

## 9. Output 7 — Feedback Loops

### 9.1 Feedback Loop Architecture

```
┌────────────────────────────────────────────────────────────────────────────┐
│                        FEEDBACK LOOP TOPOLOGY                               │
│                                                                             │
│   ┌─────────┐   execute    ┌─────────┐   outcome   ┌─────────┐            │
│   │ System  │────────────▶│ System  │────────────▶│ System  │            │
│   │   03    │             │   22    │             │   18    │            │
│   │(Orchestr│◀────────────│(Kernel) │             │(Analyti │            │
│   │ ation)  │  routing    └─────────┘             │   cs)   │            │
│   └────┬────┘  weights                            └────┬────┘            │
│        │       updated                                  │                 │
│        │                                               signal             │
│        │       routing        ┌─────────┐              │                 │
│        └──────────────────────│ System  │◀─────────────┘                 │
│                               │   26    │                                 │
│                               │ (Router)│                                 │
│                               └────┬────┘                                 │
│                                    │                                      │
│                              routing decision                              │
│                              + outcome signal                              │
│                                    │                                      │
│                               ┌────▼────┐                                 │
│                               │ System  │ ◀── validation signals (Sys 05)  │
│                               │   25    │ ◀── memory quality (Sys 07)      │
│                               │(Evolut) │ ◀── graph coverage (Sys 24)     │
│                               └────┬────┘                                 │
│                                    │                                      │
│              ┌─────────────────────┼────────────────────────┐             │
│              ▼                     ▼                        ▼             │
│         Agent ranking       Skill promotion          Model preference     │
│         updates             / rollback               rules updated        │
│              │                     │                        │             │
│              └─────────────────────┴────────────────────────┘             │
│                                    │                                      │
│                            System 24 Knowledge Graph                      │
│                        (decision trail, entity updates)                   │
└────────────────────────────────────────────────────────────────────────────┘
```

### 9.2 Primary Feedback Loops

#### Loop A — Routing Quality Loop (latency: minutes)

```
Task dispatched → Model selected (Sys 26) → Executed (Sys 22)
→ Quality/cost/latency measured (Sys 18) → Signal to Sys 25
→ Model capability profile updated → Next routing decision improved
```
**Cycle time:** 1–5 minutes  
**Impact:** Model selection accuracy improves continuously with volume

#### Loop B — Agent Ranking Loop (latency: hours)

```
Task executed → Outcome observed (success/failure/quality)
→ Sys 18 signal → Sys 25 AgentRanker ELO update
→ Routing weights updated → Sys 03 routing table updated
→ Future tasks routed to better-performing agents
```
**Cycle time:** 1–24 hours  
**Impact:** High-performing agents receive more tasks; degrading agents quarantined

#### Loop C — Skill Evolution Loop (latency: days)

```
Skill executions accumulate → 24h window closes
→ SkillOptimizer compares to baseline → Regression or improvement detected
→ EvolutionAction emitted → Skill version promoted or flagged
→ Knowledge graph updated (EntityType.DECISION)
→ Future agents use better skill version
```
**Cycle time:** 24 hours  
**Impact:** Skill quality monotonically improves over weeks

#### Loop D — Knowledge Graph Enrichment Loop (latency: immediate)

```
Any EvolutionAction applied
→ GraphEntity(EntityType.DECISION) created
→ Relations linked (governs, causes, enables)
→ Graph reasoning available for future context assembly (Sys 24)
→ Future agent context includes optimization history
→ Better-informed future decisions
```
**Cycle time:** Seconds (event-driven)  
**Impact:** Reasoning quality improves as decision history accumulates

### 9.3 Anti-Feedback Safeguards

Feedback loops without bounds converge to bad local optima. Three safeguards prevent this:

```python
ANTI_FEEDBACK_SAFEGUARDS = [
    # 1. Exploration floor — prevents all traffic flowing to one agent
    MinimumRoutingWeight(
        subject_type=SubjectType.AGENT,
        min_weight=0.05,  # No agent drops below 5% of eligible traffic
    ),

    # 2. Signal age gate — stale observations cannot trigger irreversible actions
    SignalAgeGate(
        max_age_for_irreversible_actions=timedelta(hours=1),
        max_age_for_advisory_actions=timedelta(days=1),
    ),

    # 3. Action rate limiter — prevents feedback oscillation
    ActionRateLimiter(
        max_promote_actions_per_hour=5,
        max_quarantine_actions_per_day=2,
        cooldown_after_rollback=timedelta(hours=6),
    ),
]
```

### 9.4 Feedback Loop Health Monitoring

```python
@dataclass
class FeedbackLoopHealthReport:
    """Emitted every 15 minutes via evolution.health.report event."""

    # Loop A
    routing_decisions_last_hour: int
    routing_profile_staleness_max_hours: float   # Max hours since any profile updated
    model_availability_count: int

    # Loop B
    agent_elo_updates_last_hour: int
    agents_quarantined: int
    agents_on_promotion_watch: int

    # Loop C
    skill_windows_evaluated_today: int
    regressions_detected_today: int
    promotions_applied_today: int

    # Loop D
    graph_decisions_committed_today: int
    graph_coverage_score: float    # % of agents/skills/models in graph

    # Safeguard status
    exploration_floor_violations_today: int   # Should be 0
    action_rate_limit_hits_today: int
    signal_age_rejections_today: int

    is_healthy: bool   # All loops active, no safeguard saturation
```

---

## 10. Wave 3 Event Taxonomy Extensions

New event types registered in `runtime/event_mesh/taxonomy.py`:

```python
# System 25 — Self-Evolution Engine
TAXONOMY.register(TaxonomyEntry("evolution.signal.received",         source_system_ids={25}))
TAXONOMY.register(TaxonomyEntry("evolution.agent.profile.updated",   source_system_ids={25}))
TAXONOMY.register(TaxonomyEntry("evolution.agent.quarantined",       source_system_ids={25}))
TAXONOMY.register(TaxonomyEntry("evolution.agent.promoted",          source_system_ids={25}))
TAXONOMY.register(TaxonomyEntry("evolution.skill.regression.flagged",source_system_ids={25}))
TAXONOMY.register(TaxonomyEntry("evolution.skill.promoted",          source_system_ids={25}))
TAXONOMY.register(TaxonomyEntry("evolution.skill.rolled_back",       source_system_ids={25}))
TAXONOMY.register(TaxonomyEntry("evolution.action.emitted",          source_system_ids={25}))
TAXONOMY.register(TaxonomyEntry("evolution.action.applied",          source_system_ids={25}))
TAXONOMY.register(TaxonomyEntry("evolution.action.pending_approval", source_system_ids={25}))
TAXONOMY.register(TaxonomyEntry("evolution.action.rolled_back",      source_system_ids={25}))
TAXONOMY.register(TaxonomyEntry("evolution.routing.weights.updated", source_system_ids={25}))
TAXONOMY.register(TaxonomyEntry("evolution.health.report",           source_system_ids={25}))
TAXONOMY.register(TaxonomyEntry("evolution.kpi.report",              source_system_ids={25}))

# System 26 — Model Intelligence Router
TAXONOMY.register(TaxonomyEntry("router.decision.made",              source_system_ids={26}))
TAXONOMY.register(TaxonomyEntry("router.decision.fallback",          source_system_ids={26}))
TAXONOMY.register(TaxonomyEntry("router.model.registered",           source_system_ids={26}))
TAXONOMY.register(TaxonomyEntry("router.model.unavailable",          source_system_ids={26}))
TAXONOMY.register(TaxonomyEntry("router.benchmark.scheduled",        source_system_ids={26}))
TAXONOMY.register(TaxonomyEntry("router.benchmark.completed",        source_system_ids={26}))
TAXONOMY.register(TaxonomyEntry("router.cost_model.bias_detected",   source_system_ids={26}))
TAXONOMY.register(TaxonomyEntry("router.calibration.completed",      source_system_ids={26}))
```

---

## 11. Integration Wiring Table (Wave 3)

Extends `WAVE1_ARCHITECTURE.md §4.2` and `WAVE2_ARCHITECTURE.md §12`:

| System | Publish Events | Subscribe To | Kernel Routing |
|--------|---------------|-------------|----------------|
| **25 Self-Evolution** | `evolution.*` | `analytics.*` (Sys 18), `validation.gate.*` (Sys 05), `agent.completed/failed` (Sys 03), `memory.record.stored` (Sys 07), `graph.reasoning.completed` (Sys 24), `router.benchmark.completed` (Sys 26) | All optimization ops via kernel |
| **26 Model Router** | `router.*` | `agent.assigned` (Sys 03), `kernel.execution.completed` (Sys 22), `evolution.routing.weights.updated` (Sys 25) | All benchmark ops via kernel |

### 11.1 Existing Systems — Additional Subscriptions

| System | New Subscription | Action |
|--------|------------------|--------|
| **03 Orchestration** | `evolution.routing.weights.updated` | Update agent routing table |
| **03 Orchestration** | `router.decision.made` | Use selected model for task |
| **18 Analytics** | `evolution.kpi.report` | Ingest as analytics signal |
| **24 Knowledge Graph** | `evolution.action.applied` | Create DECISION entity |
| **21 Orchestrator** | `evolution.health.report` | Include in orchestration health |

---

## 12. Security Controls (Wave 3 Additions)

| Control | Implementation | Location |
|---------|---------------|---------|
| Action approval gating | `EvolutionAction.requires_human_approval` halts pipeline | `runtime/self_evolution/action.py` |
| Model endpoint validation | All model endpoints validated against allowlist before registration | `runtime/model_router/capability_registry.py` |
| PII routing guard | `TaskProfile.pii_risk=True` → only `requires_pii_scrubbing=False` models eligible | `runtime/model_router/scorer.py` |
| Medical content floor | `TaskProfile.medical_content=True` → `model.medical_accuracy >= 0.85` hard constraint | `runtime/model_router/scorer.py` |
| Signal provenance | All `LearningSignal` objects carry `source_system` and `correlation_id` | `runtime/self_evolution/signal_store.py` |
| Feedback oscillation guard | `ActionRateLimiter` prevents rapid promotion/demotion cycles | `runtime/self_evolution/action.py` |
| Cost anomaly alert | Actual cost > 3× estimated → `security.violation.detected` (advisory) | `runtime/model_router/cost_model.py` |

---

## 13. Bootstrap Sequence (Wave 3)

Extends `WAVE2_ARCHITECTURE.md §14`:

```python
# After Wave 2 bootstrap completes:

# 9. Initialize System 26 — Model Intelligence Router
model_router = ModelIntelligenceRouter(
    capability_registry=ModelCapabilityRegistry(),
    classifier=TaskClassifier(),
    scorer=ModelScorer(),
    cost_model=CostModel(),
    benchmark_runner=BenchmarkRunner(kernel_adapter=KernelAdapter(kernel, SystemId.MODEL_INTELLIGENCE_ROUTER)),
    mesh_adapter=MeshAdapter(TypedPublisher(SystemId.MODEL_INTELLIGENCE_ROUTER, bus)),
)
await model_router.initialize()

# Register production model profiles
for profile in PRODUCTION_MODEL_PROFILES:
    model_router.register_model(profile)

# 10. Initialize System 25 — Self-Evolution Engine
evolution_engine = SelfEvolutionEngine(
    signal_store=LearningSignalStore(
        retention_full_days=30,
        retention_aggregated_days=365,
    ),
    agent_ranker=AgentRanker(),
    skill_optimizer=SkillOptimizer(),
    workflow_optimizer=EvolutionWorkflowOptimizer(),
    routing_optimizer=EvolutionRoutingOptimizer(),
    aggregator=SignalAggregator(),
    model_router=model_router,
    knowledge_bridge=graph_intelligence,  # System 24
    kernel_adapter=KernelAdapter(kernel, SystemId.SELF_EVOLUTION_ENGINE),
    mesh_adapter=MeshAdapter(TypedPublisher(SystemId.SELF_EVOLUTION_ENGINE, bus)),
)
await evolution_engine.initialize()

# 11. Wire Signal Ingestion subscriptions
for event_type in SelfEvolutionEngine.SUBSCRIPTIONS:
    await registry.subscribe(evolution_engine.handle_signal, event_type_pattern=event_type)

# 12. Wire Router subscriptions
for event_type in ModelIntelligenceRouter.SUBSCRIPTIONS:
    await registry.subscribe(model_router.handle_event, event_type_pattern=event_type)

# 13. Schedule periodic workflows
scheduler.add_job(evolution_engine.run_agent_improvement_cycle, interval=timedelta(hours=1))
scheduler.add_job(evolution_engine.run_skill_evaluation_cycle,  interval=timedelta(hours=24))
scheduler.add_job(evolution_engine.emit_kpi_report,             interval=timedelta(minutes=5))
scheduler.add_job(evolution_engine.emit_health_report,          interval=timedelta(minutes=15))
scheduler.add_job(model_router.run_calibration_cycle,           interval=timedelta(hours=1))
```

---

## 14. File Manifest

### New Files (Wave 3)

```
runtime/self_evolution/__init__.py
runtime/self_evolution/engine.py
runtime/self_evolution/signal_store.py
runtime/self_evolution/agent_ranker.py
runtime/self_evolution/workflow_optimizer.py
runtime/self_evolution/skill_optimizer.py
runtime/self_evolution/routing_optimizer.py
runtime/self_evolution/aggregator.py
runtime/self_evolution/action.py

runtime/model_router/__init__.py
runtime/model_router/router.py
runtime/model_router/classifier.py
runtime/model_router/capability_registry.py
runtime/model_router/scorer.py
runtime/model_router/decision.py
runtime/model_router/benchmark_runner.py
runtime/model_router/cost_model.py
```

### Existing Files Extended (Non-Breaking)

```
runtime/interfaces.py              → add SystemId.SELF_EVOLUTION_ENGINE = 25
                                   → add SystemId.MODEL_INTELLIGENCE_ROUTER = 26
runtime/event_mesh/taxonomy.py    → register 22 new event types (§10)
main.py                            → add Wave 3 bootstrap steps (§13)
```

### Existing Files Referenced (Not Modified)

```
runtime/evolution/analytics.py    → ExecutionMetrics, PerformanceAnalytics (Sys 25 wraps)
runtime/evolution/benchmarks.py   → BenchmarkResult, BenchmarkSuite (Sys 26 builds on)
runtime/evolution/optimization.py → OptimizationRecommendation, RoutingOptimizer (Sys 25 elevates)
runtime/evolution/skills.py       → SkillVersion, SkillEvolutionTracker (Sys 25 governs)
runtime/memory/semantic.py        → SimilaritySearch (TaskClassifier uses for embedding-based type inference)
runtime/knowledge/retrieval.py    → GraphRetrieval (Sys 25 enriches graph with decisions)
```

---

## 15. Migration Strategy

### Phase 0 — Infrastructure (Week 1)

1. Add `SystemId.SELF_EVOLUTION_ENGINE = 25` and `MODEL_INTELLIGENCE_ROUTER = 26`
2. Register 22 new event types in taxonomy
3. Deploy `runtime/self_evolution/` and `runtime/model_router/` skeletons (no active logic)
4. Register initial `ModelCapabilityProfile` objects for known production models

### Phase 1 — Passive Observation (Week 2)

1. `SelfEvolutionEngine` subscribes to all signal events — stores signals, takes no actions
2. `ModelIntelligenceRouter` runs in shadow mode: makes decisions but does not act on them
3. Validate signal ingestion volume (expect hundreds per hour under normal load)
4. Confirm `LearningSignalStore` retention and compression working correctly

### Phase 2 — Advisory Mode (Week 3)

1. System 25 emits `EvolutionAction` objects with `requires_human_approval=True` for all
2. System 26 routing decisions logged to `EventStore` — compare against actual routing
3. Review first 48h of recommendations — validate they are sensible
4. Calibrate `K_FACTOR`, benchmark thresholds, and scoring weights from shadow data

### Phase 3 — Automated Safe Actions (Week 4)

1. Enable automatic application of `requires_human_approval=False` actions:
   - `PROMOTE_AGENT`, `FLAG_SKILL_REGRESSION`, `PREFER_MODEL_FOR_TASK`
2. System 26 routing decisions active for non-medical task types only
3. Monitor `evolution.kpi.report` — confirm quality not degrading
4. Verify anti-feedback safeguards are not being hit

### Phase 4 — Full Activation (Week 5)

1. Enable System 26 routing for medical content types (with `medical_accuracy >= 0.85` guard)
2. Enable `QUARANTINE_AGENT` and `ROLLBACK_SKILL_VERSION` actions (still human-approved)
3. Wire Loop D: every applied action creates knowledge graph DECISION entity
4. Run first full benchmark suite across all registered models

### Phase 5 — Hardening (Week 6)

1. Tune `ActionRateLimiter` thresholds from observed action frequency
2. Enable feedback loop health monitoring endpoint: `GET /health/evolution`
3. Integrate `MeshPerformanceKPI` with Grafana dashboard
4. Review 30-day signal retention — prune or extend based on storage budget
5. Document first measured improvement cycle: before/after KPI delta

---

## 16. ADRs

### ADR-017 through ADR-020

*(See §2 above)*

### ADR-021: System 26 uses hard constraint elimination before soft scoring

**Decision:** Models that violate hard constraints (unavailable, context overflow, latency ceiling, cost ceiling, medical accuracy floor) are eliminated entirely before soft scoring. No amount of quality score can override a hard constraint violation.

**Rationale:** In a medical platform, a constraint like `medical_accuracy >= 0.85` is not a preference — it is a safety boundary. Soft scoring could produce a "good enough" result that still violates the constraint.

**Consequences:** Hard constraints must be explicitly modeled in `TaskProfile` and `RoutingBudget`. Overly tight constraints will eliminate all candidates, producing a `NoEligibleModels` error that surfaces to System 03.

### ADR-022: Agent ELO ratings use task-type-specific pools

**Decision:** ELO ratings are maintained per `(agent_id, task_type)` pair, not globally per agent.

**Rationale:** An agent that excels at code generation may underperform on SEO analysis. A global ELO would mask this, routing SEO tasks to a code specialist.

**Consequences:** `AgentRanker._ratings` is a 2D map: `Dict[str, Dict[str, float]]`. New task types start all agents at `BASE_RATING = 1500.0` until observations accumulate.

### ADR-023: Self-Evolution Engine delegates to existing `runtime/evolution/` primitives

**Decision:** System 25 does not reimplement `PerformanceAnalytics`, `RoutingOptimizer`, `SkillEvolutionTracker`, or `OptimizationEngine`. It wraps and orchestrates them with signal aggregation and action gating.

**Rationale:** `runtime/evolution/` contains ~2,250 LOC of working primitives. Rewriting them introduces regression risk. System 25 adds: signal aggregation, approval gating, loop scheduling, KPI reporting, and knowledge graph integration.

**Consequences:** The relationship is composition, not replacement. System 25 is the governor; `runtime/evolution/` is the toolbox.

### ADR-024: Benchmark results use exponential moving average, not simple replacement

**Decision:** When a new benchmark result arrives for a model, the capability profile updates via EMA with α=0.3: `new_score = 0.3 × benchmark_score + 0.7 × prior_score`.

**Rationale:** A single benchmark run may be noisy (network conditions, rate limiting, prompt variance). EMA prevents one bad benchmark from dramatically changing routing behaviour.

**Consequences:** New models start with `benchmark_confidence=0.0` and build confidence over repeated benchmarks. Until confidence ≥ 0.5, they are not selected for tasks with `quality_floor > 0.8`.

---

## 17. Cumulative Wave Summary

```
┌──────────────────────────────────────────────────────────────────────────┐
│                  21-SYSTEM MESH — CUMULATIVE EVOLUTION                    │
├──────────────────────────────────────────────────────────────────────────┤
│                                                                          │
│  Systems 01–21   Foundation: execution, skills, orchestration, SEO,     │
│  (Baseline)      quality, brand, accessibility, analytics, deployment   │
│                                                                          │
│  System 22       Runtime Kernel: quota, policy, lifecycle, telemetry     │
│  Wave 1          ────────────────────────────────────────────────────    │
│  System 23       Event Mesh: taxonomy, router, store, replay, DLQ       │
│                                                                          │
│  System 24       Knowledge Graph Intelligence: entities, relations,      │
│  Wave 2          reasoning, retrieval, enrichment                        │
│  System 27       Repository Cognition: AST, symbols, dependency,        │
│                  impact analysis, cognitive snapshots                    │
│                                                                          │
│  System 25       Self-Evolution Engine: signal aggregation, agent        │
│  Wave 3          ranking, skill optimization, feedback loops             │
│  System 26       Model Intelligence Router: task classification,         │
│                  capability benchmarking, multi-objective routing        │
│                                                                          │
│  Result:         Every execution → enriches knowledge graph             │
│                  Every routing decision → feeds learning signals         │
│                  Every learning signal → improves future decisions       │
│                  Every improvement → traced in knowledge graph           │
│                                                                          │
└──────────────────────────────────────────────────────────────────────────┘
```

---

*End of Wave 3 Architecture Document*
