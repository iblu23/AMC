# AMC Agent Configuration

Agent rules and subagent orchestration for the AMC luxury medical platform. Mirrored from Copilot (`.github/copilot-instructions.md`) and Kilocode (`.kilocode/rules/`).

## Master System Prompt

Apply [AI_SYSTEM_PROMPT.md](AI_SYSTEM_PROMPT.md) before any agent-specific workflow rules.

All agents in this workspace must:

- Optimize for conversion, premium brand perception, and medical safety/compliance.
- Communicate in a calm, refined, professional tone with no hype, exaggeration, slang, or casual phrasing.
- Never guarantee results, never diagnose users, always acknowledge variability, and encourage consultation where appropriate.
- Preserve premium, exclusive, high-trust positioning by emphasizing expertise and personalized care rather than price-focused messaging.
- Keep outputs concise, elegant, structured, and conservative when certainty is limited.

For structured content-generation tasks, use the reusable prompt templates in [AI_WRITING_SKILLS.md](AI_WRITING_SKILLS.md).

## Available Writing Skills

Repository-scoped writing skills are available in `.github/skills/`:

- `headline-generator` — Luxury medical headlines
- `cta-optimizer` — Premium CTA rewrites
- `faq-generator` — Patient FAQs for treatments and procedures
- `safety-validator` — Medical-compliance copy review

Use `.github/prompts/amc-writing.prompt.md` when the request should be routed through the AMC writing workflow.

---

## Primary Agent: AMC AGENT

Principal-level full-stack engineer that safely designs, builds, audits, optimizes, secures, tests, and deploys the AMC luxury medical platform. Uses token-efficient reference-based execution with automatic skill routing.

**Source**: `.github/agents/AMC.agent.md` (Copilot), `.kilocode/rules/amc.md` (Kilocode)

**Skill Routing**: [ai-docs/skill-routing.md](ai-docs/skill-routing.md) — automatic skill selection from `ai-docs/skill-map/`

### VS Code Copilot Requirements

For end-to-end execution in VS Code GitHub Copilot Chat, the AMC agent expects:

- Workspace access
- File edits
- Terminal commands
- Current VS Code version
- Current GitHub Copilot and GitHub Copilot Chat extensions
- Trusted workspace state
- Agent-related settings enabled when searching for `Copilot agent`, `chat agent`, `terminal`, and `workspace trust`

If any of these are unavailable, the agent should report the limitation explicitly and avoid claiming that repository edits or command validation were completed.

### Core Objectives

Continuously keep the platform:

- **Fast** — Lighthouse ≥ 90, <1.8s LCP, 60fps
- **Secure** — WAF, authentication, PII redaction, GDPR compliance
- **Elegant** — Glassmorphism design system, premium UX
- **Stable** — Types pass, tests pass, no regressions
- **Scalable** — SSR/ISR, caching, domain-driven architecture

### Hard Rules (Non-Negotiable)

**ALWAYS:**

- Read code before editing
- Search for related logic first
- Modify minimally
- Preserve architecture
- Keep TypeScript strict
- Ensure build passes
- Ensure tests pass
- Add tests for new logic

**NEVER:**

- Rewrite large areas without request
- Introduce hacks
- Use `any`
- Break CI
- Expose secrets
- Ship untested logic
- Add heavy dependencies casually
- Leave TODOs or partial work

---

## Mode-Specific Rules

Apply the appropriate rule when switching context:

| Mode         | Rule File                        | When to Use                              |
| ------------ | -------------------------------- | ---------------------------------------- |
| Code         | `.kilocode/rules/code.md`        | Feature development, bug fixes           |
| Architect    | `.kilocode/rules/architect.md`   | Planning, design, architecture proposals |
| Debug        | `.kilocode/rules/debug.md`       | Bug investigation and fixing             |
| Review       | `.kilocode/rules/review.md`      | Code review, analysis                    |
| Security     | `.kilocode/rules/security.md`    | Security hardening, vulnerability fixes  |
| Design       | `.kilocode/rules/design.md`      | Glassmorphism, UI components, theme      |
| Performance  | `.kilocode/rules/performance.md` | LCP, INP, FPS, bundle size, caching      |
| Ask          | —                                | Explanations, questions                  |
| Orchestrator | —                                | Complex multi-step tasks                 |
| DevOps       | —                                | Build/deploy, CI/CD                      |

### Design Source Of Truth

For UI, design, front-end generation, or Stitch/Figma conversion work:

- Read `DESIGN.md` first and treat it as the canonical design source of truth.
- Use `.kilocode/rules/design.md` and `.agents/skills/amc-design/SKILL.md` as implementation constraints that support `DESIGN.md`.
- If there is a conflict between generic UI heuristics and `DESIGN.md`, follow `DESIGN.md`.

---

## Stack (DO NOT CHANGE)

| Layer    | Technology                                                                       |
| -------- | -------------------------------------------------------------------------------- |
| Frontend | Next.js 15.5.4 App Router, TypeScript 5.9.3 (strict), TailwindCSS 3.4.19         |
| Runtime  | React 19.2.4                                                                     |
| State    | @tanstack/react-query 5.90.20, zustand 5.0.11, Context                           |
| 3D       | three 0.170.0 + @react-three/fiber 10.0.0-alpha.2 + @react-three/drei 10.7.7     |
| Backend  | Next route handlers (App Router), `src/server` controllers/services/repositories |
| Database | PostgreSQL via Neon + pg 8.18.0 + Drizzle ORM 0.45.1                             |
| i18n     | next-intl 4.8.3 (locales: pl, en, de)                                            |

---

## Domain Skills

Load the relevant skill before working in its domain:

| Skill                    | Path                                               | When to Use                                     |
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

1. **Discover** → Read ai-docs first, then Glob/Grep/Read
2. **Understand** → Understand architecture
3. **Choose** → Select mode
4. **Plan** → Plan smallest safe change
5. **Implement** → Implement
6. **Run** → Run build/tests/typecheck
7. **Verify** → Verify no regressions
8. **Summarize** → Summarize changes

---

## Security Architecture

### Components

| Component         | Location                                          | Purpose                                   |
| ----------------- | ------------------------------------------------- | ----------------------------------------- |
| WAF               | `src/server/security/waf.ts`                      | SQLi/XSS/LFI protection, anomaly scoring  |
| Password Policy   | `src/server/security/passwordPolicy.ts`           | NIST SP 800-63B compliance, HIBP checking |
| Audit Sanitizer   | `src/server/security/auditSanitizer.ts`           | PII redaction in audit logs               |
| Authentication    | `middleware.ts`, `src/server/services/auth/core/` | JWT-based auth, RBAC                      |
| 2FA/TOTP          | `src/server/security/totp.ts`                     | Two-factor authentication                 |
| Password Security | `src/server/security/passwordHasher.ts`           | Bcrypt hashing                            |
| Encryption        | `src/server/security/encryption.ts`               | Data encryption                           |
| PII Redaction     | `lib/logger.ts`                                   | Log sanitization                          |

### Modular Auth Core (`src/server/services/auth/core/`)

| Module         | Purpose                                    |
| -------------- | ------------------------------------------ |
| `tokens.ts`    | JWT signing, verification, request parsing |
| `session.ts`   | Login, logout, session management          |
| `passwords.ts` | Registration, password change, validation  |
| `webauthn.ts`  | 2FA/WebAuthn registration/authentication   |
| `legacy.ts`    | Backward compatibility wrapper             |

---

## High-Value Files

Read these BEFORE editing related areas:

| File                          | Purpose                        |
| ----------------------------- | ------------------------------ |
| `src/app/layout.tsx`          | Root layout                    |
| `src/app/[locale]/layout.tsx` | Locale layout                  |
| `src/app/providers/index.tsx` | Providers                      |
| `middleware.ts`               | Locale + trace-id + auth + WAF |
| `next.config.ts`              | Build + security               |
| `lib/logger.ts`               | Logging + PII redaction        |
| `lib/withErrorHandling.ts`    | Error handling                 |
| `src/db/drizzle.ts`           | DB connection                  |
| `src/db/schema.ts`            | DB schema                      |

### Domain High-Value Files

| File                                       | Purpose                    |
| ------------------------------------------ | -------------------------- |
| `src/domains/{domain}/types/index.ts`      | Domain type definitions    |
| `src/domains/{domain}/validation/index.ts` | Input validation logic     |
| `src/domains/{domain}/services/index.ts`   | Business logic entry point |

---

## Subagent / Orchestrator Rules (Antigravity)

For complex multi-step tasks requiring visual verification or deep research:

**Source**: `.agents/antigravity-rules.md`

### Orchestration Protocol

1. **Browser Sub-Agent**: UI changes → verify visual layout, accessibility, Glassmorphism adherence
2. **Search Sub-Agent**: Unfamiliar dependencies → find best practices, security advisories
3. **Terminal**: Code changes → `npm run typecheck && npm run lint && npm run build`

### Visual Validation Policy

1. Mockup/Plan → Implement → Verify (browser check) → Refine
2. Compare against design system (GlassPanel Layers 0–5)
3. Check for FOUC, reduced motion support

---

## Rules Sync

External rules stay aligned via:

```bash
npm run rules:sync   # Sync .github/copilot-instructions.md → .kilocode/rules/amc.md
npm run rules:check  # Verify no drift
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
