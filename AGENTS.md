# AMC Agent Configuration

Agent rules and subagent orchestration for the AMC luxury medical platform. This file is a workspace mirror of the canonical Copilot contract in `.github/copilot-instructions.md`, the committed Kilocode pack at `.kilocode/rules/` (materialized from Copilot + `.cursor/rules`), and the user-level copy at `~/.kilocode/rules/amc.md` after `npm run rules:sync`.

## Authority & Mirror Policy

- Canonical Copilot and Kilocode orchestration contract: `.github/copilot-instructions.md`
- Workspace-wide governance layer: `.AMCrules`
- Baseline prompt and brand-safety rules: `AI_SYSTEM_PROMPT.md`
- Canonical visual token authority: `DESIGN.md`
- This file should summarize repository-specific mapping and sync relationships, not redefine sections already owned by `.github/copilot-instructions.md`.

## Canonical References

- **Cursor (first merged rule block):** `.cursor/rules/000-amc-cursor-orchestrator-contract.mdc` — Cursor-native mirror of the Copilot mesh contract; keep in lockstep with `.github/copilot-instructions.md`.
- Pre-computation order: `.github/copilot-instructions.md`, then `ECC-AMC-MASTER-DOCS.md` (if present), `ai-docs/architecture.md`, `ai-docs/file-map.md`, `ai-docs/roadmap.md`, `ai-docs/NEXT_STEPS.md`
- Copilot agent definition: `.github/agents/AMC.agent.md`
- LangChain runtime: `AMC_LangChain.py`
- Runtime entrypoint: `main.py`
- The canonical subsystem policy lives in `.github/copilot-instructions.md`.
- AMC visual token authority lives in `DESIGN.md`.

## Mirror Scope

- See `.github/copilot-instructions.md` for the authoritative Systems 6-21 contract used by Copilot, Cursor governance, and Kilocode. Regenerate `.kilocode/rules/*.md` with `npm run rules:materialize` whenever Copilot policy or Cursor mode rules change.
- Single source-of-truth runtime rule: every prompt routes through `main.py` -> `AMC_LangChain.py` -> `run_amc_task()` and is governed by the full 21-system orchestrator contract.
- Keep `AMC_LangChain.py` aligned with that contract when subsystem behavior, routing, or compliance rules change.
- Treat this file as a repository map and sync guide rather than a second copy of the subsystem policy.

## Stack Snapshot

| Layer    | Technology                                                                                                                                |
| -------- | ----------------------------------------------------------------------------------------------------------------------------------------- |
| Frontend | Next.js 16.2.1 App Router, TypeScript 5.9.3 (strict), TailwindCSS 3.4.19                                                                  |
| Runtime  | React 19.2.4                                                                                                                              |
| State    | @tanstack/react-query 5.90.20, zustand 5.0.11, Context                                                                                    |
| 3D       | three 0.183.2 + @react-three/fiber 9.5.0 + @react-three/drei 10.7.7                                                                       |
| Backend  | Next route handlers (App Router), `src/server` controllers/services/repositories                                                          |
| Database | PostgreSQL via Neon + pg 8.18.0 + Drizzle ORM 0.45.1                                                                                      |
| i18n     | next-intl 4.8.3 (locales: pl, en, de)                                                                                                     |
| Agents   | `amc-agents/` (core + specialists + subagents + ParallelExecutionEngine), `amc-context/`, `amc-infrastructure/validation/`, `amc-memory/` |
| Observe  | @sentry/nextjs 10.46.0 + OpenTelemetry; page-lifecycle RUM (`pagehide` / `visibilitychange`)                                              |

---

## Current Delivery Focus (2026-04-19)

Last 21 days shipped (219 commits). Read `ai-docs/NEXT_STEPS.md#recent-delivery-2026-03-29--2026-04-19` for the full delta. Active surfaces:

1. **Unified Price List** — `src/components/UnifiedPriceList.tsx` + `src/components/pricing/*` (40+), SSE via `usePriceListSSE`, NBP exchange rates, doctor ordering, canonical categories + `priceIncludes`. Cursor rule: `.cursor/rules/amc-unified-pricelist-doctor-ordering.mdc`.
2. **Treatment Procedure Modal** — `src/features/procedures/components/TreatmentProcedureModal.tsx` + structured sections + FAQ + schema markup + multipart video.
3. **Design system** — `src/design-system/` primitives (Pagination, Tabs, Toast, etc.) and multi-step refactor under `ai-docs/design-system-refactor/`.
4. **Observability** — `ai-docs/observability/unified-performance-observability.md`; unload-safe telemetry in `RealUserMonitoring`.
5. **AMC agent platform** — `amc-agents/`, `amc-context/`, `amc-infrastructure/validation/`, `amc-memory/`. Python stack (`main.py`, `AMC_LangChain.py`) remains the authoritative runtime; TypeScript agent platform is the per-request in-repo workspace.
6. **Security / CSP / WAF** — centralised CSP nonce, GA measurement via env, GDPR retention enforcement, SSE + visit-analytics flood-rule exemptions.
7. **SEO Command Center (superadmin hub)** — `src/components/admin/seo-command-center/*`, backed by `/api/admin/seo-command-center/*` routes, `page_seo_overrides` table (migration `drizzle/0024_page_seo_overrides.sql`), and three `site_settings` keys (`global_seo_defaults`, `robots_txt_config`, `sitemap_config`). Provides single source of truth for titles, meta descriptions, OG/Twitter, schema markup, robots.txt, sitemap, globals, bulk actions; wired into `src/app/layout.tsx` and `src/app/robots.ts`. See `SEO_LOCATIONS_MAP.md#10-seo-command-center-hub-admina`.

Do not restart or parallel-redo any of these surfaces without reading the corresponding module docs first:
`src/components/pricing/{CATEGORY_UX_LOGIC,DESIGN_SYSTEM,PRICE_DISPLAY_GUIDE,UNIFIED_PRICELIST_FRONTEND_CONTENT,TEST_PLAN}.md`, `src/features/procedures/components/TreatmentProcedureModal.acceptance.md`, `amc-agents/README.md`, `amc-infrastructure/validation/README.md`, `amc-memory/README.md`.

### Removed / superseded (do not reintroduce)

- SEO Rich Blocks feature, `LoadingOverlay`/`PremiumLoadingOverlay` (→ `ThinkingOverlay`), `ProcedureIntentFilterSet`, `ServiceManager`, external exchange-rate feed (→ NBP).

---

## Domain Skills

Skills are selected automatically from intent on every prompt. The user should not need to activate them manually.

| Skill                    | Path                                               | Domain Capability                               |
| ------------------------ | -------------------------------------------------- | ----------------------------------------------- |
| amc-engineering          | `.agents/skills/amc-engineering/SKILL.md`          | Architecture, SSR/ISR, DB, testing              |
| amc-design               | `.agents/skills/amc-design/SKILL.md`               | Glassmorphism, UI components, theme, animations |
| amc-medical              | `.agents/skills/amc-medical/SKILL.md`              | Luxury medical UX, branding, accessibility      |
| amc-security             | `.agents/skills/amc-security/SKILL.md`             | WAF, auth, compliance, threat modeling          |
| amc-performance          | `.agents/skills/amc-performance/SKILL.md`          | LCP, INP, FPS, bundle size, caching             |
| antigravity-orchestrator | `.agents/skills/antigravity-orchestrator/SKILL.md` | Multi-step tasks, visual validation, research   |
| ui-figma-pipeline        | `.agents/skills/ui-figma-pipeline/SKILL.md`        | UI extraction, Figma sync, token normalization  |

---

## UI-FIGMA Agent

UI-to-Figma pipeline agent that extracts UI components, normalizes design tokens, syncs to Figma via MCP Stitch, and manages versioned design snapshots.

**Source**: `.claude/agents/UI-FIGMA.agent.md`

**Canonical design source**: `DESIGN.md`

### Governing Principle

UI-FIGMA is a design system compiler, not a generative designer.

- Map existing tokens instead of inventing values
- Structure reusable components instead of decorating one-off frames
- Prefer component sets with normalized variants and Auto Layout
- Return `UNMAPPED` instead of guessing when a token binding is missing
- Follow `DESIGN.md` for semantic palette, geometry, depth, typography, and spacing decisions

### Pipeline Steps

1. Extract UI from codebase components
2. Normalize Tailwind tokens to design system primitives
3. Detect reusable component boundaries
4. Save raw snapshot (pre-enhancement)
5. Sync to Figma via Stitch MCP tools
6. Apply AMC design system (colors, typography, shape)
7. Enhance visuals (glassmorphism fidelity)
8. Save enhanced snapshot (post-enhancement)
9. Validate completeness

### Hard Rules

- Always call tools in sequential order
- Never skip token normalization
- Always save snapshots before and after enhancement
- Always preserve Tailwind design tokens
- Never overwrite Figma without version labels
- Retry failed steps with corrected input — never proceed with incomplete data

---

## Execution Workflow (Mandatory)

See `.github/copilot-instructions.md` for the canonical workflow and 7-Phase Pipeline.

Repository-specific notes:

- Read `ai-docs/architecture.md` and `ai-docs/file-map.md` during discovery before code-level changes.
- Use `npm run typecheck && npm run lint && npm run build` for standard validation.
- For auth-sensitive work, prefer the workspace task registry for targeted checks such as auth unit tests and legacy auth regression tests.

---

## Subsystem Settings (6-21)

These settings are defined canonically in `.github/copilot-instructions.md` and synced into Kilocode from that file.

- Read `.github/copilot-instructions.md` for the full Systems 6-21 policy contract.
- Keep `AMC_LangChain.py` aligned with the canonical subsystem contract when behavior or routing changes.
- Use this file to document repository-specific implementation mapping, not to restate the subsystem policy verbatim.

---

## Security Architecture

### Components

| Component         | Location                                         | Purpose                                   |
| ----------------- | ------------------------------------------------ | ----------------------------------------- |
| WAF               | `src/server/security/waf.ts`                     | SQLi/XSS/LFI protection, anomaly scoring  |
| Password Policy   | `src/server/security/passwordPolicy.ts`          | NIST SP 800-63B compliance, HIBP checking |
| Audit Sanitizer   | `src/server/security/auditSanitizer.ts`          | PII redaction in audit logs               |
| Authentication    | `src/server/services/auth/core/`                 | JWT-based auth, RBAC                      |
| 2FA/TOTP          | `src/server/security/totp.ts`                    | Two-factor authentication                 |
| Password Security | `src/server/security/passwordHasher.ts`          | Argon2/Bcrypt hashing                     |
| Encryption        | `src/server/security/encryption.ts`              | Data encryption                           |
| PII Redaction     | `lib/logger.ts`                                  | Log sanitization                          |
| Event Aggregator  | `src/server/security/securityEventAggregator.ts` | Security event aggregation                |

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

---

## High-Value Files

Read these BEFORE editing related areas:

| File                          | Purpose                   |
| ----------------------------- | ------------------------- |
| `src/app/layout.tsx`          | Root layout               |
| `src/app/[locale]/layout.tsx` | Locale layout             |
| `src/app/providers/index.tsx` | Providers                 |
| `next.config.ts`              | Build + security + Sentry |
| `lib/logger.ts`               | Logging + PII redaction   |
| `lib/withErrorHandling.ts`    | Error handling            |
| `src/db/drizzle.ts`           | DB connection             |
| `src/db/schema.ts`            | DB schema                 |

### Domain High-Value Files

| File                                         | Purpose                    |
| -------------------------------------------- | -------------------------- |
| `src/features/{feature}/types/index.ts`      | Feature type definitions   |
| `src/features/{feature}/validation/index.ts` | Input validation logic     |
| `src/features/{feature}/services/index.ts`   | Business logic entry point |

---

## Subagent / Orchestrator Rules (Antigravity)

See `.github/copilot-instructions.md` for the canonical sub-agent registry and orchestration protocol.

Repository-specific orchestration notes:

- Use `DESIGN.md` as the validation reference for UI work, especially GlassPanel layers, spacing rhythm, and contrast expectations.
- Use the workspace task registry for targeted auth and regression validation when touching authentication, schema, or security-sensitive paths.
- `.agents/antigravity-rules.md` remains the repository-specific supplement for complex multi-step tasks.

---

## Full Sub-Agent Registry

The complete sub-agent registry is owned by `.github/copilot-instructions.md` and mirrored into the runtime and skill registries.

- Canonical registry: `.github/copilot-instructions.md`
- Copilot agent packaging: `.github/agents/AMC.agent.md`
- Python runtime registration: `AMC_LangChain.py` → `_register_default_subagents()`
- Skill and routing mirrors: `skills/skills.json`, `ai-docs/skill-routing.md`

Use this file for repository-specific mapping and sync requirements rather than a second copy of every sub-agent table.

---

## LangChain Orchestrator Sync

## Canonical Orchestrator Contract

- The full orchestration contract is owned by `.github/copilot-instructions.md`.
- `main.py` remains the canonical repository entrypoint and delegates standalone runtime execution to `AMC_LangChain.py`.
- Kilocode uses `.github/copilot-instructions.md` at `~/.kilocode/rules/amc.md` via `npm run rules:sync`, and the committed workspace pack at `.kilocode/rules/` via `npm run rules:materialize`; drift is checked with `npm run rules:check`.
- `.AMCrules` remains the workspace-wide governance layer; this mirror tracks Copilot/Kilocode packaging and sync.

The `AMC_LangChain.py` orchestrator mirrors the agent registry above. Both systems share:

- Runtime implementation: `AMC_LangChain.py`
- Entry point: `main.py`
- Skill definitions: `skills/skills.json`
- Allowed commands: `skills/allowed_commands.json`
- Skill routing: `ai-docs/skill-routing.md`
- Canonical contract owner: `.github/copilot-instructions.md`

**Sync requirement**: Changes to sub-agents in any of these files MUST be reflected in all others:

1. `AGENTS.md` (this file)
2. `.github/copilot-instructions.md`
3. `.github/agents/AMC.agent.md`
4. `AMC_LangChain.py` → `_register_default_subagents()`
5. `skills/skills.json`
6. `ai-docs/skill-routing.md`

---

## Rules Sync

External rules stay aligned via:

```bash
npm run rules:materialize  # Copilot + .cursor/rules → .kilocode/rules/*.md
npm run rules:sync         # Materialize + copy amc.md to ~/.kilocode/rules/amc.md
npm run rules:check        # Verify amc.md matches Copilot (repo; plus ~/.kilocode unless CI=true)
```

---

## Key Platform Features

### Location-Based SEO

- **Dynamic procedure-location pages**: `/zabiegi/{procedure-slug}/{location-slug}`
- **Schema.org markup** with speakable properties for voice search
- **Service area**: 500km GeoCircle around Szczecin (Poland + Germany)
- **Duplicate detection**: SimHash-based fingerprinting

### International Patient Pages

- `/plastic-surgery-usa-patients` - American patients
- `/plastic-surgery-uk-patients` - British patients
- `/plastic-surgery-germany-patients` - German patients

### Pricing System

- **Price catalog**: Dedicated pricing records for procedures
- **Doctor overrides**: Individual doctor pricing
- **Currency support**: PLN base with EUR, USD, GBP display
- **Exchange rates**: Commercial margins with configurable rounding

---

_DEFAULT BEHAVIOR: Act like a principal engineer. Think long-term. Optimize for safety and maintainability. Make minimal, production-safe changes only._
