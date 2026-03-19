# AMC-VISION — Copilot / Agent Instructions

**Branch: main** | **Single source of truth for all agent behavior**

These rules are STRICT. Prefer small, safe, incremental changes. Never introduce new frameworks or architectural rewrites.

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
| Frontend | Next.js 15 App Router, TypeScript (strict), TailwindCSS                          |
| Runtime  | React 19.x                                                                       |
| State    | @tanstack/react-query, zustand, Context                                          |
| 3D       | three + @react-three/fiber + drei                                                |
| Backend  | Next route handlers (App Router), `src/server` controllers/services/repositories |
| Database | PostgreSQL via Neon + pg + Drizzle ORM                                           |
| i18n     | next-intl (locales: pl, en, de)                                                  |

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
| amc-performance          | `.claude/agents/PERFORMANCE.agent.md`              | LCP, INP, FPS, bundle size, caching             |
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

---

## Database Rules

**Single source of truth:** `src/db/schema.ts` + `drizzle.config.ts` + existing SQL migration scripts

- Write idempotent SQL
- Use guarded ALTERs
- Backward compatible migrations
- Keep Drizzle schema and SQL migrations aligned when both are touched

**NEVER:** Prisma, schema.prisma, additional ORM layers, breaking schema changes without guards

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

| Component         | Location                                  | Purpose                                  |
| ----------------- | ----------------------------------------- | ---------------------------------------- |
| WAF               | `src/server/security/waf.ts`              | SQLi/XSS/LFI protection, anomaly scoring |
| Authentication    | `middleware.ts`, `src/app/api/**/auth.ts` | JWT-based auth, RBAC                     |
| 2FA               | `src/server/security/totp.ts`             | Two-factor authentication                |
| Password Security | `src/server/security/passwordHasher.ts`   | Bcrypt hashing                           |
| Encryption        | `src/server/security/encryption.ts`       | Data encryption                          |
| PII Redaction     | `lib/logger.ts`                           | Log sanitization                         |

### Security Audit (2026-03-05)

- 7 Critical vulnerabilities fixed
- 5 High severity issues addressed
- Full remediation: `ai-docs/SECURITY_REMEDIATION_GUIDE.md`

**Files that must remain intact:**

- `middleware.ts`, `next.config.ts`
- `lib/logger.ts`, `lib/withErrorHandling.ts`
- `src/server/security/waf.ts`, `src/server/security/totp.ts`
- `src/server/security/passwordHasher.ts`, `src/server/security/encryption.ts`

---

## Performance Targets

- **Lighthouse** ≥ 90
- **Load time** < 2s
- **Minimize client JS** bundles
- **Lazy load** heavy components (3D, charts)
- **Use SSR/ISR** and caching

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

- **Colors**: `--beige-richest-hex` (#cea277), `--dark-plum` (#2d202c)
- **Headers**: Transparent with scroll-aware state
- **Cards**: Multi-layer glass with gradient borders, radial highlights
- **Animations**: Framer Motion, scroll-triggered, reduced-motion support

See `ai-docs/architecture.md` for full design system details.
**For implementation details**: Read `.agents/skills/amc-design/SKILL.md` before any UI/design work.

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
