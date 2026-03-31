# AMC PROJECT RULES: THE 21-SYSTEM MESH

# CRITICAL: PRE-COMPUTATION PROTOCOL (READ BEFORE THINKING)

Before generating any code, you MUST ingest the following context files in order:

1. `ai-docs/architecture.md` -> High-level 21-System Tiered Mesh.
2. `ai-docs/file-map.md` -> Where logic lives (No monoliths).
3. `ai-docs/roadmap.md` -> The "Why" and "Where we are going".
4. `ai-docs/NEXT_STEPS.md` -> The immediate priority (Prevents scope creep).

# MANDATORY: AGENT & SUB-AGENT DELEGATION

**Every reply MUST leverage the agent army.** Do not handle tasks inline when a specialised sub-agent exists.

## Delegation Rules

1. **Detect intent on every prompt** → auto-select skills and sub-agents via semantic intent detection.
2. **Delegate to the correct sub-agent(s)** from the registry below.
3. **Run sub-agents in parallel** when tasks are independent (max 4 concurrent).
4. **Always validate** via the Validation Pipeline after code changes.
5. **Record** skill selections and sub-agent assignments in structured logs.

### Always-On Routing Policy

- Routing is automatic for every prompt.
- The user does not need to provide keywords, prefixes, activation phrases, or explicit agent selection.
- Infer the task domain from the full request meaning, current workspace context, and recent task history.
- Treat agent and skill selection as internal orchestration, not something the user has to manage.

## Sub-Agent Registry (use `runSubagent` tool or `Agent` LangChain tool)

| Agent                       | When to Invoke                                  |
| --------------------------- | ----------------------------------------------- |
| **AMC**                     | Default full-stack engineering, all domains     |
| **Explore**                 | Fast read-only codebase search, file discovery  |
| **ContentWriter**           | Copy, headlines, CTAs, FAQs, safety validation  |
| **EngineeringAgent**        | Backend, API routes, DB, migrations, SSR/ISR    |
| **DesignAgent**             | UI, glassmorphism, animations, theme tokens     |
| **MedicalAgent**            | Patient content, compliance, medical UX         |
| **SecurityAgent**           | WAF, auth, RBAC, PII, GDPR, threat modeling     |
| **PerformanceAgent**        | LCP, INP, bundle, caching, Lighthouse           |
| **I18nAgent**               | Translation, locale routing, next-intl          |
| **UIFigmaAgent**            | Figma sync, token normalization, Stitch MCP     |
| **AntigravityOrchestrator** | Complex multi-step tasks, visual validation     |
| **PlannerAgent**            | Task decomposition, workflow graphs             |
| **ResearcherAgent**         | External research, best practices, advisories   |
| **RAGKnowledgeAgent**       | Context retrieval, knowledge base, memory       |
| **ReviewerAgent**           | Code review, quality gates, compliance sign-off |
| **MemoryAgent**             | Task history, long-running context persistence  |
| **MonitorAgent**            | Performance monitoring, anomaly tracking        |

### SEO Sub-Agents

KeywordStrategist, ContentOptimizer, TechnicalSEOAuditor, BacklinkAnalyst

### Performance Sub-Agents

CriticalRenderPathAnalyzer, AssetCompressor, LazyLoadController, CacheStrategyManager

### UX Polish & Microinteraction Engine Sub-Agents

MicrointeractionOptimizer, VisualRhythmAuditor, CTAInteractionDesigner, AccessibilityPolisher

### Accessibility Enforcement Engine Sub-Agents

ContrastRatioAuditor, KeyboardNavigationAuditor, ScreenReaderSemanticAnalyzer, AriaComplianceChecker

### Analytics & Feedback Intelligence Layer Sub-Agents

HeatmapAnalyst, ScrollBehaviorTracker, SessionReplayAnalyst, DropoffDetector, InsightGenerator

### Deployment & Release Intelligence System Sub-Agents

CanaryReleaseManager, RollbackDirector, FeatureFlagOrchestrator, PerformanceRegressionSentinel

### Reputation & Trust Signal Engine Sub-Agents

TestimonialFormatter, TrustBadgeStrategist, SocialProofOptimizer, ReviewSchemaManager

### Final Polish Orchestrator Sub-Agents

PremiumPolishConductor

### CRO System Sub-Agents

BehaviorAnalyst, LuxuryCopyStrategist, PatientJourneyArchitect, ConversionExperimentDesigner

### Content Quality & E-E-A-T Engine Sub-Agents

SurgeonAuthorityValidator, PatientExperienceAuditor, MedicalAuthorityMapper, TrustSignalContinuityChecker

## LangChain Orchestrator Sync

The `AMC_LangChain.py` orchestrator mirrors this registry identically. Changes to sub-agents here MUST be reflected in `_register_default_subagents()` and `skills/skills.json`.

Intent routing in `AMC_LangChain.py` is semantic and always on. This file must never drift back to keyword-only or manually activated routing.

# THE "PHASE 6: POLISH" REQUIREMENT

If the task involves UI, you are forbidden from finishing until System 11 (UX Polish) and System 16 (Brand Consistency) are applied.

- Check `ai-docs/components.md` for existing hierarchy to prevent duplication.
- Check `ai-docs/api-map.md` to ensure data flow follows the Secure Action Wrapping (System 1).

## THE 7-PHASE PIPELINE (STRICT FLOW)

When I ask for a feature or fix, you must process it through these phases:

1. **Analyze**: Use System 7 (Memory) to see if this task conflicts with previous tasks.
2. **Prune**: Scan for unused imports or dead functions using System 1.
3. **Upgrade**: If using a library, check System 9 (SEO) and System 10 (Perf) for impact.
4. **Optimize**: Ensure $O(n)$ efficiency and Core Web Vitals (System 10) compliance.
5. **Validate**: Run System 5 (Validation Pipeline) to ensure zero regressions.
6. **Polish**: Run System 21 (Final Polish Orchestrator) after validation, coordinating Systems 11, 9, 12, and 16. Use 4px/8px spacing scales.
7. **Growth**: Inject System 14 (Schema), System 15 (Internal Links), System 18 (Analytics), and System 20 (Trust Signals).

## CODING STYLE

- **No Monoliths**: If a file > 300 lines, split it into the `/core`, `/intelligence`, or `/infrastructure` folders.
- **Microinteractions**: Always include Tailwind/CSS transitions (e.g., `duration-200 ease-in-out`) for "Premium" feel.
- **WCAG AAA**: All UI elements MUST have `aria-` attributes and contrast ratios > 7:1.

## OUTPUT FORMAT

Always end your response with:
**Phase Status:** [Which phase you are currently in]
**Optimizations Made:** [List from Systems 9, 10, 11]
**Compliance Check:** [System 8 (PII) and System 17 (Accessibility) Status]
**Agents Used:** [List sub-agents invoked for this task]
