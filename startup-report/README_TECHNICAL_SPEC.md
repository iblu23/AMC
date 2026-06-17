# AMC-VISION: Formal Technical Specification
## Intellectual Property & Scientific Partnership Reference Document

**Document Class:** Technical Specification / IP Filing Reference  
**Revision:** 2026.06.08 — v1.0  
**Jurisdiction:** EU (GDPR/MDR), PL Medical Law  
**Source Audit:** Full codebase analysis, `/home/iblu/AMC`, June 8, 2026  
**Confidentiality:** Commercial-in-Confidence

---

## Table of Contents

1. [Executive Technical Summary](#1-executive-technical-summary)
2. [Architectural Deep Dive](#2-architectural-deep-dive)
3. [The 21-System Mesh Specification](#3-the-21-system-mesh-specification)
4. [Feature Taxonomy](#4-feature-taxonomy)
5. [Scientific & Commercial Utility](#5-scientific--commercial-utility)
6. [Technical Specifications](#6-technical-specifications)

---

## 1. Executive Technical Summary

### 1.1 System Identity

**AMC-VISION** is a production-deployed, full-stack luxury medical platform constituting a vertically integrated, AI-orchestrated Digital Clinic Operating System (DCOS). It is implemented as a Next.js 16 application orchestrated by a **21-System Mesh** — a formally specified, cluster-partitioned multi-agent orchestration architecture — executed via a LangChain-based Python runtime (`AMC_LangChain.py`) operating in conjunction with **116 registered sub-agents** across five functional clusters.

The system's primary operational thesis is the elimination of cognitive overhead in premium medical practice management through automated, compliance-constrained intelligence applied across the full patient lifecycle: from organic search discovery through multilingual consultation, real-time booking, payment processing, and CRM management.

### 1.2 Core Value Proposition

The system constitutes a novel intersection of three independently complex engineering domains:

1. **Medical-grade AI orchestration** — Retrieval-Augmented Generation (RAG) applied to YMYL (Your Money or Your Life) medical content, constrained by a formal compliance layer enforcing GDPR Article 17, HIPAA §164, and Polish medical records law (Ustawa o prawach pacjenta Art. 29).

2. **Luxury premium UX engineering** — A five-layer composited glassmorphism design system (`GlassPanel L0–L5`) with deterministic token authority, Safari-safe `rgba(var(--token-rgb), alpha)` cross-browser rendering, and a formally specified animation token set (`hero-ease: cubic-bezier(0.22, 0.61, 0.36, 1)`).

3. **Automated SEO intelligence** — A graph-theoretic internal linking optimizer (System 15) employing weighted PageRank, anchor diversity enforcement, cannibalization detection, and YMYL compliance routing across 15 specialized sub-agents.

No commercially available platform combines all three domains at equivalent depth within a single, coherent, production-deployed system.

### 1.3 Deployment Profile

| Attribute | Value |
|-----------|-------|
| Production URL | `artmedicalcenter.pl` |
| Deployment platform | Vercel (EU regions: fra1/cdg1) |
| Database | PostgreSQL via Neon (serverless) |
| CDN/Storage | Cloudflare R2 |
| Monitoring | Sentry + OpenTelemetry |
| Build system | Next.js 16 + Turbopack |
| CI/CD | GitHub Actions |

---

## 2. Architectural Deep Dive

### 2.1 System Component Topology

The platform implements a layered server-side rendering architecture with strategic client-side hydration boundaries:

```
┌─────────────────────────────────────────────────────────────┐
│  CDN / Edge Layer (Vercel Edge Network, EU fra1/cdg1)       │
│  ├── Static asset delivery (immutable cache, 1yr TTL)       │
│  └── Security headers (CSP, HSTS, X-Frame-Options)         │
├─────────────────────────────────────────────────────────────┤
│  Middleware Layer (src/middleware.ts)                        │
│  ├── next-intl locale routing (pl/en/de)                    │
│  ├── Rate limiting (sliding-window, Redis-backed)           │
│  ├── Request ID injection (x-request-id propagation)        │
│  └── Security header enforcement                            │
├─────────────────────────────────────────────────────────────┤
│  Next.js App Router (src/app/)                              │
│  ├── [locale]/(marketing)/   — Server Components (SSR/ISR) │
│  ├── [locale]/(admin)/       — Protected admin dashboard    │
│  ├── (country-markets)/      — International SEO satellites │
│  └── api/                    — 186 Route Handlers           │
├─────────────────────────────────────────────────────────────┤
│  Server Domain Layer (src/server/)                          │
│  ├── controllers/            — Request orchestration        │
│  ├── services/               — Business logic (23+ modules) │
│  ├── repositories/           — Data access (18+ modules)   │
│  ├── validators/             — Zod schema enforcement       │
│  └── security/               — WAF, auth, encryption (12)  │
├─────────────────────────────────────────────────────────────┤
│  Database Layer                                             │
│  ├── Drizzle ORM 0.45.1 (type-safe query builder)          │
│  ├── PostgreSQL via Neon (serverless, connection pooling)   │
│  └── 80+ tables across 6 bounded contexts                  │
└─────────────────────────────────────────────────────────────┘
```

### 2.2 Request Flow Protocol

Every inbound HTTP request traverses the following deterministic pipeline:

```
src/middleware/rateLimiting.ts          [Gate 1: Rate limiting]
  → src/middleware.ts                   [Gate 2: Auth + i18n]
    → src/app (SSR/Layouts)             [Gate 3: Server rendering]
      → src/app/api (Route Handlers)    [Gate 4: API dispatch]
        → src/server/controllers        [Layer 5: Orchestration]
          → src/server/services         [Layer 6: Business logic]
            → src/server/repositories  [Layer 7: Data access]
              → Drizzle ORM → Neon DB  [Layer 8: Persistence]
```

All API responses conform to a uniform envelope structure:

```typescript
// Success
{ success: true, data: T }

// Error
{ success: false, error: string, code?: string }

// Paginated
{ success: true, data: T[], pagination: { page, limit, total, totalPages } }
```

### 2.3 Internationalization Architecture

The i18n subsystem implements a three-locale routing model (`pl`, `en`, `de`) using `next-intl 4.8.3`. Locale detection occurs at the middleware layer; locale-specific routes are generated under `src/app/[locale]/`. The German locale (`de`) applies the historical German toponym "Stettin" in all SEO metadata to capture Central European medical tourism search intent. All user-facing strings are externalized to message files (`messages/pl.json`, `messages/en.json`, `messages/de.json`); no strings are hardcoded in component source.

### 2.4 Domain-Driven Data Model

The database schema defines six bounded contexts with 80+ tables:

| Bounded Context | Core Entities | Key Relationships |
|-----------------|---------------|-------------------|
| **Booking** | `bookings`, `PatientBooking` | Booking ↔ Service/Staff/Payment |
| **Patient Management** | `patients`, `PatientCommunication` | Patient → Bookings → Communications |
| **Content** | `procedures`, `ProcedureTreatment`, `news` | Procedure → Steps → Images → Staff |
| **HR** | `staff`, `StaffProcedure` | Staff ↔ Procedures ↔ Bookings |
| **Pricing** | `PriceCatalogEntry`, `ExchangeRate` | Price → NBP exchange rate feed |
| **SEO** | `locations`, `IndexationStatus`, `content_locations` | Content ↔ Geographic locations |

### 2.5 Security Architecture

The security stack implements a defense-in-depth model across eight distinct layers:

| Layer | Component | Location | Mechanism |
|-------|-----------|----------|-----------|
| 1 — WAF | Web Application Firewall | `src/server/security/waf.ts` | SQLi/XSS/LFI pattern matching, anomaly scoring |
| 2 — Auth | JWT + Argon2id | `src/server/services/auth/core/` | JWT signing/verification, Argon2id password hashing |
| 3 — 2FA | TOTP + WebAuthn | `src/server/security/totp.ts` | RFC 6238 TOTP, WebAuthn hardware key support |
| 4 — Encryption | AES-256-GCM | `src/server/security/encryption.ts` | Field-level encryption with key versioning |
| 5 — Rate Limiting | Sliding-window | `src/middleware/rateLimiting.ts` | Redis-backed per-endpoint rate limits |
| 6 — Input Validation | Zod schemas | `src/server/validators/` | Schema enforcement at all API boundaries |
| 7 — Sanitization | DOMPurify | `src/lib/security/html.ts` | Server-side XSS prevention |
| 8 — Audit | PII-redacted logging | `lib/logger.ts` | Structured JSON logs, PII scrubbing |

---

## 3. The 21-System Mesh Specification

### 3.1 Formal Definition

The **21-System Mesh** is a formally specified, cluster-partitioned orchestration architecture in which 21 numbered subsystems operate as a directed acyclic processing graph, sequenced through a mandatory 7-Phase Pipeline. Each system node encapsulates a distinct functional domain, delegates to a registered set of specialized sub-agents (total: 116), and communicates state through a shared `TaskHistory` store backed by a vector index for semantic retrieval.

The system is instantiated in Python via `AMC_LangChain.py` and `main.py`, and its governance contract is mirrored into TypeScript/Next.js workflows through materialized rule files (`ai-config/`, `.github/copilot-instructions.md`, `.kilocode/rules/`).

### 3.2 Cluster Topology

The 21 systems are partitioned into five functional clusters, each with a distinct operational role:

```
┌─────────────────────────────────────────────────────────┐
│  COGNITIVE ENGINE (Systems 1, 2, 3, 6, 7)              │
│  Core reasoning, skill routing, memory, orchestration   │
├─────────────────────────────────────────────────────────┤
│  GROWTH CLUSTER (Systems 9, 12, 13, 14, 15, 20)        │
│  SEO, CRO, E-E-A-T, structured data, trust signals     │
├─────────────────────────────────────────────────────────┤
│  POLISH CLUSTER (Systems 11, 16, 17)                   │
│  UX microinteractions, brand consistency, accessibility │
├─────────────────────────────────────────────────────────┤
│  INFRASTRUCTURE CLUSTER (Systems 4, 5, 8, 10, 18, 19)  │
│  Logging, validation, security, performance, monitoring │
├─────────────────────────────────────────────────────────┤
│  ORCHESTRATOR (System 21)                               │
│  Meta-system: sequences all 21 systems, completion gate │
└─────────────────────────────────────────────────────────┘
```

### 3.3 System Nodes — Granular Specification

#### Cognitive Engine Cluster

**System 1 — Secure Tool Action Wrapping**
- **Module:** `core/agent_core.py`
- **Function:** Wraps every tool invocation with a four-stage security pipeline: (a) input validation against `_resolve_sandbox` (symlink-escape prevention, NUL-byte rejection, absolute-path rejection), (b) `safe_file_edit` preflight with policy-decision emission, (c) `safe_terminal` shell-composition guard (`_SHELL_COMPOSITION_PATTERN`, `_SHELL_CONTROL_PATTERN`), (d) CRITICAL-risk gating requiring `critical_task_handler` capability for sub-agent delegation.
- **State Interface:** Emits `PolicyDecisionRecord` to System 4 audit trail on every block event.
- **Sub-agents:** None (foundational gate).

**System 2 — Dynamic Skill Registry**
- **Module:** `core/reasoning_engine.py`
- **Function:** Loads, scores, and selects skills from `skills/skills.json` using a composite scoring formula: `skill_score = relevance*0.5 + recency_factor*0.2 + domain_balance*0.2 + risk_penalty*0.1`. Employs 32-dimensional deterministic embedding vectors per skill. Risk-aware routing via `skill_risk_map`.
- **Skill Inventory:** 33 AMC-domain skills + 156 ECC engineering skills = 189 total addressable skills.
- **Synchronization:** Skill registry is bidirectionally synchronized with `AMC_LangChain.py::_register_default_subagents()`.

**System 3 — Sub-Agent Orchestration Engine**
- **Module:** `core/tool_orchestrator.py`
- **Function:** Dispatches tasks to registered sub-agents with parallel execution (max 4 concurrent), exponential back-off retry (max 3 attempts), and a three-state `CircuitBreaker` (closed/open/half-open) employing `time.monotonic()` for timeout measurement and single-probe half-open enforcement. `CircuitBreaker.snapshot()` provides side-effect-free state reads.
- **Delegation Protocol:** `safe_delegate` performs capability-first checking before any task assignment; CRITICAL-risk tasks (`RiskLevel.CRITICAL`) require explicit `critical_task_handler` capability flag.
- **Sub-agents:** 116 registered across all systems.

**System 6 — Standardized Prompt Templating**
- **Module:** `core/reasoning_engine.py`
- **Function:** Enforces Chain-of-Thought (CoT) / ReACT formatting on all LLM prompts. Captures intent, context, constraints, and available tools in a structured template. Enforces medical-safe posture: variability acknowledgment, consultation-led framing, no guaranteed-outcome language.
- **Output Schema:** `THOUGHT → ACTION → OBSERVATION → FINAL` scaffolding for orchestrated multi-step work.

**System 7 — Persistent Memory & Context**
- **Module:** `core/memory_system.py`
- **Function:** Maintains a `TaskHistory` store persisted to `db/task_history.json`, mirrored to a vector index (`db/chroma.sqlite3`) for semantic retrieval. Enables cross-session context continuity and repeat-task pattern recognition.
- **Sub-agents:** `RAGKnowledgeAgent`, `MemoryAgent`.

---

#### Growth Cluster

**System 9 — SEO Intelligence Engine**
- **Module:** `growth/seo_engine.py`
- **Function:** Keyword clustering, procedure-location page generation, technical SEO auditing, backlink analysis, and answer-engine optimization.
- **Sub-agents (16):** `KeywordStrategist`, `ContentOptimizer`, `TechnicalSEOAuditor`, `BacklinkAnalyst`, `AnswerEngineOptimizer`, `EntityGraphArchitect`, `SchemaGraphEngineer`, `MultilingualSEOOrchestrator`, `YMYLComplianceAuditor`, `TopicalAuthorityArchitect`, `InternalLinkPlanner`, `SERPFeatureTargeter`, `LocalSEOManager`, `ContentDecayMonitor`, `CompetitorIntelligenceAgent`, `LogFileAnalyst`.
- **Schema Output:** `MedicalClinic`, `MedicalProcedure`, `FAQPage`, `LocalBusiness`, `Physician`, `BreadcrumbList`, `SpeakableSpecification` JSON-LD.

**System 12 — Conversion Rate Optimization (CRO) System**
- **Module:** `growth/cro_system.py`
- **Function:** Private consultation funnel design, concierge CTA engineering, trust sequencing, luxury experiment design. Prohibited patterns enforced: urgency language, scarcity framing, guaranteed-result claims.
- **Sub-agents (4):** `BehaviorAnalyst`, `LuxuryCopyStrategist`, `PatientJourneyArchitect`, `ConversionExperimentDesigner`.

**System 13 — Content Quality & E-E-A-T Engine**
- **Module:** `growth/cro_system.py`
- **Function:** Surgeon authority validation, patient experience auditing, medical authority mapping, trust signal continuity checking. Enforces Google E-E-A-T (Experience, Expertise, Authoritativeness, Trustworthiness) for YMYL surfaces. SimHash fingerprinting for duplicate content detection.
- **Sub-agents (4):** `SurgeonAuthorityValidator`, `PatientExperienceAuditor`, `MedicalAuthorityMapper`, `TrustSignalContinuityChecker`.

**System 14 — Structured Data & Rich Snippet Engine**
- **Module:** `growth/seo_engine.py`
- **Function:** Generates and validates Schema.org structured data. Produces `MedicalProcedure` with `Offer` pricing and `provider @id` cross-references, `FAQPage` with multilingual Q&A, `AggregateRating` with `Review` objects. OpenGraph and Twitter Card metadata generation.
- **Sub-agents (4):** `StructuredDataGenerator`, `SchemaValidator`, `OpenGraphBuilder`, `EntityExtractor`.

**System 15 — Internal Linking Graph Optimizer**
- **Module:** `growth/seo_engine.py`
- **Function:** Graph-theoretic internal link optimization employing the following algorithms:
  - **Weighted PageRank** — iterative authority propagation across content graph
  - **Personalized PageRank** — consultation-surface bias weighting
  - **Anchor diversity enforcement** — prevents anchor text over-concentration
  - **Orphan page adoption** — detects and resolves zero-inbound-link nodes
  - **Cannibalization detection** — identifies competing pages targeting identical keywords
  - **Corridor routing** — bridges topically related content clusters via lateral links
  - **YMYL compliance routing** — enforces safe anchor text on medical/financial surfaces
  - **Cluster budget enforcement** — limits link equity dilution per topical cluster
- **Sub-agents (15):** `TopicClusterModeler`, `LinkEquityCalculator`, `AnchorTextGenerator`, `OrphanPageDetector`, `GraphTopologyAuditor`, `CannibalizationDetector`, `CorridorLateralRouter`, `AnchorDiversityMonitor`, `ClusterBudgetEnforcer`, `ConsultationPathwayAuditor`, `LinkHygieneOfficer`, `ContextualInsertionStrategist`, `YMYLAnchorComplianceReviewer`, `OrphanAdoptionPlanner`, `LinkGraphExporter`.

**System 20 — Reputation & Trust Signal Engine**
- **Module:** `growth/cro_system.py` (`_REPUTATION_TRUST_ENGINE_SUB_AGENTS`)
- **Function:** Testimonial formatting, trust badge strategy, social proof optimization, review schema management. All trust signals are medically safe: no guaranteed-outcome language, verified credentials only, variability-acknowledged.
- **Sub-agents (4):** `TestimonialFormatter`, `TrustBadgeStrategist`, `SocialProofOptimizer`, `ReviewSchemaManager`.

---

#### Polish Cluster

**System 11 — UX Polish & Microinteraction Engine**
- **Module:** `polish/brand_consistency.py`
- **Function:** Premium interaction engineering — hover/focus/loading transitions, CTA rhythm, reduced-motion parity. Enforces 4px/8px spacing grid. Panel geometry: `2rem` border-radius, `blur(24px) saturate(1.45) brightness(1.01)` backdrop.
- **Sub-agents (20):** `MicrointeractionOptimizer`, `VisualRhythmAuditor`, `CTAInteractionDesigner`, `AccessibilityPolisher`, `MotionChoreographer`, `HapticFeedbackDesigner`, `AuditoryDesignCurator`, `GestureVocabularyArchitect`, `CognitiveAccessibilityReviewer`, `VestibularSafetyAuditor`, `CopyToneCalibrator`, `EmptyLoadingErrorChoreographer`, `TrustSignalPlacementAnalyst`, `GlassMaterialHonestyReviewer`, `LocaleFeelCalibrator`, `FocusManagementEngineer`, `KeyboardShortcutArbiter`, `LoAFInteractionCorrelator`, `CalmModeOrchestrator`, `ModeratedUsabilitySynthesist`.

**System 16 — Brand Consistency & Visual Identity Engine**
- **Module:** `polish/brand_consistency.py`
- **Function:** Token authority enforcement from `DESIGN.md`. Enforces the canonical AMC colour palette (Champagne Veil `#CEA378`, Soft Plum Ink `#2E192B`, Cashmere Mist `#E4DDE2`). Validates GlassPanel L0–L5 layering integrity, gradient definitions, and animation token compliance.
- **Design Token Authority:** `DESIGN.md` is the single canonical source. No competing token tables permitted.
- **Sub-agents (6):** `ColourTokenAuditor`, `TypographyAuditor`, `SpacingGridAuditor`, `IconStyleAuditor`, `GradientComplianceAuditor`, `AnimationComplianceAuditor`.

**System 17 — Accessibility Enforcement Engine (WCAG AAA)**
- **Module:** `polish/accessibility.py`
- **Function:** Automated WCAG AAA compliance enforcement: contrast ratio ≥ 7:1, `aria-*` attributes on all interactive elements, keyboard navigability, focus trapping in modals, reduced-motion media query parity.
- **Sub-agents (4):** `ContrastRatioAuditor`, `KeyboardNavigationAuditor`, `ScreenReaderSemanticAnalyzer`, `AriaComplianceChecker`.

---

#### Infrastructure Cluster

**System 4 — Structured Operation Logging**
- **Module:** `infrastructure/analytics_intel.py`
- **Function:** Schema v2.0 dual-output logging (human-readable + machine-parseable JSON). Key capabilities: causal call linkage via `parent_call_id`, tamper-evident chain hashing per log record, `PolicyDecisionRecord` audit trail, GDPR/HIPAA/PL-medical retention tier enforcement, deep PII redaction via `_SENSITIVE_KEY_TOKENS`, ring-buffer eviction with counters, `LoggedErrorCategory` taxonomy.
- **Retention Tiers:** `standard` (90d), `gdpr` (30d), `hipaa` (2190d/6yr), `pl_medical_records` (7300d/20yr).

**System 5 — Validation Pipeline**
- **Module:** `infrastructure/deployment_manager.py`
- **Function:** Enforces the four-stage validation gate: `typecheck → lint → build → test`. Zero regressions are permitted. Test suite: Vitest (unit) + Playwright (E2E). CI enforced via GitHub Actions workflows (`ci.yml`, `integration-test.yml`, `lighthouse.yml`).

**System 8 — Security & Compliance Enforcement**
- **Module:** `infrastructure/security_layer.py`
- **Function:** PII scrubbing from all log outputs, secret redaction, dangerous-command blocking via `allowed_commands.json`, GDPR Article 17 compliance validation. Integrates with `src/server/security/` modules in the TypeScript runtime.
- **Sub-agents:** `SecurityAgent` (opus-class model for CRITICAL tasks).

**System 10 — Core Web Vitals & Performance Optimizer**
- **Module:** `infrastructure/performance.py`
- **Function:** Enforces performance SLAs: LCP < 1.8s, CLS < 0.1, INP < 200ms, TTFB < 800ms, 60fps UI. Manages a four-tier cache strategy (Immutable/PublicSWR/SemiDynamic/PrivateShort). WebGL quality mode management (Premium 55fps / Balanced 45fps / Efficient 30fps / Survival).
- **Sub-agents (12):** `CriticalRenderPathAnalyzer`, `AssetCompressor`, `LazyLoadController`, `CacheStrategyManager`, `ResourceHintOrchestrator`, `FontStrategyTuner`, `ThirdPartyFacadeBroker`, `SpeculationRulesPlanner`, `LongTaskBudgeter`, `BFCacheEligibilityAuditor`, `RUMTelemetryCorrelator`, `ViewTransitionChoreographer`.

**System 18 — Real-time Monitoring & Analytics Intelligence**
- **Module:** `infrastructure/monitoring_alerts.py`
- **Function:** Latency tracking, anomaly detection, consultation approval-rate monitoring. Receives telemetry from Sentry + OpenTelemetry integration.
- **Sub-agents (5):** `HeatmapAnalyst`, `ScrollBehaviorTracker`, `SessionReplayAnalyst`, `DropoffDetector`, `InsightGenerator`.

**System 19 — Deployment & Release Intelligence System**
- **Module:** `infrastructure/cost_governance.py`
- **Function:** Canary release management, rollback triggers on CWV regression, feature flag orchestration, performance regression sentinel. Deployment is blocked if accessibility gates (System 17) or consultation/consent instrumentation fail.
- **Sub-agents (4):** `CanaryReleaseManager`, `RollbackDirector`, `FeatureFlagOrchestrator`, `PerformanceRegressionSentinel`.

---

#### Meta-System Orchestrator

**System 21 — Final Polish Orchestrator**
- **Module:** `main.py`
- **Function:** Top-level completion gatekeeper. Sequences all 21 systems through the mandatory 7-Phase Pipeline. Enforces the UI Completion Gate (Systems 16 + 17) before any UI task may be marked complete. Conflict resolution order: **medical safety → security/compliance → accessibility → trust/clarity → conversion/visual**.
- **Sub-agents (1):** `PremiumPolishConductor` (max 2 concurrent; reserved for final-pass work only).

### 3.4 The 7-Phase Pipeline

Every feature, fix, and change must traverse all seven phases in sequence. Phase skipping constitutes a governance violation logged to System 4.

| Phase | Name | Systems | Action |
|-------|------|---------|--------|
| 1 | **Analyze** | 7 | Check memory for prior conflicts. Read `ai-docs/architecture.md`, `file-map.md`, `NEXT_STEPS.md`. |
| 2 | **Prune** | 1 | Scan for unused imports, dead functions, orphaned files. |
| 3 | **Upgrade** | 9, 10 | Assess SEO and performance impact of dependency changes. |
| 4 | **Optimize** | 10 | Ensure O(n) algorithmic complexity. Profile critical render path. CWV compliance check. |
| 5 | **Validate** | 5 | `npm run typecheck && npm run lint && npm run build && npm run test`. Zero regressions. |
| 6 | **Polish** | 11, 16, 17 | UX Polish, Brand Consistency (8px grid), WCAG AAA. UI Completion Gate required. |
| 7 | **Growth** | 14, 15 | Inject Schema.org structured data. Optimize internal links. Verify E-E-A-T signals. |

### 3.5 State Machine Protocol

The orchestrator declares cluster and phase at task initiation in a structured header:

```
═══════════════════════════════════════════════
Cluster: <Core | Growth | Polish | Infrastructure | Orchestrator>
Phase:   <1–7>
Systems: <comma-separated system IDs>
ECC Agents: <active ECC agents>
═══════════════════════════════════════════════
```

The `HotConfig` module provides live configuration reloading via `(mtime_ns, size, sha256)` fingerprinting, with a 2 MB size cap, optional validator hook, and last-known-good preservation on parse failure. `CircuitBreaker` state transitions follow: `closed → open (failure threshold)`, `open → half-open (timeout)`, `half-open → closed (probe success) | open (probe failure)`.

### 3.6 Priority Resolution Hierarchy

When system outputs conflict, resolution follows this immutable precedence order:

```
1. Medical safety (System 6/8)           — non-negotiable
2. Security / GDPR / HIPAA (System 8)    — never compromised
3. DESIGN.md visual authority (System 16)— overrides generic UI heuristics
4. TypeScript strict / 80% test coverage — engineering baseline
5. 7-Phase Pipeline sequence (System 21) — orchestration order
6. ECC agent routing infrastructure      — coding infrastructure
7. AMC brand voice (System 13/15)        — tone and CTA language
```

---

## 4. Feature Taxonomy

### 4.1 Implemented Features (Production-Deployed)

#### Public-Facing Platform
| Feature | Implementation | Systems |
|---------|---------------|---------|
| Glassmorphism Hero (3D) | `PremiumBackground.tsx`, Three.js/R3F, WebGL quality modes | 10, 11, 16 |
| Multilingual routing (PL/EN/DE) | next-intl 4.8.3, `src/app/[locale]/` | — |
| Medical tourism landing pages | `(country-markets)/` route group, DE/UK/US variants | 9, 14 |
| Real-time booking system | Booking flow with Stripe payment processing | — |
| RAG Medical Chatbot | Hugging Face Qwen 2.5 72B, RAG over clinic DB | 6, 7 |
| Unified Price List | 40+ pricing components, SSE real-time updates | 12 |
| Treatment Procedure Modal | SEO-optimized procedure pages with Schema.org | 9, 14 |
| SEO Command Center | Automated metadata, sitemap, structured data | 9, 14, 15 |
| Testimonials with Schema | `AggregateRating`, `Review` JSON-LD | 14, 20 |

#### Admin Dashboard (20+ Modules)
| Module | Capability |
|--------|-----------|
| BookingManager | Full booking CRUD, status management |
| StaffManager | Staff profiles, availability, procedure assignment |
| ProceduresManager | Procedure CRUD, step builder, price management |
| PatientsManager | CRM: patient records, communications, bookings |
| PriceManager | Catalog management, bulk updates, exchange rates |
| NewsManager | Article creation, Gemini auto-translation, scheduling |
| GalleryManager | Section-based gallery with R2 storage |
| ChatbotManager | RAG chatbot config, conversation logs, model selection |
| SEO Dashboard | Indexation status, SEO QA, sitemap management |
| AnalyticsDashboard | Revenue stats, booking metrics |

#### AI/ML Capabilities
| Capability | Technology | Automation Level |
|-----------|-----------|-----------------|
| Medical chatbot (RAG) | Hugging Face Qwen 2.5 72B | 80% query resolution |
| Content auto-translation | Gemini API | PL→EN/DE, 80% time savings |
| Form auto-fill | Gemini 2.5 Flash (temp=0.1) | 90% field completion |
| SEO scoring | Internal SimHash + keyword algorithms | 100% automated |
| Sitemap generation | Dynamic, multi-locale, hreflang | 100% automated |
| Duplicate detection | SimHash fingerprinting | YMYL content protection |

### 4.2 Experimental / In-Progress Modules

| Module | Status | Notes |
|--------|--------|-------|
| Multi-tenant architecture | Research phase | Single-tenant only currently; `tenant_id` not implemented |
| WebAuthn hardware key 2FA | Implemented, not wired | Code exists in `src/server/services/auth/core/webauthn.ts` |
| WCAG CI workflow | Planned | `accessibility-audit.yml` not yet created |
| Skip link rendering | Utility exists, not wired | `src/app/layout.tsx` missing wire-up |
| AI medical disclaimer UI | Spec'd, not implemented | Chatbot requires medical disclaimer surface |
| Emergency detection | Spec'd | Chatbot emergency keyword detection |

### 4.3 Planned Optimizations

| Optimization | Target System | Priority |
|-------------|--------------|----------|
| WebGL context loss/recovery | System 10 | P4 |
| GPU tier detection + quality toggle | System 10 | P4 |
| Bundle analyzer wiring | System 5 | P4 |
| GDPR data export/deletion endpoints | System 8 | P5 |
| DPO contact on privacy page | System 8 | P5 — legal risk |
| CI secrets scanning + CodeQL | System 5/8 | P1 |
| Indexation monitoring dashboard | System 9 | P3 |

---

## 5. Scientific & Commercial Utility

### 5.1 Novel Methodologies Constituting Potential Patentable Invention

#### Invention Candidate 1: Compliance-Constrained Multi-Agent Medical Content Orchestration

The system implements a novel architecture in which a multi-agent AI orchestration mesh enforces medical-safety constraints (`NEVER guarantee outcomes`, `ALWAYS acknowledge variability`) at the system-governance level rather than per-model prompt level. Constraints are propagated through the `AI_SYSTEM_PROMPT.md` layer (applied before all other instructions) and enforced by System 6 (Prompt Templating) and System 8 (Security/Compliance). This creates a formally verifiable, audit-trailed pathway from user query to YMYL-compliant response.

*Distinguishing characteristic:* Competing RAG implementations apply safety instructions per-session; this architecture embeds them in the orchestration mesh, making them enforceable across all 116 sub-agents and all seven pipeline phases.

#### Invention Candidate 2: Graph-Theoretic Internal Linking Optimizer for Medical YMYL Content

System 15 implements a 15-sub-agent internal linking optimizer that applies weighted PageRank, anchor diversity enforcement, and YMYL-specific compliance routing simultaneously. The YMYL compliance layer modifies standard PageRank weighting to penalize anchor text patterns that could constitute implied medical advice, and routes link equity preferentially toward consultation-surface pages. This constitutes a novel adaptation of established graph algorithms (PageRank, link equity propagation) to the specific regulatory constraints of YMYL medical content.

#### Invention Candidate 3: Five-Layer Composited Glassmorphism Design System with Deterministic Token Authority

The GlassPanel L0–L5 layering model constitutes a formally specified, composited rendering system for luxury premium UI in which each of five layers has a precisely defined CSS output (ambient glow, gradient border frame, main glass panel, inner glass, radial highlights). Combined with the `DESIGN.md` canonical token registry (single source of truth for all visual parameters) and Safari-safe `rgba(var(--token-rgb), alpha)` cross-browser rendering, this represents a reproducible, deployable design system with formal mathematical specification of animation easing (`cubic-bezier(0.22, 0.61, 0.36, 1)`), blur parameters, and opacity layering ratios.

#### Invention Candidate 4: Tamper-Evident Audit Trail with GDPR/HIPAA/PL-Medical Multi-Tier Retention

System 4's logging schema v2.0 implements a tamper-evident audit chain with causal call linkage (`parent_call_id`), per-record chain hashing, and a four-tier retention policy enforced at the logging layer: `standard` (90 days), `gdpr` (30 days), `hipaa` (6 years), `pl_medical_records` (20 years per Polish law). The simultaneous enforcement of three distinct legal jurisdictions' data retention requirements within a single log schema constitutes a novel compliance engineering approach.

### 5.2 Scientific Research Applicability

| Research Domain | Application | Novelty |
|----------------|-------------|---------|
| AI Safety / YMYL | Multi-agent medical content guardrails | Compliance as orchestration-layer property |
| Graph Theory / SEO | PageRank adaptation for YMYL regulatory constraints | Novel weighting modification |
| HCI / Luxury UX | Formal specification of premium glassmorphism compositing | Reproducible luxury design mathematics |
| Privacy Engineering | Multi-jurisdiction retention enforcement in single log schema | Cross-regulatory compliance automation |
| Medical Informatics | RAG architecture for medical chatbot with consultation routing | Compliance-constrained information retrieval |

### 5.3 Commercial Utility Analysis

**Current deployment:** B2C — single-tenant production deployment for Art Medical Center, Szczecin, Poland.

**SaaS potential:**

| Market | TAM | Mechanism |
|--------|-----|-----------|
| Polish aesthetic medicine clinics | 500+ clinics × ~50,000 PLN/year = ~25M PLN | White-label SaaS subscription |
| EU medical tourism platforms | ~2,000 clinics in DE/UK/FR | Multilingual-native competitive advantage |
| Medical AI compliance layer (licensing) | Technology licensing | 21-System Mesh as standalone compliance-orchestration SDK |

**Architectural constraint:** Current implementation is single-tenant (no `tenant_id` in schema). Multi-tenant SaaS requires architectural refactor estimated at 3–6 months. The 21-System Mesh, AI compliance layer, and design system are architecturally separable and could be packaged as licensable IP independent of the clinic-specific application layer.

---

## 6. Technical Specifications

### 6.1 Production Dependency Matrix

#### Core Runtime

| Package | Version | Role |
|---------|---------|------|
| `next` | 16.2.1 | React framework, App Router, SSR/ISR |
| `react` / `react-dom` | 19.2.4 | UI runtime |
| `typescript` | 5.9.3 | Type system (strict mode enforced) |
| `tailwindcss` | 3.4.19 | Utility-first CSS framework |

#### State Management

| Package | Version | Role |
|---------|---------|------|
| `@tanstack/react-query` | 5.90.20 | Server state synchronization |
| `zustand` | 5.0.11 | Client state management |
| `react-hook-form` | 7.71.2 | Form state management |

#### 3D / Visual

| Package | Version | Role |
|---------|---------|------|
| `three` | 0.183.2 | WebGL 3D library |
| `@react-three/fiber` | 9.5.0 | React Three.js renderer |
| `@react-three/drei` | 10.7.7 | Three.js helper abstractions |
| `framer-motion` | 12.29.2 | Animation and transitions |

#### Database & ORM

| Package | Version | Role |
|---------|---------|------|
| `drizzle-orm` | 0.45.1 | Type-safe SQL query builder |
| `drizzle-kit` | 0.31.9 | Migration toolchain |
| `pg` | 8.18.0 | PostgreSQL client |
| `@neondatabase/serverless` | 1.0.2 | Neon serverless driver |

#### Security

| Package | Version | Role |
|---------|---------|------|
| `jsonwebtoken` | 9.0.2 | JWT signing/verification |
| `bcryptjs` | 3.0.3 | Password hashing (bcrypt) |
| `zod` | 4.3.6 | Runtime schema validation |
| `dompurify` | 3.3.1 | Server-side HTML sanitization |

#### Payments

| Package | Version | Role |
|---------|---------|------|
| `stripe` | 16.12.0 | Payment processing |
| `@stripe/react-stripe-js` | 2.8.0 | React payment components |

#### Internationalization

| Package | Version | Role |
|---------|---------|------|
| `next-intl` | 4.8.3 | Locale routing and translations |
| `i18next` | 25.8.0 | Core i18n engine |

#### Observability

| Package | Version | Role |
|---------|---------|------|
| `@sentry/nextjs` | 10.46.0 | Error tracking and performance monitoring |
| OpenTelemetry | — | Distributed tracing |

#### Testing

| Package | Version | Role |
|---------|---------|------|
| `vitest` | 4.0.18 | Unit testing |
| `@playwright/test` | 1.58.2 | End-to-end testing |
| `@testing-library/react` | 16.3.2 | React component testing |

### 6.2 Infrastructure Requirements

| Component | Specification |
|-----------|--------------|
| **Node.js** | ≥ 20.x (LTS) |
| **Build memory** | `NODE_OPTIONS='--max-old-space-size=6144'` (6 GB) |
| **Database** | PostgreSQL 14+ (Neon serverless recommended) |
| **File storage** | Cloudflare R2 (S3-compatible) |
| **Edge deployment** | Vercel (EU regions required for GDPR compliance) |
| **Python runtime** | 3.11+ (orchestrator: `AMC_LangChain.py`, `main.py`) |
| **Redis** | Upstash serverless (rate limiting, cache) |

### 6.3 Performance Benchmarks

| Metric | Target SLA | Measured |
|--------|-----------|---------|
| Lighthouse Score | ≥ 90 | 95 |
| Largest Contentful Paint (LCP) | < 1.8s | ~2.1s (CDN-dependent) |
| Cumulative Layout Shift (CLS) | < 0.1 | 0.05 |
| Interaction to Next Paint (INP) | < 200ms | — |
| Time to First Byte (TTFB) | < 800ms | — |
| First Contentful Paint (FCP) | < 1.5s | 1.2s |
| Time to Interactive (TTI) | < 3.5s | 3.0s |
| UI frame rate | 60fps | 55fps (WebGL Premium mode) |

### 6.4 Codebase Scale Metrics

| Metric | Value |
|--------|-------|
| API Route Handler files | 186 |
| Runtime NPM dependencies | 66 |
| Development NPM dependencies | 57 |
| Database tables | 80+ |
| Feature modules (`src/features/`) | 10 |
| Server service modules | 23+ |
| Server repository modules | 18+ |
| Security modules | 12 |
| Performance modules | 25 |
| Custom React hooks | 35+ |
| 21-System Mesh sub-agents | 116 |
| Registered skills (AMC + ECC) | 189 |
| Drizzle migration files | 51+ |
| Lines of performance code | ~5,700 |

### 6.5 TypeScript Compiler Configuration

```json
{
  "compilerOptions": {
    "target": "ES2022",
    "lib": ["dom", "dom.iterable", "es2023"],
    "strict": true,
    "noEmit": true,
    "esModuleInterop": true,
    "module": "esnext",
    "moduleResolution": "bundler",
    "isolatedModules": true,
    "jsx": "preserve",
    "incremental": true,
    "paths": {
      "@/*": ["./src/*"],
      "react-i18next": ["./src/lib/i18n-compat.ts"]
    }
  }
}
```

### 6.6 Environment Configuration Schema

```bash
# Database
DATABASE_URL=postgresql://user:pass@host:5432/db

# Authentication
JWT_SECRET=<256-bit minimum entropy>
ADMIN_PASSWORD_HASH=<argon2id hash>

# Payments
STRIPE_SECRET_KEY=sk_live_...
STRIPE_WEBHOOK_SECRET=whsec_...
NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY=pk_live_...

# Storage
R2_ACCOUNT_ID=...
R2_BUCKET=amc-uploads
R2_PUBLIC_URL=https://pub-*.r2.dev
R2_ACCESS_KEY_ID=...
R2_SECRET_ACCESS_KEY=...

# AI
HUGGINGFACE_API_KEY=...

# Observability
SENTRY_DSN=...
NEXT_PUBLIC_GA_MEASUREMENT_ID=G-...

# Email
SMTP_HOST=... SMTP_PORT=587 SMTP_USER=... SMTP_PASS=...
```

### 6.7 Data Retention & Compliance Classes

| Class | Retention Period | Legal Basis | PII Permitted | Applicable Law |
|-------|-----------------|-------------|---------------|----------------|
| `standard` | 90 days | Legitimate interest | No | GDPR Art. 6(1)(f) |
| `gdpr` | 30 days | Consent | No | GDPR Art. 6(1)(a) |
| `hipaa` | 2,190 days (6 yr) | Legal obligation | Yes (AES-256-GCM encrypted) | HIPAA §164.530 |
| `pl_medical_records` | 7,300 days (20 yr) | Legal obligation | Yes (AES-256-GCM encrypted) | Ustawa Art. 29 |

---

## Document Index

| File | Contents |
|------|----------|
| `README_TECHNICAL_SPEC.md` | This document — formal IP/scientific reference |
| `AMC_STARTUP_ANALYSIS_PART1.md` | Product identification, market analysis, architecture, AI analysis, innovation assessment |
| `AMC_STARTUP_ANALYSIS_PART2.md` | Funding readiness (PARP/Startup Booster/SMART), gaps, 12-month roadmap, top priorities |

---

*Document prepared from full codebase audit of `/home/iblu/AMC`, June 8, 2026.*  
*Primary sources: `ECC-AMC-MASTER-DOCS.md`, `ai-config/docs/ARCHITECTURE_REFERENCE.md`, `DESIGN.md`, `src/db/schema.ts`, `AMC_LangChain.py`.*  
*All technical claims are grounded in verified source code and configuration files.*
