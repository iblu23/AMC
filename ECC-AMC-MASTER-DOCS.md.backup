# ECC × AMC — Master Documentation & Context Reduction Reference

This file specifies the pre-computation protocol that must be followed before generating any code. Before thinking, read the files in this exact order:

1. This file (ECC-AMC-MASTER-DOCS.md) - Single-file context reduction layer
2. ai-docs/KNOWLEDGE_GRAPH_SUMMARY.md - Graph audit snapshot
3. ai-docs/architecture.md - High-level 21-System Tiered Mesh
4. ai-docs/file-map.md - Where logic lives (No monoliths)
5. ai-docs/roadmap.md - The "Why" and "Where we are going"
6. ai-docs/NEXT_STEPS.md - The immediate priority (Prevents scope creep)

**Version:** ECC 1.9.0 + AMC 2026.04.22  
**Repository:** `/home/iblu/everything-claude-code`  
**AMC Platform:** `/home/iblu/AMC`  
**Purpose:** Single-file context reduction layer. Load this instead of scanning both repos individually.

---

## Table of Contents

1. [System Identity](#1-system-identity)
2. [Priority Hierarchy](#2-priority-hierarchy)
3. [AMC 21-System Mesh](#3-amc-21-system-mesh)
4. [7-Phase Pipeline](#4-7-phase-pipeline)
5. [State Machine Protocol](#5-state-machine-protocol)
6. [Agent Registry — AMC Domain](#6-agent-registry--amc-domain)
7. [Agent Registry — ECC Engineering](#7-agent-registry--ecc-engineering)
8. [AMC Sub-Agent Army](#8-amc-sub-agent-army)
9. [Skill Registry — AMC skills.json (33 skills)](#9-skill-registry--amc-skillsjson-33-skills)
10. [Skill Registry — ECC Domain Skills](#10-skill-registry--ecc-domain-skills)
11. [Automatic Skill Routing](#11-automatic-skill-routing)
12. [AMC Architecture & File Map](#12-amc-architecture--file-map)
13. [AMC Design System](#13-amc-design-system)
14. [Medical Compliance Rules](#14-medical-compliance-rules)
15. [Brand Voice](#15-brand-voice)
16. [Security Architecture](#16-security-architecture)
17. [Performance Targets](#17-performance-targets)
18. [ECC × AMC Integration Map](#18-ecc--amc-integration-map)
19. [Hooks Wiring](#19-hooks-wiring)
20. [Commands Reference](#20-commands-reference)
21. [Drift Risks & Known Mismatches](#21-drift-risks--known-mismatches)
22. [Active Priorities (NEXT_STEPS)](#22-active-priorities-next_steps)

---

## 1. System Identity

### ECC (Everything Claude Code)

Production-ready AI coding plugin providing **38 engineering agents**, **156 workflow skills**, **72 commands**, and automated hook workflows for software development.

### AMC (Luxury Medical Platform)

Next.js 16 luxury medical platform orchestrated by a **21-System Mesh** Python orchestrator, with a glassmorphism design system, medical compliance layer, and LangChain-based sub-agent army.

### Combined System

Together: **45 agents**, **21 AMC subsystems**, **116 sub-agents**, **6 AMC domain skills + 33 skills.json + 156 ECC skills**, ECC hooks wired into AMC via `CLAUDE_PLUGIN_ROOT`.

### AMC Platform Stack (DO NOT CHANGE)

| Layer    | Technology                                                               |
| -------- | ------------------------------------------------------------------------ |
| Frontend | Next.js 16.2.1 App Router, TypeScript 5.9.3 (strict), TailwindCSS 3.4.19 |
| Runtime  | React 19.2.4                                                             |
| State    | @tanstack/react-query 5.90.20, zustand 5.0.11                            |
| 3D       | three 0.183.2 + @react-three/fiber 9.5.0 + @react-three/drei 10.7.7      |
| Backend  | Next route handlers, `src/server` (controllers/services/repositories)    |
| Database | PostgreSQL via Neon + pg 8.18.0 + Drizzle ORM 0.45.1                     |
| i18n     | next-intl 4.8.3 (locales: pl, en, de)                                    |
| Observe  | @sentry/nextjs 10.46.0 + OpenTelemetry                                   |

---

## 2. Priority Hierarchy

When rules conflict, resolve in this order:

```
1. Medical safety (AMC)            — non-negotiable, highest
2. Security / GDPR / HIPAA (both)  — never compromise
3. DESIGN.md visual authority (AMC) — overrides ECC generic UI heuristics
4. ECC engineering rules            — TypeScript strict, immutability, 80% coverage
5. AMC 7-Phase Pipeline             — orchestration sequence
6. ECC agent routing                — coding infrastructure and hooks
7. AMC brand voice                  — tone and CTA language
```

**The three non-negotiables:** Medical safety · DESIGN.md · Security/GDPR.

---

## 3. AMC 21-System Mesh

### Core Cluster — The Cognitive Engine (Systems 1, 2, 3, 6, 7)

| #   | Name                           | Module                      | Purpose                                                                                                                                                                                                                                    |
| --- | ------------------------------ | --------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| 1   | Secure Tool Action Wrapping    | `core/agent_core.py`        | Wraps every tool invocation with input validation, output sanitisation, audit-trail logging; hardened sandbox (symlink-escape + NUL-byte + absolute-path rejection); shell-composition guard; CRITICAL-risk gating on sub-agent delegation |
| 2   | Dynamic Skill Registry         | `core/reasoning_engine.py`  | Loads, scores, selects skills from skills.json using embedding similarity + keyword boosting                                                                                                                                               |
| 3   | Sub-Agent Orchestration Engine | `core/tool_orchestrator.py` | Dispatches tasks to sub-agents; parallel execution (max 4), retry with exponential back-off (max 3)                                                                                                                                        |
| 6   | Standardized Prompt Templating | `core/reasoning_engine.py`  | Enforces CoT/ReACT formatting; captures intent, context, constraints                                                                                                                                                                       |
| 7   | Persistent Memory & Context    | `core/memory_system.py`     | TaskHistory store; persists to `db/task_history.json`; mirrors to vector store                                                                                                                                                             |

### Growth Cluster — Revenue & Engagement (Systems 9, 12, 13, 14, 15, 20)

| #   | Name                             | Module                 | Purpose                                                                                                                                                                                                                                |
| --- | -------------------------------- | ---------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 9   | SEO Intelligence Engine          | `growth/seo_engine.py` | Keyword clustering, content optimisation, technical SEO, backlink analysis                                                                                                                                                             |
| 12  | CRO System                       | `growth/cro_system.py` | Consultation funnel, concierge CTA, trust sequencing, luxury experiment design                                                                                                                                                         |
| 13  | Content Quality & E-E-A-T        | `growth/cro_system.py` | Surgeon authority, patient experience, trust continuity, premium content scoring                                                                                                                                                       |
| 14  | Structured Data / Schema         | `growth/seo_engine.py` | Generates MedicalProcedure, FAQPage, LocalBusiness, speakable JSON-LD                                                                                                                                                                  |
| 15  | Internal Linking Graph Optimizer | `growth/seo_engine.py` | Directed weighted graph shaping authority to consultation surfaces; weighted + personalized PageRank, anchor diversity, orphan adoption, cannibalization detection, corridor routing, YMYL compliance, cluster budgets (15 sub-agents) |
| 20  | Trust Signal Generator           | `growth/cro_system.py` | Social proof, credential badges, certifications, review aggregation                                                                                                                                                                    |

### Polish Cluster — Premium Experience (Systems 11, 16, 17)

| #   | Name                                 | Module                        | Purpose                                                                             |
| --- | ------------------------------------ | ----------------------------- | ----------------------------------------------------------------------------------- |
| 11  | UX Polish & Microinteraction Engine  | `polish/brand_consistency.py` | Premium interaction polish — hover/focus/loading transitions, CTA rhythm            |
| 16  | Brand Consistency & Visual Identity  | `polish/brand_consistency.py` | Enforces 4px/8px spacing grid, AMC semantic colour palette, GlassPanel L0–L5        |
| 17  | Accessibility Enforcement (WCAG AAA) | `polish/accessibility.py`     | Contrast ≥7:1, aria-\* on all interactive elements, focus, keyboard, reduced-motion |

### Infrastructure Cluster — Operational Shield (Systems 4, 5, 8, 10, 18, 19)

| #   | Name                                | Module                                 | Purpose                                                                                                                                                                                                                              |
| --- | ----------------------------------- | -------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| 4   | Structured Operation Logging        | `infrastructure/analytics_intel.py`    | Schema v2.0 dual logs (human/JSON); correlation IDs; causal call linkage; tamper-evident chain hashing; policy decision audit trail; GDPR/HIPAA/PL-medical retention tiers; deep PII redaction; ring-buffer eviction; error taxonomy |
| 5   | Validation Pipeline                 | `infrastructure/deployment_manager.py` | typecheck → lint → build → test; zero regressions required                                                                                                                                                                           |
| 8   | Security & Compliance Enforcement   | `infrastructure/security_layer.py`     | PII scrubbing, secret redaction, dangerous-command blocking, GDPR compliance                                                                                                                                                         |
| 10  | Core Web Vitals & Performance       | `infrastructure/performance.py`        | LCP < 1.8s, CLS < 0.1, INP < 200ms, 60fps; critical CSS, asset compression, cache strategy                                                                                                                                           |
| 18  | Real-time Monitoring & Alerts       | `infrastructure/monitoring_alerts.py`  | Latency tracking, anomaly detection, approval-rate monitoring                                                                                                                                                                        |
| 19  | Cost Governance & Resource Tracking | `infrastructure/cost_governance.py`    | Token usage, compute-cost estimation, resource budgeting per task                                                                                                                                                                    |

### Orchestrator — Meta-System (System 21)

| #   | Name                      | Module    | Purpose                                                                            |
| --- | ------------------------- | --------- | ---------------------------------------------------------------------------------- |
| 21  | Final Polish Orchestrator | `main.py` | Top-level completion gatekeeper; sequences all 21 systems through 7-Phase Pipeline |

**Known drift in `main.py`:** `ToolOrchestrator` is registered at system ID `0` (unregistered in the documented mesh). System 15 is mapped twice (InternalLinkingOptimizer + PersonalizationEngine). System 20 maps to `EngagementTracker` in Python, not the documented Trust Signal Engine. Do not silently normalize — flag when task-relevant.

---

## 4. 7-Phase Pipeline

Every feature, fix, or change MUST flow through all 7 phases in order. Skipping is a governance violation.

| Phase | Name         | System     | Action                                                                                                    |
| ----- | ------------ | ---------- | --------------------------------------------------------------------------------------------------------- |
| 1     | **Analyze**  | 7          | Check memory for conflicts. Read `ai-docs/architecture.md`, `file-map.md`, `roadmap.md`, `NEXT_STEPS.md`. |
| 2     | **Prune**    | 1          | Scan for unused imports, dead functions, orphaned files.                                                  |
| 3     | **Upgrade**  | 9, 10      | Check SEO and Perf impact of library changes. Verify dependency compatibility.                            |
| 4     | **Optimize** | 10         | Ensure O(n) efficiency. Profile critical render path. Core Web Vitals compliance.                         |
| 5     | **Validate** | 5          | `npm run typecheck && npm run lint && npm run build && npm run test`. Zero regressions.                   |
| 6     | **Polish**   | 11, 16, 17 | Apply UX Polish, Brand Consistency (8px grid), WCAG AAA. UI Completion Gate required.                     |
| 7     | **Growth**   | 14, 15     | Inject Schema.org structured data. Optimize internal links. Verify E-E-A-T signals.                       |

### Pre-Computation Protocol (Phase 1)

Before generating any code, read these files first:

```
1. ai-docs/architecture.md    → 21-System Tiered Mesh
2. ai-docs/file-map.md        → Where logic lives (no monoliths)
3. ai-docs/roadmap.md         → The Why
4. ai-docs/NEXT_STEPS.md      → Current priorities (prevents scope creep)
```

---

## 5. State Machine Protocol

Before ANY task execution, declare cluster and phase:

```
═══════════════════════════════════════════════
Cluster: <Core | Growth | Polish | Infrastructure | Orchestrator>
Phase:   <1 | 2 | 3 | 4 | 5 | 6 | 7>
Systems: <comma-separated system IDs>
ECC Agents: <which ECC agents active>
═══════════════════════════════════════════════
```

### Mandatory Output Footer

Every response ends with:

```
**Cluster:** [Active Cluster]
**Phase Status:** [1-7]
**Systems Engaged:** [IDs]
**ECC Agents Used:** [ECC agents invoked]
**AMC Agents Used:** [AMC agents invoked]
**Optimizations:** [Systems 9, 10, 11]
**Compliance Check:** [System 8 PII + System 17 Accessibility]
**UI Gate:** [PASS / FAIL / N-A]
**Build Status:** [typecheck ✓ | lint ✓ | build ✓]
```

### UI Completion Gate (Non-Negotiable for UI tasks)

```
┌─────────────────────────────────────────────────┐
│ UI COMPLETION GATE                              │
├─────────────────────────────────────────────────┤
│ System 16 (8px Spacing):   [PASS / FAIL]        │
│ Violations:                [count / none]        │
│                                                 │
│ System 17 (WCAG AAA):      [PASS / FAIL]        │
│ Violations:                [count / none]        │
│                                                 │
│ Gate Result: [PASS → complete | FAIL → blocked] │
└─────────────────────────────────────────────────┘
```

---

## 6. Agent Registry — AMC Domain

| Agent                   | Model  | Purpose                                       | When to Use                                 |
| ----------------------- | ------ | --------------------------------------------- | ------------------------------------------- |
| `amc-agent`             | opus   | Full-stack principal, 21-System Mesh          | All AMC engineering, default for AMC tasks  |
| `amc-design-agent`      | sonnet | Glassmorphism UI, DESIGN.md token enforcement | UI components, design tokens, animations    |
| `amc-medical-agent`     | sonnet | Medical compliance, patient content, YMYL     | Patient pages, copy, consultation flows     |
| `amc-security-agent`    | opus   | WAF, JWT, Argon2, GDPR/HIPAA, PII             | Security audits, auth changes, medical data |
| `amc-performance-agent` | sonnet | LCP/INP/CLS, WebGL, Lighthouse, bundles       | Core Web Vitals fixes, 3D performance       |
| `amc-seo-agent`         | sonnet | Schema.org, procedure-location SEO, E-E-A-T   | Structured data, sitemap, keyword strategy  |
| `amc-cro-agent`         | sonnet | Consultation funnels, luxury CTA copy         | Landing pages, conversion optimization      |
| `amc-i18n-agent`        | sonnet | next-intl, pl/en/de locale routing            | Translations, locale routing, parity audit  |

---

## 7. Agent Registry — ECC Engineering

### Planning & Architecture

| Agent            | Purpose                     | When to Use                   |
| ---------------- | --------------------------- | ----------------------------- |
| `planner`        | Phased implementation plans | Complex features, refactoring |
| `architect`      | System design, scalability  | Architectural decisions       |
| `chief-of-staff` | Multi-agent coordination    | High-level orchestration      |

### Code Review

| Agent                 | Language/Domain   | When to Use                        |
| --------------------- | ----------------- | ---------------------------------- |
| `code-reviewer`       | General           | After writing/modifying any code   |
| `typescript-reviewer` | TypeScript/JS     | AMC frontend and backend           |
| `python-reviewer`     | Python            | AMC orchestrator files             |
| `database-reviewer`   | PostgreSQL        | Schema design, Drizzle ORM queries |
| `security-reviewer`   | Any               | Before commits, sensitive code     |
| `go-reviewer`         | Go                | Go projects                        |
| `java-reviewer`       | Java/Spring Boot  | Java projects                      |
| `kotlin-reviewer`     | Kotlin/Android    | Kotlin projects                    |
| `rust-reviewer`       | Rust              | Rust projects                      |
| `cpp-reviewer`        | C++               | C++ projects                       |
| `csharp-reviewer`     | C#                | C# projects                        |
| `flutter-reviewer`    | Flutter/Dart      | Flutter projects                   |
| `healthcare-reviewer` | Healthcare domain | Medical platform code              |

### Build Resolvers

| Agent                    | Target                |
| ------------------------ | --------------------- |
| `build-error-resolver`   | TypeScript/JS/Next.js |
| `go-build-resolver`      | Go                    |
| `java-build-resolver`    | Java/Maven/Gradle     |
| `kotlin-build-resolver`  | Kotlin/Gradle         |
| `rust-build-resolver`    | Rust                  |
| `cpp-build-resolver`     | C++                   |
| `dart-build-resolver`    | Dart/Flutter          |
| `pytorch-build-resolver` | PyTorch/CUDA          |

### Testing, Quality & Ops

| Agent                   | Purpose                                     |
| ----------------------- | ------------------------------------------- |
| `tdd-guide`             | TDD workflow (RED → GREEN → REFACTOR)       |
| `e2e-runner`            | Playwright E2E testing                      |
| `refactor-cleaner`      | Dead code cleanup, technical debt           |
| `doc-updater`           | Documentation and codemaps                  |
| `docs-lookup`           | API/docs lookup via Context7                |
| `performance-optimizer` | General performance optimization            |
| `harness-optimizer`     | Harness config reliability and cost         |
| `loop-operator`         | Autonomous loop execution, stall monitoring |
| `opensource-forker`     | Fork and adapt OSS projects                 |
| `opensource-packager`   | Package for distribution                    |
| `opensource-sanitizer`  | Clean OSS for internal use                  |
| `gan-generator`         | GAN model generation                        |
| `gan-evaluator`         | GAN evaluation                              |
| `gan-planner`           | GAN planning                                |

---

## 8. AMC Sub-Agent Army

Max concurrent: 4 (most agents) | 2 (UIFigmaAgent, AntigravityOrchestrator, RAGKnowledgeAgent, ReviewerAgent, MemoryAgent, MonitorAgent, PremiumPolishConductor)

### Primary Platform Agents

`AMC` · `Explore` · `ContentWriter` · `EngineeringAgent` · `DesignAgent` · `MedicalAgent` · `SecurityAgent` · `PerformanceAgent` · `I18nAgent` · `UIFigmaAgent` · `AntigravityOrchestrator` · `PlannerAgent` · `ResearcherAgent` · `RAGKnowledgeAgent` · `ReviewerAgent` · `MemoryAgent` · `MonitorAgent`

### SEO Sub-Agents

`KeywordStrategist` · `ContentOptimizer` · `TechnicalSEOAuditor` · `BacklinkAnalyst` · `AnswerEngineOptimizer` · `EntityGraphArchitect` · `SchemaGraphEngineer` · `MultilingualSEOOrchestrator` · `YMYLComplianceAuditor` · `TopicalAuthorityArchitect` · `InternalLinkPlanner` · `SERPFeatureTargeter` · `LocalSEOManager` · `ContentDecayMonitor` · `CompetitorIntelligenceAgent` · `LogFileAnalyst`

### Performance Sub-Agents

`CriticalRenderPathAnalyzer` · `AssetCompressor` · `LazyLoadController` · `CacheStrategyManager` · `ResourceHintOrchestrator` · `FontStrategyTuner` · `ThirdPartyFacadeBroker` · `SpeculationRulesPlanner` · `LongTaskBudgeter` · `BFCacheEligibilityAuditor` · `RUMTelemetryCorrelator` · `ViewTransitionChoreographer`

### UX Polish Sub-Agents

`MicrointeractionOptimizer` · `VisualRhythmAuditor` · `CTAInteractionDesigner` · `AccessibilityPolisher` · `MotionChoreographer` · `HapticFeedbackDesigner` · `AuditoryDesignCurator` · `GestureVocabularyArchitect` · `CognitiveAccessibilityReviewer` · `VestibularSafetyAuditor` · `CopyToneCalibrator` · `EmptyLoadingErrorChoreographer` · `TrustSignalPlacementAnalyst` · `GlassMaterialHonestyReviewer` · `LocaleFeelCalibrator` · `FocusManagementEngineer` · `KeyboardShortcutArbiter` · `LoAFInteractionCorrelator` · `CalmModeOrchestrator` · `ModeratedUsabilitySynthesist`

### Accessibility Sub-Agents

`ContrastRatioAuditor` · `KeyboardNavigationAuditor` · `ScreenReaderSemanticAnalyzer` · `AriaComplianceChecker`

### CRO Sub-Agents

`BehaviorAnalyst` · `LuxuryCopyStrategist` · `PatientJourneyArchitect` · `ConversionExperimentDesigner`

### E-E-A-T Sub-Agents

`SurgeonAuthorityValidator` · `PatientExperienceAuditor` · `MedicalAuthorityMapper` · `TrustSignalContinuityChecker`

### Analytics Sub-Agents

`HeatmapAnalyst` · `ScrollBehaviorTracker` · `SessionReplayAnalyst` · `DropoffDetector` · `InsightGenerator`

### Structured Data Sub-Agents

`StructuredDataGenerator` · `SchemaValidator` · `OpenGraphBuilder` · `EntityExtractor`

### Internal Linking Sub-Agents (15)

`TopicClusterModeler` · `LinkEquityCalculator` · `AnchorTextGenerator` · `OrphanPageDetector` · `GraphTopologyAuditor` · `CannibalizationDetector` · `CorridorLateralRouter` · `AnchorDiversityMonitor` · `ClusterBudgetEnforcer` · `ConsultationPathwayAuditor` · `LinkHygieneOfficer` · `ContextualInsertionStrategist` · `YMYLAnchorComplianceReviewer` · `OrphanAdoptionPlanner` · `LinkGraphExporter`

### Brand Consistency Sub-Agents

`ColourTokenAuditor` · `TypographyAuditor` · `SpacingGridAuditor` · `IconStyleAuditor` · `GradientComplianceAuditor` · `AnimationComplianceAuditor`

### Trust Signal Sub-Agents

`TestimonialFormatter` · `TrustBadgeStrategist` · `SocialProofOptimizer` · `ReviewSchemaManager`

### Deployment Sub-Agents

`CanaryReleaseManager` · `RollbackDirector` · `FeatureFlagOrchestrator` · `PerformanceRegressionSentinel`

### Final Polish

`PremiumPolishConductor`

---

## 9. Skill Registry — AMC skills.json (33 skills)

All 33 skills have 32-dimensional deterministic embedding vectors. Risk-aware routing via `skill_risk_map`.

| Skill ID                          | Risk   | Domain                                                                                                                                             | Delegates To                                                      |
| --------------------------------- | ------ | -------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------- |
| `headline_generator`              | low    | Luxury medical headlines                                                                                                                           | ContentWriter                                                     |
| `cta_optimizer`                   | low    | Premium CTA copy                                                                                                                                   | ContentWriter                                                     |
| `faq_generator`                   | low    | Patient treatment FAQs                                                                                                                             | MedicalAgent                                                      |
| `safety_validator`                | medium | Medical compliance audit                                                                                                                           | MedicalAgent, ReviewerAgent                                       |
| `code_analysis`                   | low    | Codebase search, pattern analysis                                                                                                                  | AMC, Explore                                                      |
| `file_editing`                    | high   | Safe file edits with backup                                                                                                                        | AMC, EngineeringAgent                                             |
| `terminal_execution`              | high   | Sandboxed command execution                                                                                                                        | AMC, EngineeringAgent                                             |
| `database_management`             | high   | Drizzle ORM, migrations, queries                                                                                                                   | AMC, EngineeringAgent                                             |
| `security_audit`                  | high   | WAF, auth, vulnerability assessment                                                                                                                | AMC, SecurityAgent                                                |
| `performance_optimization`        | medium | Lighthouse, LCP, bundle, caching                                                                                                                   | AMC, PerformanceAgent                                             |
| `design_system`                   | medium | Glassmorphism, theme, UI components                                                                                                                | AMC, DesignAgent                                                  |
| `seo_optimization`                | medium | Schema.org, meta, location SEO                                                                                                                     | AMC, Explore                                                      |
| `i18n_management`                 | medium | next-intl, pl/en/de locales                                                                                                                        | AMC, I18nAgent                                                    |
| `testing`                         | low    | Vitest, Playwright, E2E                                                                                                                            | AMC, Explore                                                      |
| `task_management`                 | low    | Multi-step workflow coordination                                                                                                                   | AMC                                                               |
| `amc_engineering`                 | high   | SSR/ISR, DB, full-stack architecture                                                                                                               | AMC, EngineeringAgent                                             |
| `amc_design`                      | medium | Glassmorphism, GSAP, three.js, Figma                                                                                                               | DesignAgent, UIFigmaAgent                                         |
| `amc_medical`                     | medium | Medical UX, compliance, branding                                                                                                                   | MedicalAgent                                                      |
| `amc_security`                    | high   | WAF, RBAC, Argon2, GDPR, TOTP                                                                                                                      | SecurityAgent                                                     |
| `amc_performance`                 | medium | LCP, INP, Redis/Upstash, CDN                                                                                                                       | PerformanceAgent                                                  |
| `antigravity_orchestrator`        | high   | Multi-step coordination, visual validation                                                                                                         | AntigravityOrchestrator                                           |
| `ui_figma_pipeline`               | medium | Figma sync, token normalization                                                                                                                    | UIFigmaAgent                                                      |
| `ux_polish`                       | medium | Microinteractions, rhythm, CTA polish                                                                                                              | DesignAgent, AMC                                                  |
| `cro_system`                      | medium | Consultation funnels, CTA optimization                                                                                                             | ContentWriter, AMC                                                |
| `eeat_engine`                     | medium | Surgeon authority, recovery, trust                                                                                                                 | MedicalAgent, ResearcherAgent                                     |
| `structured_data_engine`          | medium | Medical JSON-LD, OpenGraph, rich snippets                                                                                                          | AMC, ContentOptimizer                                             |
| `internal_linking_optimizer`      | medium | Graph-theoretic link optimization: PageRank, anchor diversity, orphan adoption, cannibalization, corridor routing, YMYL compliance (15 sub-agents) | AMC, TopicClusterModeler, GraphTopologyAuditor, LinkGraphExporter |
| `brand_consistency_engine`        | medium | Runtime tokens, gradients, motion                                                                                                                  | DesignAgent, AMC                                                  |
| `accessibility_enforcement`       | high   | WCAG AAA validation, ARIA                                                                                                                          | AMC, DesignAgent, ReviewerAgent                                   |
| `analytics_feedback_intelligence` | medium | Heatmaps, replay, drop-off insights                                                                                                                | AMC, PerformanceAgent, MonitorAgent                               |
| `deployment_release_intelligence` | high   | Canary, rollback, flags, regressions                                                                                                               | AMC, PerformanceAgent, MonitorAgent                               |
| `reputation_trust_signal`         | medium | Testimonials, trust badges, review schema                                                                                                          | AMC, ContentWriter, MedicalAgent                                  |
| `final_polish_orchestration`      | medium | Post-validation premium polish                                                                                                                     | AMC, DesignAgent, ReviewerAgent                                   |

---

## 10. Skill Registry — ECC Domain Skills

### Combined Orchestration

| Skill                           | Purpose                                                            |
| ------------------------------- | ------------------------------------------------------------------ |
| `ecc-amc-combined-orchestrator` | Master skill bridging ECC infrastructure with AMC 21-System Mesh   |
| `amc-21-system-orchestrator`    | AMC 7-Phase Pipeline + cluster declaration + UI Completion Gate    |
| `amc-design-system`             | DESIGN.md tokens, GlassPanel L0–L5, spacing grid, UI gate protocol |
| `amc-medical-compliance`        | Medical safety validation, PII scrub, GDPR/HIPAA checklist         |
| `amc-cro-luxury`                | Luxury CTA patterns, consultation funnel, experiment design        |
| `amc-seo-medical`               | Medical Schema.org, procedure-location SEO, E-E-A-T checklist      |

### ECC Core Skills (selection — full list: 156)

`coding-standards` · `api-design` · `backend-patterns` · `frontend-patterns` · `nextjs-turbopack` · `database-migrations` · `tdd-workflow` · `verification-loop` · `e2e-testing` · `security-review` · `security-scan` · `safety-guard` · `git-workflow` · `deployment-patterns` · `docker-patterns` · `claude-api` · `agentic-engineering` · `autonomous-loops` · `continuous-learning-v2` · `eval-harness` · `deep-research` · `market-research` · `strategic-compact` · `context-budget` · `token-budget-advisor` · `design-system` · `brand-voice` · `skill-comply`

---

## 11. Automatic Skill Routing

Routing is **always on, semantic, and zero-config**. Users never need to specify skill names.

### Routing Algorithm

```
1. Apply AI_SYSTEM_PROMPT.md (non-negotiable first)
2. Load agent context (amc-agent | conversion | medical | assistant)
3. Detect intent semantically from full prompt + workspace context
4. Rank skills by semantic similarity (embedding score + keyword boost)
5. Expand required dependencies automatically
6. Map ranked skills to capable sub-agents
7. Fallback to orchestration skills if intent is broad
8. Cap to smallest effective skill set for task
```

### Skill Selection Formula

```
skill_score = relevance*0.5 + recency_factor*0.2 + domain_balance*0.2 + risk_penalty*0.1
```

### Intent → Skills Mapping (key patterns)

| Intent Signal                | Skills Selected                               | Agent            |
| ---------------------------- | --------------------------------------------- | ---------------- |
| hero, homepage, headline     | `headline_generator`, `cta_optimizer`         | ContentWriter    |
| patient, procedure, faq      | `faq_generator`, `safety_validator`           | MedicalAgent     |
| compliance, review, safety   | `safety_validator`, `faq_generator`           | MedicalAgent     |
| performance, lcp, bundle     | `amc_performance`, `performance_optimization` | PerformanceAgent |
| ui, component, glassmorphism | `amc_design`, `design_system`, `ux_polish`    | DesignAgent      |
| schema, json-ld, seo         | `structured_data_engine`, `seo_optimization`  | AMC              |
| auth, waf, security          | `amc_security`, `security_audit`              | SecurityAgent    |
| translation, locale, i18n    | `i18n_management`                             | I18nAgent        |
| figma, stitch, token         | `ui_figma_pipeline`, `amc_design`             | UIFigmaAgent     |

### Fallback Behaviour

| Agent      | Fallback Skill       | Reason                                       |
| ---------- | -------------------- | -------------------------------------------- |
| conversion | `headline_generator` | Most conversion tasks involve headline copy  |
| medical    | `faq_generator`      | Medical tasks need patient-facing Q&A        |
| assistant  | `safety_validator`   | General tasks should pass compliance minimum |

### Subsystem → Skill Routing (Systems 6–21)

| System               | Core Signals                                                                                                                                                         | Primary Sub-Agents                                                                                                                                                                                                                                                                                                                                             |
| -------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 6 Prompt Templating  | planning, analysis, tool coordination                                                                                                                                | AMC                                                                                                                                                                                                                                                                                                                                                            |
| 7 Memory             | repeat task, follow-up refinement                                                                                                                                    | AMC, RAGKnowledgeAgent, MemoryAgent                                                                                                                                                                                                                                                                                                                            |
| 8 Security           | auth, GDPR, HIPAA, secrets, logs                                                                                                                                     | AMC, SecurityAgent                                                                                                                                                                                                                                                                                                                                             |
| 9 SEO                | procedure page, schema, local pack, location                                                                                                                         | KeywordStrategist, ContentOptimizer, TechnicalSEOAuditor, AnswerEngineOptimizer, YMYLComplianceAuditor, TopicalAuthorityArchitect, LocalSEOManager                                                                                                                                                                                                             |
| 10 CWV/Perf          | LCP, INP, CLS, TTFB, images, caching, blur                                                                                                                           | CriticalRenderPathAnalyzer, AssetCompressor, LazyLoadController, ResourceHintOrchestrator, LongTaskBudgeter, RUMTelemetryCorrelator                                                                                                                                                                                                                            |
| 11 UX Polish         | CTA rhythm, microinteractions, spacing, motion                                                                                                                       | MicrointeractionOptimizer, VisualRhythmAuditor, CTAInteractionDesigner, MotionChoreographer, CalmModeOrchestrator, FocusManagementEngineer                                                                                                                                                                                                                     |
| 12 CRO               | consultation funnel, CTA language, drop-off                                                                                                                          | BehaviorAnalyst, LuxuryCopyStrategist, PatientJourneyArchitect                                                                                                                                                                                                                                                                                                 |
| 13 E-E-A-T           | surgeon credentials, recovery depth, aftercare                                                                                                                       | SurgeonAuthorityValidator, PatientExperienceAuditor, MedicalAuthorityMapper                                                                                                                                                                                                                                                                                    |
| 14 Structured Data   | JSON-LD, schema.org, speakable, medical pages                                                                                                                        | StructuredDataGenerator, SchemaValidator, OpenGraphBuilder                                                                                                                                                                                                                                                                                                     |
| 15 Internal Links    | graph topology, PageRank, anchor diversity, orphan adoption, cannibalization, corridor routing, cluster budget, YMYL compliance, link hygiene, consultation pathways | TopicClusterModeler, LinkEquityCalculator, AnchorTextGenerator, OrphanPageDetector, GraphTopologyAuditor, CannibalizationDetector, CorridorLateralRouter, AnchorDiversityMonitor, ClusterBudgetEnforcer, ConsultationPathwayAuditor, LinkHygieneOfficer, ContextualInsertionStrategist, YMYLAnchorComplianceReviewer, OrphanAdoptionPlanner, LinkGraphExporter |
| 16 Brand Consistency | tokens, gradients, shimmer, hero-ease, typography                                                                                                                    | ColourTokenAuditor, TypographyAuditor, SpacingGridAuditor, GradientComplianceAuditor                                                                                                                                                                                                                                                                           |
| 17 Accessibility     | contrast, keyboard, ARIA, reduced-motion, forms                                                                                                                      | ContrastRatioAuditor, KeyboardNavigationAuditor, ScreenReaderSemanticAnalyzer, AriaComplianceChecker                                                                                                                                                                                                                                                           |
| 18 Analytics         | heatmaps, scroll depth, session replay, drop-off                                                                                                                     | HeatmapAnalyst, ScrollBehaviorTracker, SessionReplayAnalyst, DropoffDetector                                                                                                                                                                                                                                                                                   |
| 19 Deployment        | canary, rollback, flags, regression, CWV                                                                                                                             | CanaryReleaseManager, RollbackDirector, FeatureFlagOrchestrator, PerformanceRegressionSentinel                                                                                                                                                                                                                                                                 |
| 20 Trust Signals     | testimonials, badges, reviews, credentials                                                                                                                           | TestimonialFormatter, TrustBadgeStrategist, SocialProofOptimizer, ReviewSchemaManager                                                                                                                                                                                                                                                                          |
| 21 Final Polish      | polish, premium finish, accessibility, CRO                                                                                                                           | PremiumPolishConductor                                                                                                                                                                                                                                                                                                                                         |

---

## 12. AMC Architecture & File Map

### Core Directory Layout

```
src/app/                    App Router (pages, layouts, 186 API route handlers)
  [locale]/(marketing)/     Public marketing pages
  [locale]/(admin)/         Protected admin dashboard
  (country-markets)/        International SEO satellite pages
  api/                      All API route handlers
  sitemap*.xml/             Dynamic SEO sitemaps
src/components/             UI components (admin, booking, 3d, effects, shared, etc.)
src/features/               Feature modules (auth, booking, content, medical-travel, seo, etc.)
src/server/                 Backend (controllers → services → repositories)
  security/                 WAF, passwords, TOTP, audit, encryption
  services/auth/core/       JWT, sessions, passwords, WebAuthn, emailVerification
  validators/               Zod input validators
src/db/                     Drizzle schema + connection
src/lib/                    Core utilities (SEO, cache, performance, security, analytics)
src/domains/                Domain modules (seo/, content/)
src/ai/                     AI utilities and integrations
src/hooks/                  35+ custom React hooks
src/contexts/               React contexts (CookieConsent, FontSettings, ThemeConfig, etc.)
src/stores/                 Zustand stores
drizzle/                    Canonical Drizzle migration files
scripts/                    Security audits, database utilities
```

### High-Value Files (Always Read Before Editing)

| File                          | Purpose                         |
| ----------------------------- | ------------------------------- |
| `src/app/layout.tsx`          | Root layout — providers, fonts  |
| `src/app/[locale]/layout.tsx` | Locale layout                   |
| `next.config.ts`              | Build + security + Sentry       |
| `lib/logger.ts`               | Logging + PII redaction         |
| `lib/withErrorHandling.ts`    | API error handling wrapper      |
| `src/db/schema.ts`            | Database schema (Drizzle ORM)   |
| `src/db/drizzle.ts`           | DB connection                   |
| `src/server/security/waf.ts`  | Web Application Firewall        |
| `AI_SYSTEM_PROMPT.md`         | Master system prompt            |
| `DESIGN.md`                   | Canonical visual token registry |
| `.AMCrules`                   | 21-System governance contract   |
| `ai-docs/NEXT_STEPS.md`       | Current platform priorities     |

### Request Flow

```
src/middleware/rateLimiting.ts
  → src/app (SSR/Layouts)
    → src/app/api (Route Handlers)
      → src/server/controllers
        → src/server/services
          → src/server/repositories
            → src/db (Drizzle ORM → PostgreSQL/Neon)
```

### Codebase Scale

| Metric               | Count |
| -------------------- | ----- |
| API Route Files      | 186   |
| Runtime Dependencies | 66    |
| Dev Dependencies     | 57    |
| Feature Modules      | 10    |
| Server Services      | 23+   |
| Server Repositories  | 18+   |
| Security Modules     | 12    |
| Performance Modules  | 25    |

---

## 13. AMC Design System

**Authority:** `DESIGN.md` is the canonical token registry. Nothing overrides it.

**Implementation references** (must stay in sync with DESIGN.md, not compete with it):

- `src/components/FuturisticHeroPanel.tsx`
- `src/components/IntroGlassPanel.tsx`
- `src/contexts/ThemeConfigContext.tsx`

### Canonical Palette

| Token                  | Value                    | Usage                    |
| ---------------------- | ------------------------ | ------------------------ |
| `brand-plum-deep`      | `#775262`                | Primary brand colour     |
| `brand-plum-dark`      | `#5B3B4A`                | Headers, strong emphasis |
| `brand-plum-darker`    | `#3F212E`                | Darkest surfaces         |
| `brand-champagne`      | `#CEA378`                | Gold accent, CTA borders |
| `brand-champagne-dark` | `#B8845A`                | Hover states             |
| `surface-warm-1`       | `#FFFDFA`                | Primary background       |
| `surface-warm-2`       | `#FCF8F2`                | Secondary background     |
| `text-primary`         | `#2E192B`                | Body text                |
| `border-glass`         | `rgba(206,163,120,0.18)` | Glass borders            |
| `border-glass-strong`  | `rgba(206,163,120,0.38)` | Emphasized borders       |

### GlassPanel Layering Model (L0–L5)

| Layer | Purpose                  | Key CSS                                                    |
| ----- | ------------------------ | ---------------------------------------------------------- |
| L0    | Ambient glow behind card | `blur-2xl`, ambient gradient                               |
| L1    | Purple/gold glow effect  | glow gradient                                              |
| L2    | Gradient border frame    | `linear-gradient(135deg, rgba(255,255,255,0.5)...)`        |
| L3    | Main glass panel         | `backdrop-blur-[24px] saturate-[1.45] brightness-[1.01]`   |
| L4    | Inner glass              | `bg-gradient-to-br from-white/45 via-white/30 to-white/40` |
| L5    | Radial highlights        | `ellipse at 30% 0%` + `ellipse at 70% 100%`                |

### Spacing Grid

- **Base unit:** 4px — ALL spacing must be multiples of 4px
- **Preferred:** 8px multiples (`p-4`, `p-6`, `p-8`, `gap-4`, `mt-12`)
- **Panel border-radius:** `2rem` (`rounded-[2rem]`)
- **Panel backdrop:** `blur(24px) saturate(1.45) brightness(1.01)`

### Animation Tokens

```json
{
    "hero-ease": [0.22, 0.61, 0.36, 1],
    "glass-shimmer-duration": "6s ease-in-out infinite",
    "glass-shimmer-opacity": "0.035",
    "panel-mount": "700ms cubic-bezier(.22,.61,.36,1)",
    "reveal-stagger": "0.08",
    "microinteraction-minimum": "duration-200 ease-in-out"
}
```

**Always add:** `@media (prefers-reduced-motion: reduce) { animation: none; }`

### Gradient Definitions

| Name               | Usage                                                                                   |
| ------------------ | --------------------------------------------------------------------------------------- |
| `decorative-line`  | `linear-gradient(90deg, transparent 0%, rgba(174,145,157,0.5) 12%...transparent 100%)`  |
| `border-stroke`    | `linear-gradient(148deg, rgba(91,59,74,0.75)...rgba(63,33,46,0.75) 100%)`               |
| `panel-background` | `linear-gradient(160deg, rgba(255,253,250,0.76)...rgba(250,245,238,0.68) 100%)`         |
| `glass-shimmer`    | `linear-gradient(120deg, transparent 20%, rgba(206,163,120,0.4) 36%...transparent 64%)` |

---

## 14. Medical Compliance Rules

**Source:** `AI_SYSTEM_PROMPT.md` — applies before all other instructions.

### Non-Negotiable Rules

**NEVER write:**

- Guaranteed outcome language: "will", "definitely", "always achieve", "guaranteed results"
- Diagnostic language: "you have", "this indicates your condition", "you need"
- Specific dosage, treatment plans, or medical advice without consultation framing
- Claims that imply superiority without verifiable evidence

**ALWAYS include:**

- Variability acknowledgment: "results may vary", "individual outcomes differ", "in many cases"
- Consultation direction: "a consultation with our clinical team", "discuss with your surgeon"
- Surgeon/clinic authority signals (specific, verifiable credentials only)
- Hedging on recovery and outcome timelines

### PII Fields to Scrub from All Outputs

```
patient_name · date_of_birth · PESEL · national_id
diagnosis · diagnosis_code · prescription · treatment_id
insurance_id · member_number · consultation_notes (raw)
email (unencrypted contexts) · phone · address
```

### Compliance Classes & Retention Policy

| Class                | Retention         | Lawful Basis        | PII Allowed     | When                                                       |
| -------------------- | ----------------- | ------------------- | --------------- | ---------------------------------------------------------- |
| `standard`           | 90 days           | legitimate_interest | No              | General content, non-sensitive operations                  |
| `gdpr`               | 30 days           | consent             | No              | EU patient data, PII, consent flows                        |
| `hipaa`              | 2190 days (6 yr)  | legal_obligation    | Yes (encrypted) | Patient data, medical records, consultation notes          |
| `pl_medical_records` | 7300 days (20 yr) | legal_obligation    | Yes (encrypted) | Polish medical records (Ustawa o prawach pacjenta Art. 29) |

### YMYL E-E-A-T Requirements

```
□ Surgeon author identified with specific credentials
□ Publication and review dates present
□ Medical claims evidence-backed or consultation-framed
□ Procedure depth adequate (not thin/superficial)
□ Recovery information honest and variability-acknowledged
□ No duplicate content (SimHash fingerprint checked)
□ Trust signals near surgeon profiles, not decorative clutter
```

---

## 15. Brand Voice

### Tone

- Calm, refined, professional
- No hype, urgency, exaggeration, slang, or casual phrasing
- Quiet confidence over promotional volume
- Medical credibility and discretion at all times

### Messaging Hierarchy

1. Expertise (surgeon credentials, clinic standards)
2. Personalization (individualized care, tailored consultation)
3. Discretion (private, premium, confidential)
4. Safety (realistic expectations, variability acknowledged)

### CTA Patterns

**Preferred:**

- "Arrange a private consultation"
- "Speak with our clinical team"
- "Request a confidential assessment"
- "Begin your personal journey"

**Prohibited:**

- "Book now" · "Act fast" · "Limited slots" · "Don't miss out"
- "Guaranteed transformation" · "Best results" · "Free consultation"
- Any urgency or scarcity framing

---

## 16. Security Architecture

### Core Security Files

| Component         | Location                                | Purpose                                  |
| ----------------- | --------------------------------------- | ---------------------------------------- |
| WAF               | `src/server/security/waf.ts`            | SQLi/XSS/LFI protection, anomaly scoring |
| Password Policy   | `src/server/security/passwordPolicy.ts` | NIST SP 800-63B, HIBP checking           |
| Audit Sanitizer   | `src/server/security/auditSanitizer.ts` | PII redaction in audit logs              |
| Auth Core         | `src/server/services/auth/core/`        | JWT, sessions, passwords, WebAuthn       |
| 2FA/TOTP          | `src/server/security/totp.ts`           | Two-factor authentication                |
| Password Hashing  | `src/server/security/passwordHasher.ts` | Argon2/Bcrypt                            |
| Encryption        | `src/server/security/encryption.ts`     | Data encryption                          |
| PII Redaction     | `lib/logger.ts`                         | Log sanitization                         |
| Rate Limiting     | `src/middleware/rateLimiting.ts`        | Sliding-window middleware                |
| HTML Sanitization | `src/lib/security/html.ts`              | Server-side HTML sanitization            |

### Modular Auth Core (`src/server/services/auth/core/`)

| Module                 | Purpose                                    |
| ---------------------- | ------------------------------------------ |
| `tokens.ts`            | JWT signing, verification, request parsing |
| `session.ts`           | Login, logout, session management          |
| `passwords.ts`         | Registration, password change, validation  |
| `webauthn.ts`          | 2FA/WebAuthn registration/authentication   |
| `emailVerification.ts` | Email verification flows                   |
| `adapters.ts`          | Auth provider adapters                     |
| `legacy.ts`            | Backward compatibility wrapper             |

### Orchestrator Infrastructure (AMC_LangChain.py)

| Component              | Key Features                                                                                                                                                                                                   |
| ---------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `RiskLevel` (Enum)     | 4 tiers: LOW / MEDIUM / HIGH / CRITICAL. `at_least()` gate comparison, `from_string()` lenient parser. CRITICAL reserved for Tier 0 legal/medical/security gates.                                              |
| `PipelinePhase` (Enum) | 7 canonical phases with `.order`, `.precedes()`, `.succeeds()` helpers.                                                                                                                                        |
| `CircuitBreaker`       | Three-state (closed/open/half-open) with `time.monotonic()`, single-probe half-open enforcement, `snapshot()` for side-effect-free reads, `_opened_total` counter.                                             |
| `HotConfig`            | Poll-based JSON reloader with `(mtime_ns, size, sha256)` fingerprinting, 2 MB size cap, optional `validator` hook, `.stale` property, last-known-good preservation on parse/validation failure.                |
| `_resolve_sandbox`     | Path traversal prevention using `Path.relative_to` (not string prefix), symlink-walk escape detection, NUL-byte rejection, absolute-path rejection.                                                            |
| `safe_file_edit`       | Preflight `_resolve_sandbox` + `extracted_safe_file_edit`, policy-decision emission on block.                                                                                                                  |
| `safe_terminal`        | Shell-composition guard (`_SHELL_COMPOSITION_PATTERN` / `_SHELL_CONTROL_PATTERN`), stale-config warning, `re.error`-safe denied patterns, policy-decision emission on every block type, UTF-8 safe truncation. |
| `WorkItem` (dataclass) | `__post_init__` validation, `created_at` ISO-8601, optional `deadline_s`, auto-coerce `risk_level` via `RiskLevel.from_string`.                                                                                |
| `safe_delegate`        | Capability-first checking, CRITICAL-risk gating (`critical_task_handler` capability required), enriched log records with `risk_level` / `deadline_s` / `skill_ids`.                                            |

### Pre-Commit Security Checklist

```
□ No hardcoded secrets (API keys, passwords, tokens)
□ All user inputs validated at system boundaries (Zod)
□ SQL injection prevention (Drizzle ORM parameterized queries)
□ XSS prevention (src/lib/security/html.ts)
□ CSRF protection enabled
□ Auth/authorization verified on all sensitive routes
□ Rate limiting applied (src/middleware/rateLimiting.ts)
□ Error messages don't leak sensitive data
□ PII scrubbed from all logs and audit trails
```

---

## 17. Performance Targets

| Metric     | Target  |
| ---------- | ------- |
| LCP        | < 1.8s  |
| CLS        | < 0.1   |
| INP        | < 200ms |
| TTFB       | < 800ms |
| FPS        | 60fps   |
| Lighthouse | ≥ 90    |

### 3D/WebGL Quality Modes

| Mode      | FPS Target |
| --------- | ---------- |
| Premium   | 55fps      |
| Balanced  | 45fps      |
| Efficient | 30fps      |
| Survival  | degraded   |

### Cache Strategy (4-tier)

| Tier            | Policy                                            | Use Case           |
| --------------- | ------------------------------------------------- | ------------------ |
| Immutable       | `public, max-age=31536000, immutable`             | Versioned JS/CSS   |
| Public SWR Long | `public, max-age=86400, s-maxage=604800`          | Static content     |
| Semi-Dynamic    | `public, max-age=300, s-maxage=3600`              | API responses      |
| Private Short   | `private, max-age=30, stale-while-revalidate=120` | User-specific data |

### Key Performance Files

- `src/lib/performance/` — 22 modules, ~5,700 LOC
- `src/components/DeferredHomeSections.tsx` — below-fold lazy loading
- `src/components/3d/PremiumBackground.tsx` — WebGL with quality modes
- `src/lib/cache/policies.ts` — cache policy definitions

---

## 18. ECC × AMC Integration Map

### ECC Infrastructure → AMC System Binding

| ECC Capability               | AMC System                      | Notes                                      |
| ---------------------------- | ------------------------------- | ------------------------------------------ |
| `planner` agent              | System 7 (Memory/Planning)      | Use for complex AMC features               |
| `tdd-guide` agent            | System 5 (Validation Pipeline)  | TDD is Phase 5                             |
| `code-reviewer` agent        | System 1 (Secure Tool Wrapping) | Code review supplements secure wrapping    |
| `security-reviewer`          | System 8 (Security/Compliance)  | ECC security + AMC GDPR/HIPAA              |
| `build-error-resolver`       | System 5 Phase 5                | Fix build errors in pipeline               |
| `e2e-runner` agent           | System 5 (Validation Pipeline)  | E2E covers consultation/booking            |
| `architect` agent            | System 2 (Skill Registry)       | Architectural decisions feed skill routing |
| `performance-optimizer`      | System 10 (Core Web Vitals)     | ECC perf + AMC LCP/INP budgets             |
| `pre-commit quality hook`    | System 8 enforcement            | Hooks protect before commits               |
| `stop-format-typecheck hook` | System 5 (Validation Pipeline)  | Session-end typecheck                      |

### AMC Domain Filling ECC Gaps

| AMC Addition                | What ECC Lacked           | Available Via                                      |
| --------------------------- | ------------------------- | -------------------------------------------------- |
| Medical compliance          | No medical safety rules   | `rules/amc/medical-compliance.md`                  |
| Glassmorphism design system | No luxury design tokens   | `DESIGN.md` + `rules/amc/design-system.md`         |
| 21-System governance        | No orchestration protocol | `.AMCrules` + `rules/amc/orchestrator-protocol.md` |
| Luxury CRO                  | Generic conversion advice | `skills/amc-cro-luxury/SKILL.md`                   |
| Medical SEO                 | Generic SEO skill         | `skills/amc-seo-medical/SKILL.md`                  |
| Brand voice                 | Generic content rules     | `rules/amc/brand-voice.md`                         |

---

## 19. Hooks Wiring

ECC hooks are activated in AMC via `AMC/.claude/settings.json`:

```json
{
    "env": { "CLAUDE_PLUGIN_ROOT": "/home/iblu/everything-claude-code" },
    "hooks": {
        "PreToolUse": [
            "pre:bash:commit-quality   → scripts/hooks/pre-bash-commit-quality.js",
            "pre:bash:git-push-reminder → scripts/hooks/pre-bash-git-push-reminder.js",
            "pre:write:doc-file-warning → scripts/hooks/doc-file-warning.js",
            "pre:edit-write:suggest-compact → scripts/hooks/suggest-compact.js"
        ],
        "PostToolUse": [
            "post:bash:command-log     → scripts/hooks/post-bash-command-log.js (async)"
        ],
        "Stop": ["stop:format-typecheck     → scripts/hooks/stop-format-typecheck.js"]
    }
}
```

**ECC hooks directory:** `/home/iblu/everything-claude-code/hooks/hooks.json`  
**AMC hooks config:** `/home/iblu/AMC/.claude/settings.json`

---

## 20. Commands Reference

### AMC Commands (in `everything-claude-code/commands/amc/`)

| Command         | File              | Purpose                                                                               |
| --------------- | ----------------- | ------------------------------------------------------------------------------------- |
| `/amc-validate` | `amc-validate.md` | System 21 full completion gate — runs all 4 clusters + ECC build + medical compliance |
| `/amc-ui-gate`  | `amc-ui-gate.md`  | Systems 16+17 UI Completion Gate — spacing grid + WCAG AAA                            |

### Key ECC Commands (72 total)

`/tdd` · `/plan` · `/e2e` · `/code-review` · `/build-fix` · `/learn` · `/skill-create` · `/docs` · `/eval` · `/evolve` · `/checkpoint` · `/context-budget` · `/harness-audit`

---

## 21. Drift Risks & Known Mismatches

**Keep these visible — do not silently normalize.**

| Drift                                    | Location                                   | Status                  | Details                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| ---------------------------------------- | ------------------------------------------ | ----------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| ~~ToolOrchestrator system ID~~           | `main.py`                                  | ✅ **Fixed 2026-04-05** | Was registered at system `0`. Now correctly wired at System 3 (SubAgentOrchestrationEngine).                                                                                                                                                                                                                                                                                                                                                                                                    |
| ~~System 15 double registration~~        | `main.py`                                  | ✅ **Fixed 2026-04-05** | Was registering both `InternalLinkingOptimizer` and `PersonalizationEngine` at ID `15`. Deduplicated; System 15 = InternalLinkingGraphOptimizer. PersonalizationEngine proxy moved to System 11.                                                                                                                                                                                                                                                                                                |
| ~~System 20 mismatch~~                   | `main.py`                                  | ✅ **Fixed 2026-04-22** | 2026-04-05: moved from `EngagementTracker` to `_TRUST_SIGNAL_SUB_AGENTS` — but that equals `_CRO_SUB_AGENTS + _EEAT_SUB_AGENTS` (8 wrong agents, duplicates of Systems 12/13). 2026-04-22: added `_REPUTATION_TRUST_ENGINE_SUB_AGENTS` to `cro_system.py` with the 4 correct agents (TestimonialFormatter, TrustBadgeStrategist, SocialProofOptimizer, ReviewSchemaManager); `main.py` updated to use it.                                                                                       |
| ~~System 21 missing sub-agent~~          | `main.py`                                  | ✅ **Fixed 2026-04-22** | `PremiumPolishConductor` was registered in `AMC_LangChain.py` but never in `main.py` COMPLETE_SUBAGENT_REGISTRY. Added `_FINAL_POLISH_SUB_AGENTS` list and `_register_subagents(21, ...)` call.                                                                                                                                                                                                                                                                                                 |
| ~~Cognitive system ID/name mismatch~~    | `main.py`                                  | ✅ **Fixed 2026-04-05** | Systems 1–7 renamed: `AgentCore→SecureToolActionWrapping`, `ReasoningEngine→DynamicSkillRegistry`, `MemorySystem→SubAgentOrchestrationEngine`, `ReflectionModule→StandardizedPromptTemplating`, `MemorySystem→PersistentMemoryAndContext`. System 6 added.                                                                                                                                                                                                                                      |
| ~~Operational system ID/name mismatch~~  | `main.py`                                  | ✅ **Fixed 2026-04-05** | IDs corrected: `PerformanceOptimiser→StructuredOperationLogging (4)`, `AnalyticsIntelligence→ValidationPipeline (5)`, `SecurityLayer→SecurityAndComplianceEnforcement (8)`, `DeploymentManager→CoreWebVitalsAndPerformanceOptimizer (10)`, `MonitoringAlerts→AnalyticsAndFeedbackIntelligenceLayer (18)`, `CostGovernance→DeploymentAndReleaseIntelligenceSystem (19)`.                                                                                                                         |
| ~~Sub-agent proxy wiring~~               | `main.py`                                  | ✅ **Fixed 2026-04-05** | Added `_UX_POLISH_SUB_AGENTS`, `_ACCESSIBILITY_ENFORCEMENT_SUB_AGENTS`, `_ANALYTICS_FEEDBACK_SUB_AGENTS`, `_DEPLOYMENT_RELEASE_SUB_AGENTS` constants. Polish Cluster (Systems 11, 17) and Operational Cluster (Systems 18, 19) now use canonical named-agent lists.                                                                                                                                                                                                                             |
| ~~Stack version drift~~                  | `ai-docs/INDEX.md`                         | ✅ **Fixed 2026-04-05** | Updated to Next.js 16.2.1, three.js 0.183.2, @react-three/fiber 9.5.0. Kilocode rule paths corrected to `~/.kilocode/rules/` with `npm run rules:sync` note.                                                                                                                                                                                                                                                                                                                                    |
| ~~Missing directories~~                  | Various docs                               | ✅ **Fixed 2026-04-05** | Created `.agents/skills/` with 7 SKILL.md files (amc-engineering, amc-design, amc-medical, amc-security, amc-performance, antigravity-orchestrator, ui-figma-pipeline). Created `.claude/agents/UI-FIGMA.agent.md`.                                                                                                                                                                                                                                                                             |
| ~~Internal Linking 4→15 sub-agents~~     | `AMC_LangChain.py`, `growth/seo_engine.py` | ✅ **Fixed 2026-04-21** | System 15 expanded from 4 to 15 sub-agents. Description, output schema, sub-agent list, handler, Tool description, and registrations all synced across both files.                                                                                                                                                                                                                                                                                                                              |
| ~~Orchestrator infra hardening~~         | `AMC_LangChain.py`                         | ✅ **Fixed 2026-04-21** | RiskLevel +CRITICAL, CircuitBreaker three-state, HotConfig fingerprinting, \_resolve_sandbox symlink-safe, safe_terminal shell-composition guard, WorkItem **post_init**, safe_delegate CRITICAL gating. Tests aligned.                                                                                                                                                                                                                                                                         |
| main.py System 10 performance sub-agents | `main.py`                                  | ✅ **Fixed 2026-04-22** | Was registering 4 internal monitors (WebVitalsMonitor, CacheStrategyOptimizer, LatencyProfiler, BundleSizeAnalyzer) from `infrastructure/performance.py`. Now uses `_AMC_PERFORMANCE_SUB_AGENTS` with all 12 orchestration-level agents matching AMC_LangChain.py.                                                                                                                                                                                                                              |
| SEO sub-agents 4→16                      | `main.py`, `growth/seo_engine.py`, docs    | ✅ **Fixed 2026-04-22** | `_SEO_SUB_AGENTS` expanded from 4 to 16 in `seo_engine.py`. Added: AnswerEngineOptimizer, EntityGraphArchitect, SchemaGraphEngineer, MultilingualSEOOrchestrator, YMYLComplianceAuditor, TopicalAuthorityArchitect, InternalLinkPlanner, SERPFeatureTargeter, LocalSEOManager, ContentDecayMonitor, CompetitorIntelligenceAgent, LogFileAnalyst. Same list registered in AMC_LangChain.py.                                                                                                      |
| UX Polish sub-agents 4→20                | `main.py`, docs                            | ✅ **Fixed 2026-04-22** | `_UX_POLISH_SUB_AGENTS` in main.py expanded from 4 to 20. Added: MotionChoreographer, HapticFeedbackDesigner, AuditoryDesignCurator, GestureVocabularyArchitect, CognitiveAccessibilityReviewer, VestibularSafetyAuditor, CopyToneCalibrator, EmptyLoadingErrorChoreographer, TrustSignalPlacementAnalyst, GlassMaterialHonestyReviewer, LocaleFeelCalibrator, FocusManagementEngineer, KeyboardShortcutArbiter, LoAFInteractionCorrelator, CalmModeOrchestrator, ModeratedUsabilitySynthesist. |
| Performance sub-agents 4→12              | `main.py`, docs                            | ✅ **Fixed 2026-04-22** | Replaced 4-agent internal monitor list with full 12-agent AMC orchestration list.                                                                                                                                                                                                                                                                                                                                                                                                               |
| AGENTS.md ↔ main.py                      | Sync requirement                           | ✅ Active               | All five mirror files remain in sync: `main.py`, `AMC_LangChain.py`, `AGENTS.md`, `.github/agents/AMC.agent.md`, `skills/skills.json`.                                                                                                                                                                                                                                                                                                                                                          |

---

## 22. Active Priorities (NEXT_STEPS)

**Last updated:** 2026-04-22 v8 | **Next review:** 2026-05-05

| Priority | Area                       | Status      | Risk | Target     |
| -------- | -------------------------- | ----------- | ---- | ---------- |
| P0       | Platform reliability       | ✅ Complete | 🟢   | 2026-03-29 |
| P1       | Security monitoring        | In progress | 🟢   | 2026-04-05 |
| P2       | Architecture stabilization | ~75% done   | 🟡   | 2026-04-19 |
| P3       | Feature completion         | ~45% done   | 🟢   | 2026-04-15 |
| P4       | Performance & quality      | ~35% done   | 🟡   | 2026-04-30 |
| P5       | Accessibility & compliance | Planned     | 🔴   | 2026-05-15 |

### Recent Delivery (2026-04-21)

- **Sub-Agent Army Sync** — ECC-AMC-MASTER-DOCS.md updated to reflect actual 116 sub-agents (was 71+). SEO System 9: 4→16 sub-agents documented. Performance System 10: 4→12 orchestration-level sub-agents (fixed internal-monitor mismatch in `main.py`). UX Polish System 11: 4→20 sub-agents. All counts now match `AMC_LangChain.py registry.register` (116 calls). `main.py` System 10 now uses `_AMC_PERFORMANCE_SUB_AGENTS` matching LangChain runtime.
- **Internal Linking Graph Optimizer** — System 15 expanded from 4 to 15 sub-agents with graph-theoretic engine (PageRank, anchor diversity, orphan adoption, cannibalization detection, corridor routing, YMYL compliance, cluster budgets). Updated in `AMC_LangChain.py` and `growth/seo_engine.py`.
- **Structured Operation Logging v2.0** — Schema v2.0 with causal call linkage (`parent_call_id`), tamper-evident chain hashing, `PolicyDecisionRecord` audit trail, GDPR/HIPAA/PL-medical retention tiers, deep PII redaction via `_SENSITIVE_KEY_TOKENS`, ring-buffer eviction with counters, `LoggedErrorCategory` taxonomy.
- **Orchestrator Infrastructure Hardening** — `RiskLevel` expanded to 4 tiers (+ CRITICAL), `CircuitBreaker` upgraded to proper three-state with half-open probes, `HotConfig` hardened with sha256 fingerprinting + validator hook + stale tracking, `_resolve_sandbox` hardened against symlink escape + prefix collision, `safe_terminal` gains shell-composition guard and policy-decision emission, `WorkItem` gains `__post_init__` validation + deadlines, `safe_delegate` gains CRITICAL-risk gating.
- **Test Alignment** — `tests/test_amc_langchain.py` updated for `WorkItem.__post_init__` validation (error now fires at construction).

### Top Remaining Gaps

**P1 Security (target 2026-04-05):**

- CI security gates: `npm audit`, CodeQL/SAST, secrets scanning, Dependabot
- Rate-limit telemetry dashboard, observability for 429 rates

**P3 Features:**

- SEO: indexation monitoring dashboard, sitemap index, expanded Schema.org builders
- Patient content: category filtering, download tracking, scheduled publish
- Chatbot: medical disclaimer UI, emergency detection, audit logging

**P4 Performance:**

- WebGL context loss/recovery, GPU tier detection, user quality toggle
- Bundle analyzer wiring (`@next/bundle-analyzer`)
- Test coverage expansion (rate limiting, validation, authorization, E2E booking flow)

**P5 Accessibility (🔴 legal risk):**

- Skip link rendering in `src/app/layout.tsx` (utility exists, not wired)
- All modals: `aria-modal="true"` + focus trapping
- WCAG AA CI workflow (`accessibility-audit.yml`) for 5 critical pages
- GDPR: DPO contact on privacy page, data export/deletion endpoints, audit log coverage

---

## Context Reduction Summary

**Load this file instead of:**

- `ai-docs/architecture.md` (covered in §12)
- `ai-docs/skill-routing.md` (covered in §11)
- `ai-docs/file-map.md` (covered in §12)
- `ai-docs/NEXT_STEPS.md` (covered in §22)
- `.AMCrules` (covered in §3, §4, §5)
- `AGENTS.md` (covered in §6, §7, §8)
- `rules/amc/*.md` (covered in §13, §14, §15, §16)
- `skills/*/SKILL.md` headers (covered in §9, §10)

**Always load separately (canonical authority):**

- `AI_SYSTEM_PROMPT.md` — medical safety identity
- `DESIGN.md` — visual token registry (full token values)
- `ai-docs/roadmap.md` — codebase reading order

**Load on demand:**

- `ai-docs/api-map.md` — API endpoint inventory
- `ai-docs/components.md` — component hierarchy
- `ai-docs/flows.md` — critical workflows
- `ai-docs/agent-platform.md` — multi-agent connector runtime
- Domain-specific `ai-docs/admin-*.md` files
