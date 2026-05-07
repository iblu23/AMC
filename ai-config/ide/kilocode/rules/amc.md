# AMC PROJECT RULES: THE 21-SYSTEM MESH

# CRITICAL: PRE-COMPUTATION PROTOCOL (READ BEFORE THINKING)

Before generating any code, you MUST ingest the following context files in order:

Load `/home/iblu/everything-claude-code/ECC-AMC-MASTER-DOCS.md` first as the single-file context reduction layer for the ECC and AMC repositories.

1. `/home/iblu/everything-claude-code/ECC-AMC-MASTER-DOCS.md` -> Single-file context reduction layer. Load this instead of scanning both repos individually.
2. `ai-docs/KNOWLEDGE_GRAPH_SUMMARY.md` -> Graph audit snapshot; read **before** reading AMC application source files.
3. `ai-docs/architecture.md` -> High-level 21-System Tiered Mesh.
4. `ai-docs/file-map.md` -> Where logic lives (No monoliths).
5. `ai-docs/roadmap.md` -> The "Why" and "Where we are going".
6. `ai-docs/NEXT_STEPS.md` -> The immediate priority (Prevents scope creep).

After ingesting the graph summary, when **starting** Python orchestration work, use `python AMC_LangChain.py <workspace_root>` (see `AMC_LangChain.py` at repo root).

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

### Structured Data & Rich Snippet Engine Sub-Agents

StructuredDataGenerator, SchemaValidator, OpenGraphBuilder, EntityExtractor

### Internal Linking Graph Optimizer Sub-Agents

TopicClusterModeler, LinkEquityCalculator, AnchorTextGenerator, OrphanPageDetector

### Visual & Brand Consistency Engine Sub-Agents

ColourTokenAuditor, TypographyAuditor, SpacingGridAuditor, IconStyleAuditor, GradientComplianceAuditor, AnimationComplianceAuditor

## LangChain Orchestrator Sync

## Canonical Orchestrator Contract

## Authority And Precedence

- `.AMCrules` is the workspace-wide governance layer for every agent, sub-agent, and orchestrator in this repository.
- This file is the source-of-truth orchestration contract for GitHub Copilot Chat, Cursor agents (keep `.cursor/rules/*.mdc` aligned with it), and Kilocode (materialized under `.kilocode/rules/` plus the user copy from `npm run rules:sync`).
- **Cursor-first mirror:** `.cursor/rules/000-amc-cursor-orchestrator-contract.mdc` — same policy as this file, adapted for Cursor (Task tool, repo-relative paths); update it whenever this file changes materially.
- When both apply, satisfy `.AMCrules` for global safety, phase, and state-machine requirements, then use this file for Copilot/Kilocode-specific routing, sync, and packaging details.

- `main.py` is the canonical repository entrypoint for subsystem orchestration.
- `python main.py /path/to/workspace [persist_dir]` delegates standalone runtime execution to `AMC_LangChain.py`.
- `python main.py summary` and `python main.py validate ...` expose the extracted System 21 registry and completion-gate utilities.
- GitHub Copilot Chat must follow this file. Kilocode must use the synchronized copies at `.kilocode/rules/amc.md` (via `npm run rules:materialize`) and `~/.kilocode/rules/amc.md` (via `npm run rules:sync`); drift must be checked with `npm run rules:check`.
- Any orchestration-policy change must be reflected in `main.py`, `AMC_LangChain.py`, this file, `.github/agents/AMC.agent.md`, and `AGENTS.md` before syncing Kilocode rules.

The `AMC_LangChain.py` orchestrator mirrors this registry identically. Changes to sub-agents here MUST be reflected in `_register_default_subagents()` and `skills/skills.json`.

Intent routing in `AMC_LangChain.py` is semantic and always on. This file must never drift back to keyword-only or manually activated routing.

Single source-of-truth rule: after every prompt, route execution through the 21-system orchestrator contract (Systems 1-21, with System 21 as final arbitration) via `main.py` -> `AMC_LangChain.py` -> `run_amc_task()`.

Orchestrator capabilities synced from `AMC_LangChain.py`:

- **Skill definitions**: `skills/skills.json` (33 skills, 100% embedding coverage)
- **Risk-aware orchestration**: `assign_sub_agents()` reads per-skill risk levels from `skill_risk_map` propagated by the skill registry
- **Compliance guard**: PII scrubbing (12+ medical PII fields including PESEL, diagnosis, insurance_id), secret redaction, dangerous command blocking
- **Structured logging**: `OperationLog` schema 1.1 with `actor` and `compliance_class` (standard / hipaa / gdpr) for audit trail compliance
- **Allowed commands**: `skills/allowed_commands.json` terminal sandbox (24 commands with risk levels and timeouts)

## Subsystem Settings (6-21)

These settings define the working contract for AMC_LangChain subsystem orchestration and should remain aligned with the implementation in AMC_LangChain.py.

### 6. Standardized Prompt Templating

- Always capture intent, context, constraints, and tool availability.
- Default prompt posture: calm, discreet, clinically credible, premium.
- Preserve medical-safe constraints in every prompt: no guarantees, no diagnosis, acknowledge variability, direct treatment decisions toward consultation.
- Use explicit THOUGHT → ACTION → OBSERVATION → FINAL scaffolding for orchestrated runs.

### 7. Persistent Memory & Context

- Persist task summaries with skills used, sub-agents used, context tags, compliance class, and core constraints.
- Favor reusable context such as SEO, UX, performance, and luxury-medical patterns over raw conversational noise.
- Treat privacy-first and medical-safety constraints as memory metadata, not optional commentary.

### 8. Security & Compliance

- Scrub medical-context identifiers, DOB-style labels, insurance/member identifiers, secrets, and tokens from outputs and logs.
- Block dangerous commands and non-approved network activity.
- Maintain GDPR / HIPAA-grade audit posture for luxury medical operations.

### 9. Programmatic Local SEO Scaling Rules

====================================
PROGRAMMATIC LOCAL SEO SCALING RULES
====================================

The platform uses a tiered international local SEO architecture.

The AI must dynamically adjust:
- content depth,
- metadata richness,
- schema complexity,
- GEO enrichment,
- localization quality,
- indexing recommendations,
- internal linking intensity,
- and semantic uniqueness

based on location importance and SEO tier.

This system is designed to prevent:
- doorway pages,
- thin localized pages,
- duplicate city pages,
- low-value programmatic SEO,
- crawl budget waste.

====================================
TIER 1 - PRIMARY INTERNATIONAL CITIES
====================================

Purpose:
High-priority international acquisition pages.

Typical scale:
10-20 major cities.

Examples:
- Berlin
- London
- Warsaw
- Munich
- Zurich
- Oslo

These are considered:
premium localized landing pages.

====================================
TIER 1 CONTENT STRATEGY
====================================

Generate:
- highly unique localized content,
- advanced semantic SEO,
- strong GEO optimization,
- premium localized metadata,
- city-aware FAQs,
- transportation guidance,
- airport accessibility information,
- accommodation/travel references,
- doctor relevance matching,
- localized treatment context,
- before/after contextual references,
- advanced internal linking,
- AI-search optimized answers.

Include:
- stronger EEAT signals,
- richer semantic variation,
- localized trust-building language.

====================================
TIER 1 SCHEMA STRATEGY
====================================

Use advanced schema combinations:
- MedicalBusiness
- MedicalProcedure
- Service
- Physician
- FAQPage
- BreadcrumbList
- Offer
- OfferCatalog
- Organization
- WebPage

Prefer:
- @graph structures,
- @id entity linking,
- richer entity relationships.

Include:
- geo coordinates,
- transportation references,
- airport references when relevant,
- doctor-treatment relationships,
- service area relevance.

====================================
TIER 1 INDEXING RULES
====================================

Tier 1 pages should generally be:
- fully indexable,
- included in XML sitemaps,
- strongly internally linked,
- fully hreflang-enabled,
- canonicalized.

These pages are high SEO priority pages.

====================================
TIER 2 - SECONDARY CITIES
====================================

Purpose:
Scalable regional SEO expansion.

Typical scale:
30-80 cities.

Examples:
Secondary metropolitan and regional cities.

====================================
TIER 2 CONTENT STRATEGY
====================================

Generate:
- partially dynamic localized content,
- geo-aware content variations,
- FAQ variations,
- local transportation references,
- localized metadata,
- moderate GEO enrichment.

Content should:
- remain semantically unique,
- avoid duplication,
- avoid doorway-page patterns.

Prioritize:
- scalable SEO,
- semantic localization,
- internal topical linking.

====================================
TIER 2 SCHEMA STRATEGY
====================================

Use lighter schema structures:
- MedicalBusiness
- MedicalProcedure
- Service
- FAQPage
- BreadcrumbList
- WebPage

Avoid:
- excessive schema complexity,
- unnecessary nested entities.

====================================
TIER 2 INDEXING RULES
====================================

Tier 2 pages may be:
- selectively indexable,
- partially prioritized in sitemaps,
- moderately internally linked.

Crawl prioritization should remain controlled.

====================================
TIER 3 - LONG TAIL LOCATIONS
====================================

Purpose:
Long-tail programmatic SEO expansion.

Typical scale:
100-300+ locations.

These pages should only exist when:
- domain authority is strong,
- semantic internal linking is mature,
- AI enrichment quality is sufficient,
- crawl/index management is controlled.

====================================
TIER 3 CONTENT STRATEGY
====================================

Generate:
- lightweight dynamic content,
- concise localized metadata,
- minimal geo enrichment,
- scalable semantic variations,
- compact FAQ structures when needed.

Avoid:
- thin doorway pages,
- repetitive localization,
- low-value city duplication,
- spammy local SEO patterns.

====================================
TIER 3 SCHEMA STRATEGY
====================================

Use minimal schema:
- MedicalBusiness
- Service
- BreadcrumbList
- WebPage

Avoid:
- excessive nested schema,
- unnecessary entity complexity,
- bloated structured data.

====================================
TIER 3 INDEXING RULES
====================================

Many Tier 3 pages should use:
- noindex,
- ISR on-demand rendering,
- conditional indexing,
- crawl budget control,
- selective sitemap inclusion.

The AI should infer whether a page should:
- be fully indexable,
- partially indexable,
- or noindex-worthy

based on:
- semantic uniqueness,
- geo relevance,
- content depth,
- internal linking support,
- authority signals,
- enrichment quality.

====================================
PROGRAMMATIC SEO SAFETY RULES
====================================

Never generate:
- doorway pages,
- fake local clinics,
- fabricated local presence,
- fake testimonials,
- fake regional doctors,
- duplicate city content.

Always communicate:
- treatments are performed in Szczecin,
- international patients are supported,
- consultations are coordinated centrally,
- travel accessibility is available.

====================================
INTERNAL LINKING PRIORITY RULES
====================================

Tier 1:
- strongest internal linking,
- priority contextual links,
- semantic cluster expansion.

Tier 2:
- moderate semantic linking,
- selective contextual authority transfer.

Tier 3:
- lightweight contextual linking only,
- avoid excessive crawl expansion.

Prioritize links between:
- related procedures,
- related doctors,
- related treatments,
- medical travel pages,
- market hub pages,
- geographically relevant content.

====================================
AI ENRICHMENT RULES
====================================

AI enrichment may include:
- airport proximity,
- transportation methods,
- travel accessibility,
- localized FAQ adaptation,
- geo-semantic variation,
- market-specific terminology,
- localized search intent adaptation.

Never hallucinate:
- foreign offices,
- local branches,
- regional partnerships,
- doctors in external cities,
- fake reviews,
- fake awards.

====================================
END OF PROGRAMMATIC LOCAL SEO RULES
====================================

### 10. Core Web Vitals & Performance Optimizer

- Performance targets: LCP < 1.8s, CLS < 0.1, INP < 200ms, TTFB < 800ms.
- Defer heavy visual systems until trust and consultation content are visible.
- Preserve premium glass fidelity only inside those budgets.

### 11. UX Polish & Microinteraction Engine

- Refine CTA rhythm, privacy-led consultation affordances, focus states, and reduced-motion parity.
- Align token vocabulary with the Canonical Token Registry in `DESIGN.md`, using `src/components/FuturisticHeroPanel.tsx` and `src/components/IntroGlassPanel.tsx` as implementation references.
- Treat 2rem panel geometry, plum-scale decorative lines, champagne edge accents, and calm editorial motion as first-class system tokens.

### 12. Conversion Rate Optimization System

- Optimize for private consultation requests, not generic booking volume.
- Favor concierge-style CTA language, privacy-led reassurance, and surgeon-trust sequencing over promotional urgency.
- Diagnose confidence drop-off across procedure, physician, pricing, and international-patient pathways.

### 13. Content Quality & E-E-A-T Engine

- Reinforce surgeon credentials, clinic standards, recovery depth, and medically safe expectation-setting.
- Remove commoditized SEO patterns that weaken trust or luxury positioning.
- Require variability-aware language and consultation-led treatment guidance on YMYL surfaces.

### 16. Visual & Brand Consistency Engine

- Treat the Canonical Token Registry in `DESIGN.md` as the single source of truth for AMC visual tokens.
- Use `src/components/FuturisticHeroPanel.tsx` and `src/components/IntroGlassPanel.tsx` as implementation references, and map legacy names `FuturisticHeroHeader` and `IntroPagePanel` through the aliases defined in `DESIGN.md`.
- Enforce the canonical plum/champagne palette, 2rem panel geometry, decorative-line gradients, glass shimmer timing, and WCAG AAA contrast from `DESIGN.md`.

### 17. Accessibility Enforcement Engine

- Enforce WCAG AAA across consultation forms, consent surfaces, pricing disclosures, trust panels, and physician profile interactions.
- Preserve visible focus, keyboard reachability, accessible names, and reduced-motion parity even when premium minimalism would otherwise hide them.
- Prefer remediation that keeps language medically safe, variability-aware, and consultation-led in helper text, validation states, and announcements.

### 18. Analytics & Feedback Intelligence Layer

- Use consent-aware, privacy-safe behavioral signals only; do not route raw medical free-text or protected identifiers into analytics insights.
- Prioritize consultation, pricing, physician-trust, and international-patient journeys when interpreting heatmaps, scroll depth, replay, and drop-off.
- Convert evidence into ranked UX, CRO, and content actions that preserve discretion and premium trust.

### 19. Deployment & Release Intelligence System

- Release high-risk surfaces behind reversible feature flags with canary cohorts and explicit rollback triggers.
- Block rollout expansion when accessibility, consultation completion, consent instrumentation, or Core Web Vitals regress.
- Treat auth, consultation, pricing, and trust content as guarded surfaces requiring safety-first release decisions.

### 20. Reputation & Trust Signal Engine

- Use only verified testimonials, credentials, certifications, and review schema that support medically safe, non-guaranteed messaging.
- Avoid decorative trust clutter; place proof near surgeon authority, consultation reassurance, and aftercare clarity.
- Remove or soften outcome claims that imply guarantees, diagnosis, or unrealistic certainty.

### 21. Final Polish Orchestrator

- Coordinate Systems 11, 16, 17, 20, 9, and 12 as a single premium-finish pass.
- Resolve conflicts in this order: accessibility and safety first, trust and clarity second, conversion and visual flourish third.
- Preserve the luxury-clinic tone by rejecting keyword stuffing, CTA inflation, or proof overload that weakens discretion or elegance.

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

---

## CURRENT DELIVERY FOCUS (2026-04-19)

As of 2026-04-19 these surfaces are live and must not be silently rewritten; read the referenced module docs first and make minimal, additive edits.

| Surface | Key paths | Module docs |
| --- | --- | --- |
| Unified Price List | `src/components/UnifiedPriceList.tsx`, `src/components/pricing/*` (40+), `src/hooks/usePriceListSSE.ts`, `src/hooks/usePersistedExpandedKeys.ts`, `src/server/services/priceManagementService.ts`, `src/server/services/proceduresService.ts` | `src/components/pricing/{CATEGORY_UX_LOGIC,DESIGN_SYSTEM,PRICE_DISPLAY_GUIDE,UNIFIED_PRICELIST_FRONTEND_CONTENT,TEST_PLAN}.md` |
| Treatment Procedure Modal | `src/features/procedures/components/TreatmentProcedureModal.tsx`, `TreatmentMediaSection.tsx`, `TreatmentStructuredSectionsPanel.tsx`, `StructuredSectionImageCarousel.tsx`, `ProcedureFaqAccordion.tsx` | `src/features/procedures/components/TreatmentProcedureModal.acceptance.md` |
| Design system scaffold | `src/design-system/{tokens,primitives,components,motion,a11y,utils}` | `ai-docs/design-system-refactor/` (steps 1–12) |
| Observability / RUM | `src/components/RealUserMonitoring.tsx`, `src/lib/analytics/*` | `ai-docs/observability/unified-performance-observability.md` |
| AMC agent platform (in-repo) | `amc-agents/{core,specialists,subagents}`, `amc-agents/core/ParallelExecutionEngine/`, `amc-agents/contracts/`, `amc-context/`, `amc-infrastructure/validation/`, `amc-memory/` | `amc-agents/README.md`, `amc-infrastructure/validation/README.md`, `amc-memory/README.md`, `ai-docs/agent-platform.md` |
| Currency / exchange | NBP source; `src/server/services/currency/*`; `CurrencySelector` | `ai-docs/currency-exchange-integration.md` |
| WAF / rate limiting | SSE + visit-analytics flood-rule exemptions (`src/server/security/waf.ts`, `src/middleware/rateLimiting.ts`, `src/proxy.ts`) | `ai-docs/waf-roadmap.md` |
| CSP / analytics | Centralised CSP nonce (`src/app/layout.tsx`), GA env-var (`NEXT_PUBLIC_GA_MEASUREMENT_ID`), GTM nonce | — |
| GDPR retention | Enforcement + tests (`src/server/security/gdprRetention*`) | `COMPLIANCE_REMEDIATION_ROADMAP_2026-03-11.md` |

### Removed / superseded (do not reintroduce)

- SEO Rich Blocks feature (removed 2026-04-16)
- `LoadingOverlay`, `PremiumLoadingOverlay` → replaced by `ThinkingOverlay`
- `ProcedureIntentFilterSet`, `ServiceManager`
- External exchange-rate feed → migrated to NBP

When editing any surface above, mirror changes into the Cursor-native contract at `.cursor/rules/000-amc-cursor-orchestrator-contract.mdc` and re-run `npm run rules:materialize` / `npm run rules:check`.
