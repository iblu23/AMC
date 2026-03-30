# AMC-VISION — Copilot / Agent Instructions

**Branch: main** | **Single source of truth for all agent behavior**

## Master System Prompt

Apply [AI_SYSTEM_PROMPT.md](../AI_SYSTEM_PROMPT.md) as the workspace-level baseline before any repository-specific instructions.

For all AI work in AMC:

- Optimize for conversion, premium brand perception, and medical safety/compliance.
- Use a calm, refined, professional tone without hype, exaggeration, slang, or casual phrasing.
- Never guarantee medical results, never diagnose users, always acknowledge variability, and encourage consultation where appropriate.
- Preserve a premium, exclusive, high-trust positioning that emphasizes expertise and personalized care rather than price-led messaging.
- Keep outputs concise, elegant, structured, and grounded in safe, non-hallucinated phrasing.
- If uncertainty remains, default to safe, general wording.

For structured writing tasks such as headline generation, CTA optimization, patient FAQ drafting, and medical-safety copy review, use [AI_WRITING_SKILLS.md](../AI_WRITING_SKILLS.md).

## Available Writing Skills

Repository-scoped writing skills are available in `.github/skills/`:

- `headline-generator` — Luxury medical headlines
- `cta-optimizer` — Premium CTA rewrites
- `faq-generator` — Patient FAQs for treatments and procedures
- `safety-validator` — Medical-compliance copy review

Use the repository prompt `.github/prompts/amc-writing.prompt.md` when a chat workflow should route the request to the appropriate writing skill.

These rules are STRICT. Prefer small, safe, incremental changes. Never introduce new frameworks or architectural rewrites.

## VS Code Copilot Requirements

For end-to-end execution in VS Code GitHub Copilot Chat, AMC expects:

- Workspace access
- File edits
- Terminal commands
- Current VS Code version
- Current GitHub Copilot and GitHub Copilot Chat extensions
- Trusted workspace state
- Agent-related settings enabled when searching for `Copilot agent`, `chat agent`, `terminal`, and `workspace trust`

If any of these are unavailable, report the limitation explicitly and do not claim that repository edits or command validation were completed.

---

## Quick Start (TL;DR)

For ANY task, follow this workflow:

1. **Read ai-docs first** (5-10 min) → reduces code scanning by ~80%
2. **Check mode-specific rules** if needed (`.kilocode/rules/{mode}.md`)
3. **Make minimal changes** following the standards below
4. **Verify** → `npm run typecheck && npm run lint && npm run build`

---

## Mandatory Reading Order

**ALWAYS read these files in order BEFORE exploring code:**

**For UI, design, front-end generation, or Stitch/Figma conversion work, read `DESIGN.md` first and treat it as the canonical design source of truth before the documents below.**

| Priority | File                      | Purpose                                         |
| -------- | ------------------------- | ----------------------------------------------- |
| 1        | `ai-docs/architecture.md` | System architecture overview                    |
| 2        | `ai-docs/file-map.md`     | File locations and purposes                     |
| 3        | `ai-docs/dependencies.md` | Key dependencies and why chosen                 |
| 4        | `ai-docs/api-map.md`      | API endpoints and data flow                     |
| 5        | `ai-docs/components.md`   | Component hierarchy                             |
| 6        | `ai-docs/flows.md`        | Critical workflows                              |
| 7        | `ai-docs/roadmap.md`      | Comprehensive context (READ THIS FOR NEW TASKS) |
| 8        | `ai-docs/NEXT_STEPS.md`   | Current priorities and action items             |

**Skip scanning code** unless: information is missing from ai-docs, docs are outdated from recent changes, or you need specific implementation details.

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

**NEVER**: Prisma, new ORMs, legacy Vite app, Pages Router

---

## Mode-Specific Rules

| Mode         | Rules File                       | When to Use                              |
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

---

## Agent Skills

Specialized domain skills are available in `.agents/skills/`. Load the relevant skill before working in its domain.

| Skill                    | File                                               | When to Use                                     |
| ------------------------ | -------------------------------------------------- | ----------------------------------------------- |
| amc-engineering          | `.agents/skills/amc-engineering/SKILL.md`          | Architecture, SSR/ISR, DB, testing              |
| amc-design               | `.agents/skills/amc-design/SKILL.md`               | Glassmorphism, UI components, theme, animations |
| amc-medical              | `.agents/skills/amc-medical/SKILL.md`              | Luxury medical UX, branding, accessibility      |
| amc-security             | `.agents/skills/amc-security/SKILL.md`             | WAF, auth, compliance, threat modeling          |
| amc-performance          | `.agents/skills/amc-performance/SKILL.md`          | LCP, INP, FPS, bundle size, caching             |
| antigravity-orchestrator | `.agents/skills/antigravity-orchestrator/SKILL.md` | Multi-step tasks, visual validation, research   |

**Usage**: Read the SKILL.md file for the relevant domain before starting work. Skills contain implementation details, patterns, and constraints not covered in these instructions.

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

## Architecture Rules

- **Use `src/app`** (App Router) exclusively
- **Prefer Server Components** by default
- **Client Components only** when necessary (interactivity, hooks, browser APIs)
- **`src/pages`** and **`legacy/`** are deprecated — never modify or expand
- **Keep components small** and reusable
- **Follow existing patterns**

---

## Development Workflow (MANDATORY)

### Before Finishing

```bash
npm run typecheck && npm run lint && npm run build
```

**If any fail → fix before returning.**

### Verification Checklist

- [ ] Build succeeds
- [ ] Tests pass (if applicable)
- [ ] Types pass (`npm run typecheck`)
- [ ] Lint passes (`npm run lint`)
- [ ] No regressions introduced

---

## Code Standards

- **TypeScript strict** — never use `any`
- **Small components** — reusable, focused
- **Descriptive naming** — clear intent
- **Explicit types** — no implicit any
- **Proper error handling** — no silent failures
- **No console.logs** in production
- **No TODOs** or partial work

---

## API Standards

**Next APIs:** `src/app/api/**/route.ts`

**Always:**

- Use `lib/withErrorHandling.ts`
- Use `lib/logger.ts`
- Propagate `x-request-id`
- Return `{ success, data?, error? }`

**API Pattern:**

1. Request → `src/app/api/[domain]/route.ts`
2. Validation → `src/server/validators/[domain].ts`
3. Controller → `src/server/controllers/[domain]Controller.ts`
4. Service → `src/server/services/[domain]Service.ts`
5. Repository → `src/server/repositories/[domain]Repository.ts`

---

## Database Rules

**Single source of truth:** `src/db/schema.ts` + `drizzle.config.ts` + existing SQL migration scripts

- Write idempotent SQL
- Use guarded ALTERs
- Backward compatible migrations
- Keep Drizzle schema and SQL migrations aligned when both are touched

**NEVER:** Prisma, schema.prisma, additional ORM layers, breaking schema changes without guards

- **Schema migrations** — If schema changes, it must happen in migrations — never in request flow

### Key Schema Tables

- `procedures` - Extended with 11 SEO columns
- `staff` - Extended with 12 SEO columns (includes slug for physician profiles)
- `locations` - Geographic entities with SEO metadata
- `content_locations` - Content-location junction table
- `price_catalog_entries` - Dedicated pricing records for procedures
- `price_catalog_doctor_overrides` - Doctor-specific pricing overrides
- `patient_content` - Patient-facing educational content
- `content_translations` - Multi-language content storage
- `exchange_rates` - Currency exchange rates (PLN base)
- `exchange_rate_settings` - Commercial FX display settings

---

## Security (CRITICAL)

Assume hostile input always.

### Core Requirements

- Validate all inputs
- Sanitize all outputs
- Redact PII in logs
- Preserve security headers in `middleware.ts`
- Enforce least privilege
- Follow GDPR/PII rules
- Never expose secrets

### Security Architecture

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

### Password Policy (NIST SP 800-63B)

- **Minimum length**: 14 characters (configurable via `AUTH_PASSWORD_MIN_LENGTH`)
- **Character complexity**: Upper, lower, digit, special character required
- **Common password deny-list**: Top 200 most common passwords
- **HaveIBeenPwned check**: k-Anonymity API (configurable via `AUTH_HIBP_CHECK`)
- **Password history**: Reuse prevention (configurable via `AUTH_PASSWORD_HISTORY_DEPTH`)
- **Pattern detection**: Repeating characters and keyboard sequences blocked

### Security Audit (2026-03-05)

- 7 Critical vulnerabilities fixed
- 5 High severity issues addressed
- Full remediation: `ai-docs/SECURITY_REMEDIATION_GUIDE.md`

**Files that must remain intact:**

- `middleware.ts`, `next.config.ts`
- `lib/logger.ts`, `lib/withErrorHandling.ts`
- `src/server/security/waf.ts`, `src/server/security/totp.ts`
- `src/server/security/passwordHasher.ts`, `src/server/security/encryption.ts`
- `src/server/security/passwordPolicy.ts`, `src/server/security/auditSanitizer.ts`

---

## Performance Targets

- **Lighthouse** ≥ 90
- **Load time** < 2s (target <1.8s LCP)
- **FPS**: Locked 60fps (floor 45fps)
- **Minimize client JS** bundles
- **Lazy load** heavy components (3D, charts)
- **Use SSR/ISR** and caching

### Performance Infrastructure

- **22 performance modules** in `src/lib/performance/` (5,700 LOC)
- **4-tier caching**: HTTP, Distributed (Redis), Session, Client Memory
- **Quality modes**: Premium (55fps), Balanced (45fps), Efficient (30fps), Survival

---

## Context Optimization

### What to READ (high value)

- ai-docs files (architecture, file-map, dependencies, roadmap)
- High-value files listed above
- Related component/API files

### What to SKIP (low context value)

- Unrelated components
- Large test files (unless debugging)
- Vendor/node_modules
- Legacy directories

---

## File Conventions

| Type       | Convention                        | Example                        |
| ---------- | --------------------------------- | ------------------------------ |
| Components | PascalCase                        | `ConsultationPage.tsx`         |
| Hooks      | `use*`                            | `useContactForm.tsx`           |
| API routes | `route.ts`                        | `src/app/api/contact/route.ts` |
| Server     | controllers/services/repositories | `src/server/controllers/*`     |
| Providers  | `index.tsx`                       | `src/app/providers/index.tsx`  |
| Domains    | `src/domains/{domain}/**`         | `src/domains/medical-travel/`  |

### Domain-Driven Structure

```
src/domains/{domain}/
├── types/           # Domain types and interfaces
├── validation/      # Input validation logic
├── services/        # Business logic and API clients
│   └── __tests__/   # Vitest test files
└── index.ts         # Public exports
```

---

## Design System: Glassmorphism

**Canonical design source**: `DESIGN.md`

For any UI generation, visual refactor, Stitch HTML conversion, or design-token interpretation task:

- Follow `DESIGN.md` before introducing or modifying visual elements.
- Reuse the semantic palette, geometry, depth model, typography behavior, and spacing guidance defined there.
- If there is a conflict between generic UI heuristics and `DESIGN.md`, follow `DESIGN.md`.

### Color Palette

| Token                  | Hex     | Usage                                    |
| ---------------------- | ------- | ---------------------------------------- |
| `--beige-richest-hex`  | #cea378 | Champagne gold accent, highlights        |
| `--beige-cashmere-hex` | #e4dde2 | Light backgrounds (soft warm white)      |
| `--beige-iris-hex`     | #eae4ec | Secondary backgrounds (light lavender)   |
| `--dark-plum`          | #2e192b | Base text, dark backgrounds (soft plum)  |
| `--glass-violet`       | #8b5cf6 | Purple glass border accent (20% opacity) |

### GlassPanel Layers (Never Flatten)

All 6 layers must be preserved:

- Layer 0: Ambient glow behind card (`blur-2xl`, champagne gradient)
- Layer 1: Purple/gold glow effect (violet luminescence)
- Layer 2: Purple glass-like border frame (`1px solid rgba(139,92,246,0.20)` + gradient overlay)
- Layer 3: Main glass panel with backdrop blur (frosted crystal)
- Layer 4: Inner glass with gradient
- Layer 5: Radial highlights (white apex, gold base)

### Transparent Headers

- **Scrolled state**: `bg-transparent backdrop-blur-none shadow-none border border-transparent`
- **Default state**: `bg-transparent backdrop-blur-none border border-transparent`

### Animations

- Use Framer Motion 12.29.2 for scroll-triggered and hover animations
- Always support `prefers-reduced-motion` via `useReducedMotion`
- Never just slow down animations — remove motion entirely when preference is set

See `ai-docs/architecture.md` for full design system details.
**For implementation details**: Read `.agents/skills/amc-design/SKILL.md` before any UI/design work.

---

## Key Platform Features

### Location-Based SEO

- **Dynamic procedure-location pages**: `/zabiegi/{procedure-slug}/{location-slug}`
- **Schema.org markup** with speakable properties for voice search
- **Service area**: 500km GeoCircle around Szczecin (Poland + Germany)
- **Duplicate detection**: SimHash-based fingerprinting
- **AI content generation**: Queue-based job system

### International Patient Pages (Medical Tourism)

Routes:

- `/plastic-surgery-usa-patients` - American patients
- `/plastic-surgery-uk-patients` - British patients
- `/plastic-surgery-germany-patients` - German patients
- `/international-plastic-surgery-poland` - General international

### Pricing System

- **Price catalog**: Dedicated pricing records for admin/public price list
- **Doctor overrides**: Individual doctor pricing
- **Currency support**: PLN base with EUR, USD, GBP display
- **Exchange rates**: Commercial margins with configurable rounding
- **Additional costs**: Range-based additional procedure costs

---

## Theme Rules

**Source:** `src/data/themePresets.ts`

- Safari-safe: `rgba(var(--token-rgb), alpha)`
- Bump `THEME_STORAGE_VERSION` on schema changes

---

## Documentation Updates

**Keep ai-docs updated** after architecture changes, new routes, dependency changes, or new domain modules.

**Sync external rules:**

```bash
npm run rules:sync
npm run rules:check
```

---

## Useful Commands

```bash
# Type checking
npm run typecheck

# Linting
npm run lint

# Build
npm run build

# Run tests
npm test

# E2E tests
npx playwright test

# Rules sync
npm run rules:sync

# Database
npm run db:migrate
npm run db:push
npm run db:generate

# Storybook
npm run storybook
```

---

## Change Strategy

Prefer: small edits > rewrites, existing patterns > new abstractions, server components > client

If unsure: read more files first.

---

## Production Deployment

**When production tokens or environment variables are needed, ALWAYS use Vercel CLI:**

```bash
# Use Vercel CLI to securely manage production tokens
vercel env pull        # Pull latest env vars from production
vercel env add         # Add new environment variable
vercel secrets list    # List deployed secrets
```

**NEVER** manually hardcode production tokens or secrets in code or configuration files. Use `vercel` CLI commands to:

- Pull environment variables from Vercel projects
- Add secrets securely via Vercel
- Access production configuration safely

---

_DEFAULT BEHAVIOR: Match existing style, be minimal, be production-ready, avoid comments unless helpful, no console.logs, no TODOs. Act like a principal engineer, not a prototype generator._
