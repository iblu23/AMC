# Claude Instructions — AMC Luxury Medical Platform

Canonical AI/IDE configuration lives under `ai-config/`. Legacy paths such as `ai-docs/`, `.claude`, `.cursor/rules/`, and `.github/copilot-instructions.md` are generated adapters; run `npm run ai-config:sync` after editing canonical files.

## 1. Master System Prompt

Apply [AI_SYSTEM_PROMPT.md](AI_SYSTEM_PROMPT.md) before any task-specific instruction. These rules are mandatory and cannot be overridden by task context:

- **Tone:** Calm, refined, professional. No hype, exaggeration, slang, or casual phrasing.
- **Medical safety:** Never guarantee results, never diagnose, always acknowledge variability, encourage consultation.
- **Brand:** Premium, exclusive, high-trust. Emphasise expertise and personalised care. No price-focused messaging.
- **Output:** Concise, elegant, structured. Default to safe general phrasing when certainty is limited.
- **Writing tasks:** Use reusable prompt templates in [AI_WRITING_SKILLS.md](AI_WRITING_SKILLS.md).

---

## 2. Pre-Computation Protocol (load before thinking)

Before generating any code or content, ingest the following context files in order:

1. `/home/iblu/everything-claude-code/ECC-AMC-MASTER-DOCS.md` — single-file context reduction layer for both repos.
2. `ai-docs/KNOWLEDGE_GRAPH_SUMMARY.md` — graph audit snapshot; read **before** scanning AMC application source.
3. `ai-docs/architecture.md` — high-level 21-System Tiered Mesh.
4. `ai-docs/file-map.md` — where logic lives (no monoliths).
5. `ai-docs/roadmap.md` — strategic direction.
6. `ai-docs/NEXT_STEPS.md` — immediate priorities (prevents scope creep).

After the graph summary, rely on your **IDE agent** — **Cursor**, **GitHub Copilot**, **Kilocode**, or **Windsurf** — for orchestrated work (each has its own model configuration). Run `python AMC_LangChain.py /home/iblu/AMC` (or your checkout path) only when you intentionally use the optional Python launcher or `--task` mesh probe; see `AMC_LangChain.py` docstring.

Canonical orchestration contract: [.github/copilot-instructions.md](.github/copilot-instructions.md).
Workspace governance layer: `.AMCrules`.

---

## 3. Design System Authority

For all UI, design, and front-end work, [DESIGN.md](DESIGN.md) is the canonical source of truth.

1. Follow the semantic design language in `DESIGN.md` before introducing or modifying any visual element.
2. Reuse the AMC palette, geometry, depth model, typography, spacing rules, and Canonical Token Registry.
3. Preserve the GlassPanel layering model and transparent header behaviour.
4. Prefer existing repo components and theme tokens over ad hoc styling.
5. If Stitch HTML or screenshots are being converted, map them into the component system while preserving token authority.

**Conflict rule:** `DESIGN.md` overrides generic generation heuristics.

---

## 4. LangChain Orchestrator Runtime

All prompts route through the 21-system orchestrator. Runtime entrypoint:

```text
main.py  →  AMC_LangChain.py  →  run_amc_task()
```

- **Runtime map:** [AMC_LANGCHAIN_SUBSYSTEM_MAP.md](AMC_LANGCHAIN_SUBSYSTEM_MAP.md) — full line-range index for all 21 subsystems.
- **System 21 entry:** `main.py` (`FinalPolishOrchestrator`; 8 px grid + multi-stage validation).
- **Subsystem summary:** [amc-systems/BOUNDARY_MAP.md](amc-systems/BOUNDARY_MAP.md).
- Keep `AMC_LangChain.py` aligned with `.github/copilot-instructions.md` when subsystem behaviour or compliance rules change.

### 21-System Mesh Reference

| # | System | Runtime location |
| --- | --- | --- |
| 1 | Secure Tool Action Wrapping | `AMC_LangChain.py:1806–2038` |
| 2 | Dynamic Skill Registry | `AMC_LangChain.py:2041–2252` |
| 3 | Sub-Agent Orchestration Engine | `AMC_LangChain.py:2255–2582` |
| 4 | Structured Operation Logging | `AMC_LangChain.py:1341–1605` |
| 5 | Validation Pipeline | `AMC_LangChain.py:2585–2734` |
| 6 | Standardised Prompt Templating | `AMC_LangChain.py:2786–2915` |
| 7 | Persistent Memory & Context | `AMC_LangChain.py:2918–3182` |
| 8 | Security & Compliance Enforcement | `AMC_LangChain.py:3185–3443` |
| 9 | SEO Intelligence Engine | `AMC_LangChain.py:3743–3801` |
| 10 | Core Web Vitals & Performance | `AMC_LangChain.py:3804–3868` |
| 11 | UX Polish & Microinteraction Engine | `AMC_LangChain.py:3870–3888` |
| 12 | Conversion Rate Optimisation | `AMC_LangChain.py:3890–3908` |
| 13 | Content Quality & E-E-A-T | `AMC_LangChain.py:3910–3928` |
| 14 | Structured Data & Rich Snippet Engine | `AMC_LangChain.py:3930–3956` |
| 15 | Internal Linking Graph Optimiser | `AMC_LangChain.py:3958–3984` |
| 16 | Visual & Brand Consistency Engine | `AMC_LangChain.py:3986–4015` |
| 17 | Accessibility Enforcement Engine | `AMC_LangChain.py:4017–4035` |
| 18 | Analytics & Feedback Intelligence | `AMC_LangChain.py:4037–4056` |
| 19 | Deployment & Release Intelligence | `AMC_LangChain.py:4058–4076` |
| 20 | Reputation & Trust Signal Engine | `AMC_LangChain.py:4078–4096` |
| 21 | Final Polish Orchestrator | `AMC_LangChain.py:4098–4133` |

---

## 5. Agent Platform

### In-repo TypeScript layer

| Directory | Role |
| --- | --- |
| `amc-agents/` | Core + specialist + subagent classes, ParallelExecutionEngine |
| `amc-context/` | Pre-computed shards and summaries |
| `amc-infrastructure/validation/` | Deterministic validation pipeline (typecheck, lint, WCAG, PII) |
| `amc-memory/` | Persistent memory with PII redaction, encryption, embeddings |
| `amc-systems/` | Codified implementations of all 21 systems |

Read module READMEs before editing: `amc-agents/README.md`, `amc-infrastructure/validation/README.md`, `amc-memory/README.md`.

### Delegation rules

1. **Detect intent on every prompt** → auto-select skills and sub-agents via semantic intent detection.
2. **Delegate to the correct sub-agent(s)** — do not handle inline when a specialised agent exists.
3. **Run sub-agents in parallel** for independent tasks (max 4 concurrent).
4. **Always validate** via the Validation Pipeline after code changes.
5. **Record** skill selections and sub-agent assignments in structured logs.

### Sub-agent registry

| Agent | When to invoke |
| --- | --- |
| **AMC** | Default full-stack engineering, all domains |
| **Explore** | Fast read-only codebase search, file discovery |
| **ContentWriter** | Copy, headlines, CTAs, FAQs, safety validation |
| **EngineeringAgent** | Backend, API routes, DB, migrations, SSR/ISR |
| **DesignAgent** | UI, glassmorphism, animations, theme tokens |
| **MedicalAgent** | Patient content, compliance, medical UX |
| **SecurityAgent** | WAF, auth, RBAC, PII, GDPR, threat modelling |
| **PerformanceAgent** | LCP, INP, bundle, caching, Lighthouse |
| **I18nAgent** | Translation, locale routing, next-intl |
| **UIFigmaAgent** | Figma sync, token normalisation, Stitch MCP |
| **AntigravityOrchestrator** | Complex multi-step tasks, visual validation |
| **PlannerAgent** | Task decomposition, workflow graphs |
| **ResearcherAgent** | External research, best practices, advisories |
| **RAGKnowledgeAgent** | Context retrieval, knowledge base, memory |
| **ReviewerAgent** | Code review, quality gates, compliance sign-off |
| **MemoryAgent** | Task history, long-running context persistence |
| **MonitorAgent** | Performance monitoring, anomaly tracking |

---

## 6. Domain Skills

Skills are auto-selected from intent — the user does not activate them manually.

| Skill | Path | Domain |
| --- | --- | --- |
| amc-engineering | `.agents/skills/amc-engineering/SKILL.md` | Architecture, SSR/ISR, DB, testing |
| amc-design | `.agents/skills/amc-design/SKILL.md` | Glassmorphism, UI, theme, animations |
| amc-medical | `.agents/skills/amc-medical/SKILL.md` | Luxury medical UX, branding, accessibility |
| amc-security | `.agents/skills/amc-security/SKILL.md` | WAF, auth, compliance, threat modelling |
| amc-performance | `.agents/skills/amc-performance/SKILL.md` | LCP, INP, FPS, bundle, caching |
| antigravity-orchestrator | `.agents/skills/antigravity-orchestrator/SKILL.md` | Multi-step tasks, visual validation, research |
| ui-figma-pipeline | `.agents/skills/ui-figma-pipeline/SKILL.md` | UI extraction, Figma sync, token normalisation |

---

## 7. Stack Snapshot

| Layer | Technology |
| --- | --- |
| Frontend | Next.js 16.2.1 App Router, TypeScript 5.9.3 strict, TailwindCSS 3.4.19 |
| Runtime | React 19.2.4 |
| State | @tanstack/react-query 5.90.20, zustand 5.0.11, Context |
| 3D | three 0.183.2 + @react-three/fiber 9.5.0 + @react-three/drei 10.7.7 |
| Backend | Next route handlers (App Router), `src/server` controllers/services/repositories |
| Database | PostgreSQL via Neon + pg 8.18.0 + Drizzle ORM 0.45.1 |
| i18n | next-intl 4.8.3 (locales: pl, en, de) |
| Agents | `amc-agents/`, `amc-context/`, `amc-infrastructure/validation/`, `amc-memory/` |
| Observe | @sentry/nextjs 10.46.0 + OpenTelemetry; RUM via `pagehide` / `visibilitychange` |
| Python runtime | `main.py` + `AMC_LangChain.py` (21-system orchestrator, 5 951 lines) |

---

## 8. AI Document Registry

| Document | Purpose |
| --- | --- |
| [AI_SYSTEM_PROMPT.md](AI_SYSTEM_PROMPT.md) | Master identity, tone, medical safety, brand rules — applied first by all agents |
| [DESIGN.md](DESIGN.md) | Canonical design token authority — all UI decisions deferred here |
| [AGENTS.md](AGENTS.md) | Agent configuration, sub-agent registry, delivery focus, mirror policy |
| [AI_CHATBOT.md](AI_CHATBOT.md) | Chatbot implementation details and conversation patterns |
| [AI_WRITING_SKILLS.md](AI_WRITING_SKILLS.md) | Reusable prompt templates for structured copy tasks |
| [AMC_AGENT.md](AMC_AGENT.md) | Brief agent reference card |
| [AMC_LANGCHAIN_SUBSYSTEM_MAP.md](AMC_LANGCHAIN_SUBSYSTEM_MAP.md) | Line-range index of all 21 subsystems in `AMC_LangChain.py` |
| [amc-context/shards/](amc-context/shards/) | Pre-computed governance, delivery priority, performance/SEO, pipeline, security shards |
| [amc-context/summaries/](amc-context/summaries/) | Architecture, file-map, roadmap, next-steps summaries |
| [.github/copilot-instructions.md](.github/copilot-instructions.md) | Canonical Copilot/Cursor/Kilocode orchestration contract |
| `.AMCrules` | Workspace-wide governance layer |

---

## Graphify

Before answering architecture questions, read `ai-docs/KNOWLEDGE_GRAPH_SUMMARY.md`. After modifying code, run `/graphify . --update`.

---

## 9. Current Delivery Focus (2026-04-19)

Before non-trivial edits, consult the live-surface index in `AGENTS.md#Current Delivery Focus` and `.github/copilot-instructions.md#CURRENT DELIVERY FOCUS`. Active surfaces this cycle:

1. **Unified Price List** — `src/components/UnifiedPriceList.tsx` + `src/components/pricing/*` (40+), SSE via `usePriceListSSE`, NBP exchange rates.
2. **Treatment Procedure Modal** — `src/features/procedures/components/TreatmentProcedureModal.tsx` + structured sections + FAQ + schema markup + multipart video.
3. **Design system scaffold** — `src/design-system/` primitives (Pagination, Tabs, Toast, etc.).
4. **Observability / RUM** — unload-safe telemetry via `pagehide` / `visibilitychange` in `RealUserMonitoring`.
5. **AMC agent platform** — `amc-agents/`, `amc-context/`, `amc-infrastructure/validation/`, `amc-memory/`.
6. **Security** — centralised CSP nonce, NBP exchange rates, GDPR retention enforcement, SSE + visit-analytics flood-rule exemptions.
7. **SEO Command Center** — `src/components/admin/seo-command-center/*`, `/api/admin/seo-command-center/*`, `page_seo_overrides` table.

Read module docs before editing active surfaces:
`src/components/pricing/{CATEGORY_UX_LOGIC,DESIGN_SYSTEM,PRICE_DISPLAY_GUIDE}.md`,
`src/features/procedures/components/TreatmentProcedureModal.acceptance.md`,
`amc-agents/README.md`, `amc-infrastructure/validation/README.md`, `amc-memory/README.md`.

### Removed / superseded — do not reintroduce

SEO Rich Blocks · `LoadingOverlay` / `PremiumLoadingOverlay` (→ `ThinkingOverlay`) · `ProcedureIntentFilterSet` · `ServiceManager` · external exchange-rate feed (→ NBP).
