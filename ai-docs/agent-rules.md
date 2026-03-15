# Agent Rules: AMC Platform

**Single source of truth for all agent behavior on the AMC luxury medical platform.**

**Version:** 2026-03-15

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

**Skip scanning code** unless:

- Information is missing from ai-docs
- ai-docs are outdated from recent changes
- You need specific implementation details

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

**Note**: Express is used only for legacy raw SQL routes - prefer Next.js route handlers for all new APIs.

---

## Architecture Rules

- **Use `src/app`** (App Router) exclusively
- **Prefer Server Components** by default
- **Client Components only** when necessary (interactivity, hooks, browser APIs)
- **`src/pages`** and **`legacy/`** are deprecated — never modify or expand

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

### Security High-Value Files

| File                                    | Purpose             |
| --------------------------------------- | ------------------- |
| `src/server/security/waf.ts`            | WAF implementation  |
| `src/server/security/totp.ts`           | 2FA authentication  |
| `src/server/security/passwordHasher.ts` | Password security   |
| `src/server/security/encryption.ts`     | Data encryption     |
| `SECURITY_AUDIT_REPORT_2026-03-05.md`   | Security audit      |
| `ai-docs/SECURITY_REMEDIATION_GUIDE.md` | Remediation fixes   |
| `ai-docs/waf-roadmap.md`                | WAF deployment plan |

---

## Mode-Specific Rules

| Mode         | Rules File                     | When to Use                              |
| ------------ | ------------------------------ | ---------------------------------------- |
| Code         | `.kilocode/rules/code.md`      | Feature development, bug fixes           |
| Architect    | `.kilocode/rules/architect.md` | Planning, design, architecture proposals |
| Debug        | `.kilocode/rules/debug.md`     | Bug investigation and fixing             |
| Review       | `.kilocode/rules/review.md`    | Code review, analysis                    |
| Security     | `.kilocode/rules/security.md`  | Security hardening, vulnerability fixes  |
| Ask          | —                              | Explanations, questions                  |
| Orchestrator | —                              | Complex multi-step tasks                 |
| DevOps       | —                              | Build/deploy, CI/CD                      |

---

## Development Workflow (MANDATORY)

### Before Any Change

1. Read ai-docs files relevant to your task
2. Identify affected high-value files
3. Plan the smallest safe change
4. Make minimal, incremental edits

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

Next APIs: `src/app/api/**/route.ts`

**Always:**

- Use `lib/withErrorHandling.ts`
- Use `lib/logger.ts`
- Propagate `x-request-id`
- Return `{ success, data?, error? }`

---

## Security (CRITICAL)

**See also:** [Security Remediation Guide](SECURITY_REMEDIATION_GUIDE.md) - Current vulnerabilities and fixes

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
- Full remediation guide available

### Security Mode

For dedicated security tasks, use **Security mode** (`.kilocode/rules/security.md`):

- Vulnerability assessment
- Security hardening
- Compliance verification
- Penetration testing support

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

### When to Re-scan Code

Only re-scan code when:

1. ai-docs are missing required information
2. Recent changes made docs outdated
3. User explicitly requests deep dive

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

New domain modules follow this pattern (see `src/domains/medical-travel/`):

```
src/domains/{domain}/
├── types/           # Domain types and interfaces
├── validation/      # Input validation logic
├── services/        # Business logic and API clients
│   └── __tests__/   # Vitest test files
└── index.ts         # Public exports
```

### Domain High-Value Files

When working with domain modules:

- `src/domains/{domain}/types/index.ts` — Domain type definitions
- `src/domains/{domain}/validation/index.ts` — Input validation logic
- `src/domains/{domain}/services/index.ts` — Business logic entry point

---

## Design System: Glassmorphism

The platform uses glassmorphism. Key patterns:

- **Colors**: `--beige-richest-hex` (#cea277), `--dark-plum` (#2d202c)
- **Headers**: Transparent with scroll-aware state
- **Cards**: Multi-layer glass with gradient borders, radial highlights
- **Animations**: Framer Motion, scroll-triggered, reduced-motion support

See `ai-docs/architecture.md` for full design system details.

---

## Recent Updates (2026-03-15)

### This Week's Changes

1. **Advanced Pricing System**
    - Price catalog with dedicated tables (`price_catalog_entries`, `price_catalog_doctor_overrides`)
    - Doctor-specific pricing overrides
    - Price archiving/restoration (soft delete + permanent delete)
    - Bulk operations with pagination
    - AI form fill for pricing entries

2. **Session Management**
    - AdminSessionManager for session handling
    - User session overview and termination
    - Session timeout management

3. **Authentication Enhancements**
    - Email verification for admin users
    - Superadmin bootstrap fallback logic
    - SUPERADMIN_PASSWORD requirement in production
    - JWT_SECRET runtime validation

4. **Performance**
    - Long task observer for unsupported entry types
    - WebGL context improvements
    - Performance observer optimization

---

## Documentation Updates

**Keep ai-docs updated** after:

- Architecture changes
- New routes or APIs
- Dependency changes
- New domain modules

**Sync external rules** (if applicable):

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

_This file is the single source of truth. Refer to it for all agent behavior guidelines._
