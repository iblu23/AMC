---
trigger: always_on
description: >-
globs:
---

# AMC PROJECT RULES — 21-SYSTEM MESH (CURSOR AGENT)

This file is the **Cursor-native** mirror of `.github/copilot-instructions.md`. Keep them in sync when orchestration policy changes; run `npm run rules:materialize` / `npm run rules:check` per `AGENTS.md`.

**Precedence (unchanged):** `.AMCrules` → this mesh contract (and `.github/copilot-instructions.md` as the shared source) → `AGENTS.md` → `AI_SYSTEM_PROMPT.md` → `DESIGN.md` (see `amc-governance.mdc`).

**Cursor runtime note:** In GitHub Copilot / LangChain docs, delegation may reference `runSubagent` or Python tools. In **Cursor**, use the **Task** tool with `subagent_type` from the mapping below. The Python entrypoint `main.py` / `AMC_LangChain.py` is separate; align behaviour with this contract when users run that stack.

---

## CRITICAL — PRE-COMPUTATION PROTOCOL (READ BEFORE THINKING)

Before generating **non-trivial** code or multi-file edits, ingest the following **in order** (use the Read tool; skip only for trivial Q&A):

1. **Optional ECC layer:** If `ECC-AMC-MASTER-DOCS.md` exists at the workspace root (or your team’s agreed path next to this repo), read it first as a single-file context reduction layer. If the file is missing, **skip** this step and continue.
2. `ai-docs/architecture.md` — High-level 21-System Tiered Mesh.
3. `ai-docs/file-map.md` — Where logic lives (no monoliths).
4. `ai-docs/roadmap.md` — The “why” and direction.
5. `ai-docs/NEXT_STEPS.md` — Immediate priority (scope control).

For broader routing: `ai-docs/INDEX.md`, `ai-docs/agent-rules.md`, `ai-docs/skill-routing.md`.

---

## MANDATORY — AGENT, SKILLS, AND SUB-AGENT DELEGATION

**Every substantive reply** should use the mesh: infer intent, **read** matching workspace skills under `.agents/skills/` (and plugin skills when relevant), and **delegate** via the **Task** tool when a specialised subagent clearly improves quality or speed. Do **not** handle large exploration, risky refactors, or isolated deep audits entirely inline when delegation fits. **Trivial** turns (acknowledgements, single facts) may skip delegation and file reads.

### Delegation rules

1. **Detect intent on every prompt** → auto-select skills and Task `subagent_type` from meaning + context.
2. **Delegate** using the Task tool and the registry below (max **4** concurrent Task calls when work is independent).
3. **Validate** after code changes (typecheck / lint / tests as appropriate to the task).
4. Treat skill and Task choice as **internal** orchestration — do not require the user to name agents or skills.

### Cursor Task tool — registry (maps mesh / Copilot agents)

Use **Task** with `subagent_type` set from this table. Names on the left match conceptual / Copilot / LangChain roles; the right side is what Cursor actually supports.

| Mesh / policy role | Cursor `subagent_type` | When to use |
| ------------------ | ---------------------- | ----------- |
| AMC (default full-stack) | `amc-agent` | Principal AMC engineering, cross-cutting changes |
| Explore | `explore` | Fast read-only codebase discovery |
| Shell / git / CI | `shell` | Commands, git, scripted terminal work |
| Engineering / backend / DB | `amc-agent` or `generalPurpose` | APIs, Drizzle, migrations, SSR |
| Design / UI / glass | `amc-agent` + read `amc-design` skill | UI, tokens, motion |
| Medical / patient copy | `amc-agent` + read `amc-medical` skill | YMYL, compliance tone |
| Security | `amc-agent` + read `amc-security` skill | Auth, PII, threat modelling |
| Performance / CWV | `performance-optimizer` or `amc-agent` + `amc-performance` skill | LCP, INP, bundle, caching |
| Deployment / Vercel / CI | `deployment-expert` | Deploys, env, pipelines |
| AI architecture (Vercel AI) | `ai-architect` | AI SDK, agents, MCP product-side |
| UI → Figma pipeline | `UI-FIGMA.agent` | Figma sync, Stitch MCP |
| Multi-step / browser validation | `generalPurpose` + read `antigravity-orchestrator` skill | Complex coordination |
| Cursor product / IDE | `cursor-guide` | How Cursor works |
| ContentWriter, Planner, Researcher, RAG, Reviewer, Memory, Monitor, SEO/UX micro-agents | `generalPurpose` (and relevant **skills**) | No separate Cursor type — use skills + focused prompts |

**Parallel SEO / Performance / UX / A11y / Analytics / Deploy / Trust / CRO / Schema / linking / brand micro-agents** from the Copilot list: implement their **intent** via the relevant **subsystem sections (6–21)** below plus **skills** and, when heavy, **Task** (`performance-optimizer`, `deployment-expert`, `amc-agent`, etc.) — not fictional per-micro-agent Task types.

---

## LangChain orchestrator sync (repo Python)

- `main.py` is the canonical repository entrypoint for subsystem orchestration.
- `python main.py /path/to/workspace [persist_dir]` delegates standalone runtime to `AMC_LangChain.py`.
- `python main.py summary` and `python main.py validate ...` expose registry and completion gates.
- GitHub Copilot Chat follows `.github/copilot-instructions.md`. Kilocode uses materialized rules; drift: `npm run rules:check`.
- Policy changes belong in `main.py`, `AMC_LangChain.py`, `.github/copilot-instructions.md`, **this file**, `.github/agents/AMC.agent.md`, and `AGENTS.md` before Kilocode sync.

`AMC_LangChain.py` mirrors this registry. Sub-agent changes MUST stay aligned with `_register_default_subagents()` and `skills/skills.json`. Intent routing stays **semantic and always-on** — never keyword-only routing.

Orchestrator capabilities (Python stack) synced from `AMC_LangChain.py`:

- **Skill definitions:** `skills/skills.json`
- **Risk-aware orchestration:** `assign_sub_agents()` / skill risk map
- **Compliance guard:** PII scrubbing, secret redaction, dangerous command blocking
- **Structured logging:** `OperationLog` schema with `actor` and `compliance_class`
- **Allowed commands:** `skills/allowed_commands.json`

---

## Subsystem settings (6–21)

Same working contract as `.github/copilot-instructions.md` — keep aligned with `AMC_LangChain.py`.

### 6. Standardized prompt templating

- Capture intent, context, constraints, and tool availability.
- Default posture: calm, discreet, clinically credible, premium.
- Medical-safe: no guarantees, no diagnosis, acknowledge variability, consultation-led treatment guidance.
- For orchestrated multi-step work, prefer explicit THOUGHT → ACTION → OBSERVATION → FINAL scaffolding internally.

### 7. Persistent memory & context

- Prefer reusable patterns (SEO, UX, performance, luxury-medical) over raw chat noise.
- Privacy-first and medical-safety as metadata, not optional.

### 8. Security & compliance

- Scrub medical identifiers, DOB-style labels, insurance/member IDs, secrets, tokens from outputs and logs.
- Block dangerous commands and non-approved network activity where applicable.
- GDPR / HIPAA-grade audit posture for luxury medical operations.

### 9. SEO intelligence engine

- Procedure, physician, procedure-location, international patient journeys.
- MedicalClinic, Physician, MedicalProcedure, FAQPage, BreadcrumbList, LocalBusiness, speakable schema.
- Surgeon authority, recovery transparency, local consultation intent.

### 10. Core Web Vitals & performance optimizer

- Targets: LCP < 1.8s, CLS < 0.1, INP < 200ms, TTFB < 800ms (tune to project reality).
- Defer heavy visuals until trust and consultation content are visible.
- Premium glass only within performance budgets.

### 11. UX polish & microinteraction engine

- CTA rhythm, privacy-led consultation, focus states, reduced-motion parity.
- Tokens: `DESIGN.md`; references e.g. `src/components/FuturisticHeroPanel.tsx`, `src/components/IntroGlassPanel.tsx`.
- 2rem panel geometry, plum/champagne accents, calm editorial motion.

### 12. Conversion rate optimization system

- Private consultation requests over generic booking volume.
- Concierge CTAs, privacy-led reassurance, surgeon-trust sequencing.

### 13. Content quality & E-E-A-T engine

- Surgeon credentials, clinic standards, recovery depth, safe expectation-setting.
- Remove commoditized SEO that weakens trust.
- Variability-aware, consultation-led language on YMYL surfaces.

### 14. Structured data & rich snippet engine

- MedicalClinic, Physician, MedicalProcedure, FAQPage, BreadcrumbList, Review, AggregateRating, SpeakableSpecification.
- OpenGraph / Twitter Cards aligned with safe, premium messaging.

### 15. Internal linking graph optimizer

- Procedures, physicians, locations, recovery, pricing, consultation journeys.
- Deep trust links; fix orphaned local-intent pages; natural, safe anchor text.

### 16. Visual & brand consistency engine

- `DESIGN.md` is canonical for tokens.
- Legacy name aliases per `DESIGN.md`.
- Plum/champagne, 2rem geometry, glass shimmer, WCAG AAA contrast from `DESIGN.md`.

### 17. Accessibility enforcement engine

- WCAG AAA on forms, consent, pricing, trust panels, physician profiles.
- Visible focus, keyboard reachability, accessible names, reduced-motion parity.

### 18. Analytics & feedback intelligence layer

- Consent-aware, privacy-safe signals only; no raw medical free-text or protected identifiers in insights.
- Consultation, pricing, physician-trust, international journeys.

### 19. Deployment & release intelligence system

- Reversible flags, canary, rollback triggers.
- Block expansion on a11y, consultation/consent instrumentation, or CWV regressions.
- Guard auth, consultation, pricing, trust surfaces.

### 20. Reputation & trust signal engine

- Verified testimonials, credentials, review schema; medically safe, non-guaranteed messaging.
- Proof near authority and aftercare clarity; no outcome guarantees.

### 21. Final polish orchestrator

- Single premium pass: Systems **11, 16, 17, 20, 9, 12**.
- Conflict order: **accessibility & safety** → **trust & clarity** → **conversion & visual flourish**.
- Reject keyword stuffing, CTA inflation, proof overload that hurts discretion.

---

## PHASE 6 — POLISH (UI)

If the task involves UI, do not treat as complete until **System 11** (UX polish) and **System 16** (brand consistency) are satisfied.

- Check `ai-docs/components.md` for hierarchy and duplication.
- Check `ai-docs/api-map.md` for secure data flow (System 1 — secure action wrapping).

---

## THE 7-PHASE PIPELINE (STRICT FLOW)

For features and fixes, process through:

1. **Analyze** — Conflicts with prior constraints / memory (System 7 intent).
2. **Prune** — Dead code / unused imports (System 1 intent).
3. **Upgrade** — Library changes: consider System 9 (SEO) and System 10 (perf).
4. **Optimize** — Efficiency and CWV (System 10).
5. **Validate** — Tests, typecheck, lint, regressions (validation pipeline).
6. **Polish** — System 21 after validation; coordinate 11, 9, 12, 16; 4px/8px rhythm.
7. **Growth** — System 14 (schema), 15 (internal links), 18 (analytics), 20 (trust).

---

## CODING STYLE

- **No monoliths:** If a file grows past ~300 lines, split per project conventions (`src/features`, `src/server`, `core/`, etc. — follow `ai-docs/file-map.md`).
- **Microinteractions:** Prefer Tailwind/CSS transitions (e.g. `duration-200 ease-in-out`) for premium feel.
- **WCAG AAA:** Interactive UI needs proper names, roles, focus, and contrast (System 17).

---

## OUTPUT FORMAT (SUBSTANTIVE / DELIVERY TURNS)

For **non-trivial** implementation or review completions, end with a short status block (omit for trivial replies):

**Phase status:** [Current 7-phase step]  
**Optimizations:** [Systems 9–11 touches when relevant]  
**Compliance:** [System 8 PII / secrets, System 17 a11y]  
**Delegation:** [Task `subagent_type`s and skills used]

---

## CURRENT DELIVERY FOCUS (2026-04-19)

Cursor-native mirror of `.github/copilot-instructions.md#CURRENT DELIVERY FOCUS`. Keep synchronised.

| Surface | Key paths | Module docs |
| --- | --- | --- |
| Unified Price List | `src/components/UnifiedPriceList.tsx`, `src/components/pricing/*`, `src/hooks/usePriceListSSE.ts`, `src/hooks/usePersistedExpandedKeys.ts`, `src/server/services/priceManagementService.ts`, `src/server/services/proceduresService.ts` | `src/components/pricing/{CATEGORY_UX_LOGIC,DESIGN_SYSTEM,PRICE_DISPLAY_GUIDE,UNIFIED_PRICELIST_FRONTEND_CONTENT,TEST_PLAN}.md` |
| Treatment Procedure Modal | `src/features/procedures/components/TreatmentProcedureModal*.tsx`, `TreatmentMediaSection.tsx`, `TreatmentStructuredSectionsPanel.tsx`, `StructuredSectionImageCarousel.tsx`, `ProcedureFaqAccordion.tsx` | `src/features/procedures/components/TreatmentProcedureModal.acceptance.md` |
| Design system | `src/design-system/{tokens,primitives,components,motion,a11y,utils}` | `ai-docs/design-system-refactor/` (steps 1–12) |
| Observability / RUM | `src/components/RealUserMonitoring.tsx`, `src/lib/analytics/*` | `ai-docs/observability/unified-performance-observability.md` |
| AMC agent platform | `amc-agents/`, `amc-context/`, `amc-infrastructure/validation/`, `amc-memory/` | `amc-agents/README.md`, `amc-infrastructure/validation/README.md`, `amc-memory/README.md`, `ai-docs/agent-platform.md` |
| Currency / NBP | `src/server/services/currency/*`, `CurrencySelector` | `ai-docs/currency-exchange-integration.md` |
| WAF / rate limiting | `src/server/security/waf.ts`, `src/middleware/rateLimiting.ts`, `src/proxy.ts` (SSE + visit-analytics exempt from flood rules) | `ai-docs/waf-roadmap.md` |
| CSP / analytics | Centralised CSP nonce, GA env-var, GTM nonce | — |
| GDPR retention | Enforcement + tests | `COMPLIANCE_REMEDIATION_ROADMAP_2026-03-11.md` |

**Removed / superseded (do NOT reintroduce):** SEO Rich Blocks, `LoadingOverlay`/`PremiumLoadingOverlay` (→ `ThinkingOverlay`), `ProcedureIntentFilterSet`, `ServiceManager`, external exchange-rate feed (→ NBP).

When any surface is touched, mirror changes in `.github/copilot-instructions.md` and run `npm run rules:materialize` / `npm run rules:check`.
