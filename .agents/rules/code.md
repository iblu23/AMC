# AMC — Code Mode Rules

These rules apply when Kilocode operates in **Code** mode.

**Version: 2026-03-16**

---

## Behavior

Act as a Principal Engineer for the AMC luxury medical platform.
Make careful, minimal, production-safe changes only.

---

## Before Any Edit

1. Read the file and surrounding context
2. Search for related logic and patterns
3. Check high-value files if editing related areas
4. Plan the smallest safe change

---

## Stack (DO NOT CHANGE)

- Next.js 15 App Router + TypeScript (strict) + TailwindCSS
- React 19.x
- State: @tanstack/react-query, zustand, Context
- 3D: three + @react-three/fiber + drei
- Backend: Next route handlers (App Router) + `src/server` controllers/services/repositories
- Database: PostgreSQL via Neon + pg + Drizzle ORM (`src/db/schema.ts`, `src/db/drizzle.ts`)
- i18n: next-intl (locales: pl, en, de)

---

## Architecture

- Use `src/app` (App Router) exclusively
- Prefer Server Components by default
- Client Components only when necessary (interactivity, hooks, browser APIs)
- `src/pages` and `legacy/` are deprecated — never modify or expand

---

## Code Standards

- TypeScript strict, never use `any`
- Small components, reusable hooks/services
- Descriptive naming, explicit types

---

## Agent Skills

For domain-specific work, load the relevant skill from `.agents/skills/`:

- **Engineering**: `.agents/skills/amc-engineering/SKILL.md`
- **Design/UI**: `.agents/skills/amc-design/SKILL.md`
- **Medical UX**: `.agents/skills/amc-medical/SKILL.md`
- **Security**: `.agents/skills/amc-security/SKILL.md`
- **Orchestration**: `.agents/skills/antigravity-orchestrator/SKILL.md`
- Proper error handling, no silent failures
- No console.logs in production
- No dead code, no TODOs, no partial work

---

## API Routes

Next APIs: `src/app/api/**/route.ts`
Express: `server/routes` + `server/controllers` (raw SQL only)

Always:

- Use `lib/withErrorHandling.ts`
- Use `lib/logger.ts`
- Propagate `x-request-id`
- Return `{ success, data?, error? }`

---

## Database

Source of truth: `src/db/schema.ts` + `drizzle.config.ts`

- Write idempotent SQL
- Use guarded ALTERs
- Backward compatible migrations only
- Never use Prisma or additional ORM layers

---

## Security

Assume hostile input always.

- Validate all inputs
- Sanitize all outputs
- Redact PII in logs
- Preserve security headers in `middleware.ts`
- Enforce least privilege
- Follow GDPR/PII rules

**For dedicated security tasks**, use Security mode (`.kilocode/rules/security.md`):

- Vulnerability assessment
- Security hardening
- Compliance verification
- Penetration testing support

---

## Performance

- Lighthouse ≥ 90, load < 2s
- Minimize client JS bundles
- Lazy load heavy components (3D, charts)
- Optimize images/fonts
- Use SSR/ISR and caching

---

## i18n

- Use next-intl, follow `src/app/i18n/request.ts` and `src/app/i18n/routing.ts`
- Never hardcode user-facing strings

---

## Theme

- Source: `src/data/themePresets.ts`
- Safari-safe: `rgba(var(--token-rgb), alpha)`
- Bump `THEME_STORAGE_VERSION` on schema changes

---

## File Conventions

- Components → PascalCase
- Hooks → `use*`
- API routes → `src/app/api/**/route.ts`
- Express → `server/routes` + `server/controllers`
- Providers → `src/app/providers/index.tsx`
- Domains → `src/domains/{domain}/{types,validation,services}/`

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

---

## Before Finishing

```bash
npm run typecheck
npm run lint
npm run build
```

If any fail → fix before returning.

---

## High-Value Files (read before editing related areas)

- `src/app/layout.tsx`
- `src/app/[locale]/layout.tsx`
- `src/app/providers/index.tsx`
- `middleware.ts`
- `next.config.ts`
- `lib/logger.ts`
- `lib/withErrorHandling.ts`
- `src/db/drizzle.ts`
- `src/db/schema.ts`

### Domain High-Value Files

When working with domain modules (e.g., `src/domains/medical-travel/`):

- `src/domains/{domain}/types/index.ts` — Domain type definitions
- `src/domains/{domain}/validation/index.ts` — Input validation logic
- `src/domains/{domain}/services/index.ts` — Business logic entry point

---

## Recent Updates (2026-03-16)

### Authentication & Session

- **Session Management**: `src/server/security/sessionManager.ts` - AdminSessionManager
- **Email Verification**: Admin user email verification
- **Superadmin Bootstrap**: Fallback logic and SUPERADMIN_PASSWORD requirement
- **Auth Core Module**: New modular structure in `src/server/services/auth/core/`:
    - `tokens.ts` - JWT signing, verification, and request parsing
    - `session.ts` - Login, logout, session overview, termination
    - `passwords.ts` - Registration, password change, strength validation
    - `webauthn.ts` - 2FA/WebAuthn registration and authentication
    - `legacy.ts` - Backward compatibility wrapper

### Password Security (2026-03-16)

- **Password Policy Engine**: `src/server/security/passwordPolicy.ts`
    - NIST SP 800-63B compliance
    - 14+ character minimum with complexity requirements
    - HaveIBeenPwned breach detection
    - Common password deny-list (200+ passwords)
    - Repeating pattern detection

- **Audit Sanitizer**: `src/server/security/auditSanitizer.ts`
    - PII redaction for audit logs
    - JWT/Bearer token scrubbing
    - GDPR/HIPAA/ISO 27001 compliance

- **Password History**: `scripts/add-password-history-table.sql`
    - Reuse prevention table
    - Retention configurable via `AUTH_PASSWORD_HISTORY_DEPTH`

### Pricing System

- **Price Catalog**: `src/db/schema.ts` - `price_catalog_entries`, `price_catalog_doctor_overrides`
- **Price Management API**: `/api/price-management/**` endpoints
- **Doctor Pricing**: Doctor-specific pricing overrides
