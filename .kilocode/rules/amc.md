# AMC-VISION — Copilot / Agent Instructions

Branch: main

**Version: 2026-03-16**

These rules are STRICT.
Prefer small, safe, incremental changes.
Never introduce new frameworks or architectural rewrites.

---

# CORE PRINCIPLE

This is a production luxury medical platform.

Every change must be:

- secure
- fast
- minimal
- maintainable
- backwards compatible

Do not prototype or hack.

---

# STACK (DO NOT CHANGE)

Frontend:

- Next.js 15 App Router
- TypeScript (strict)
- TailwindCSS

Runtime:

- React 19.x

State:

- @tanstack/react-query
- zustand
- Context

3D:

- three + @react-three/fiber + drei

Backend:

- Next route handlers (App Router)
- `src/server` controllers/services/repositories for domain logic

Database:

- PostgreSQL via Neon + pg + Drizzle
- Prefer existing data access patterns (`src/db/drizzle.ts`, `src/db/schema.ts`)
- Schema + migrations: `src/db/schema.ts` + `drizzle.config.ts` (+ existing SQL scripts when present)

❌ NEVER use Prisma
❌ NEVER add a second ORM
❌ NEVER expand legacy Vite app

---

# ARCHITECTURE RULES

ALWAYS:

- Use src/app (App Router)
- Prefer Server Components by default
- Use Client Components only when necessary
- Keep components small and reusable
- Follow existing patterns

NEVER:

- add pages router
- add new backend framework
- reintroduce Vite code
- duplicate business logic across server/client

Legacy:
src/pages and legacy/ are deprecated → do not modify/expand

---

# DATABASE RULES

Single source of truth:
`src/db/schema.ts` + `drizzle.config.ts` + existing SQL migration scripts

ALWAYS:

- write idempotent SQL
- guarded ALTERs
- backward compatible migrations

NEVER:

- Prisma
- schema.prisma
- introducing additional ORM layers
- breaking schema changes without guards

---

# API RULES

Next APIs:
src/app/api/\*\*/route.ts

Express:
server/routes + controllers only when raw SQL required

ALWAYS:

- use lib/withErrorHandling.ts
- use lib/logger.ts
- propagate x-request-id
- structured JSON logs

Return:
{ success, data?, error? }

---

# SECURITY (CRITICAL)

Assume hostile input.

## Core Security Principles

ALWAYS:

- validate inputs
- sanitize outputs
- redact PII in logs
- preserve security headers
- enforce least privilege
- protect cookies
- avoid leaking secrets
- follow GDPR/PII rules

## Security Architecture

### Password Policy

**Location**: `src/server/security/passwordPolicy.ts`

Implements NIST SP 800-63B compliance:

- **Minimum length**: 14 characters (configurable via `AUTH_PASSWORD_MIN_LENGTH`)
- **Character complexity**: Upper, lower, digit, special character required
- **Common password deny-list**: Top 200 most common passwords
- **HaveIBeenPwned check**: k-Anonymity API for breach detection (configurable via `AUTH_HIBP_CHECK`)
- **Password history**: Reuse prevention via `password_history` table (configurable via `AUTH_PASSWORD_HISTORY_DEPTH`)
- **Pattern detection**: Repeating characters and keyboard sequences blocked

Environment variables:

- `AUTH_PASSWORD_MIN_LENGTH` - Minimum password length (default: 14)
- `AUTH_HIBP_CHECK` - Enable HaveIBeenPwned check (default: true)
- `AUTH_PASSWORD_HISTORY_DEPTH` - Number of passwords to retain (default: 5)

### Audit Log Sanitizer

**Location**: `src/server/security/auditSanitizer.ts`

Ensures PII never persists in audit logs:

- **Sensitive key redaction**: Values matching `SENSITIVE_KEY_PATTERN` are replaced with `[REDACTED]`
- **Inline token scrubbing**: Bearer tokens and JWTs removed from string values
- **Circular reference guard**: Prevents infinite loops during sanitization
- **Max depth protection**: Limits recursion to 8 levels

Compliance:

- GDPR Art. 25 (data minimisation by design)
- GDPR Art. 32 (security of processing)
- HIPAA §164.312(b) (audit controls)
- ISO 27001 A.8.15 (logging)

### Authentication & Authorization

- JWT-based authentication via cookies
- Permission-based authorization (RBAC)
- 2FA/TOTP support (`src/server/security/totp.ts`)
- Password hashing with bcrypt (`src/server/security/passwordHasher.ts`)
- Session management with secure cookies
- **New**: Modular auth core in `src/server/services/auth/core/`

### Protected Endpoints

- `/api/auth/me` - Current user
- `/api/auth/password` - Password management
- `/api/dashboard/**` - Admin dashboard
- `/api/patients/**` - Patient data
- `/api/bookings/**` - Appointments
- `/api/payments/**` - Payment data

### Logging & PII Redaction

**Location**: `lib/logger.ts`

- PII redaction for sensitive keys
- Structured JSON logging
- Request ID propagation
- Security audit trail logging
- SIEM-ready format

**Redacted Patterns**:

```typescript
const SENSITIVE_KEY_PATTERN = /(password|pass|token|secret|authorization|cookie|api[_-]?key)/i;
```

### Security Headers

**Location**: `middleware.ts`, `next.config.ts`, `public/_headers`

Implemented headers:

- `x-request-id` - Request tracing
- `x-waf-mode` - WAF decision mode
- `x-waf-action` - WAF action taken
- `x-waf-score` - Anomaly score
- `x-geo-country` - Geographic context

## Recent Security Audit (2026-03-05)

**7 Critical, 5 High, 8 Medium, 4 Low** vulnerabilities identified and addressed.

See: `SECURITY_AUDIT_REPORT_2026-03-05.md` and `ai-docs/SECURITY_REMEDIATION_GUIDE.md`

## Security Mode

For dedicated security tasks, use **Security mode** - see `.kilocode/rules/security.md`

NEVER:

- log sensitive data
- expose stack traces
- weaken middleware

Files:
middleware.ts
next.config.ts
lib/logger.ts
lib/withErrorHandling.ts
src/server/security/waf.ts
src/server/security/totp.ts
src/server/security/passwordHasher.ts
src/server/security/encryption.ts
src/server/security/passwordPolicy.ts
src/server/security/auditSanitizer.ts
src/server/repositories/authSecurity.repository.ts
src/server/services/auth/core/
SECURITY_AUDIT_REPORT_2026-03-05.md
ai-docs/SECURITY_REMEDIATION_GUIDE.md
ai-docs/waf-roadmap.md

Must remain intact.

---

# PERFORMANCE RULES

Target:

- Lighthouse ≥ 90
- load < 2s

ALWAYS:

- prefer SSR/Server Components
- minimize client JS
- lazy load heavy components
- optimize images/fonts
- avoid heavy deps
- use caching

NEVER:

- ship large client bundles unnecessarily

---

# i18n RULES

Library:
next-intl

Locales ONLY:
pl, en, de

ALWAYS:

- follow src/app/i18n/request.ts
- follow src/app/i18n/routing.ts
- keep translations consistent

NEVER:

- hardcode strings

---

# THEME RULES

Source:
src/data/themePresets.ts

ALWAYS:

- Safari-safe rgba(var(--token-rgb), alpha)
- bump THEME_STORAGE_VERSION when schema changes

---

# DESIGN SYSTEM (GLASSMORPHISM)

The platform uses a comprehensive glassmorphism design system. All UI changes should follow these patterns.

## Color Palette

| Token                  | Hex     | Usage                       |
| ---------------------- | ------- | --------------------------- |
| `--beige-richest-hex`  | #cea277 | Gold accent, highlights     |
| `--beige-cashmere-hex` | #f0e8ef | Light backgrounds           |
| `--beige-iris-hex`     | #ede8f5 | Secondary backgrounds       |
| `--dark-plum`          | #2d202c | Base text, dark backgrounds |

## Transparent Header Design

The platform uses a transparent header approach that adapts based on scroll state:

- **Scrolled state**: `bg-transparent backdrop-blur-none shadow-none border border-transparent`
- **Default state**: `bg-transparent backdrop-blur-none border border-transparent`
- Navigation items use: `rounded-full bg-transparent px-6 py-3 text-sm font-medium tracking-widest uppercase`
- Buttons use: `rounded-full bg-transparent px-8 py-4 border border-primary/20`

Components: `LandingHeader` (transparent, scroll-aware), `MedicalHeader` (silk layer effects)

## GlassPanel Multi-Layer Glassmorphism

GlassPanel component uses multi-layer glassmorphism:

- **Layer 0**: Ambient glow behind card (`blur-2xl`)
- **Layer 1**: Purple/gold glow effect
- **Layer 2**: Gradient border frame using `linear-gradient(135deg, rgba(255,255,255,0.5) 0%, rgba(255,255,255,0.15) 50%, rgba(206, 162, 119, 0.35) 100%)`
- **Layer 3**: Main glass panel with backdrop blur
- **Layer 4**: Inner glass with `bg-gradient-to-br from-white/45 via-white/30 to-white/40`
- **Layer 5**: Radial highlights (`ellipse at 30% 0%` and `ellipse at 70% 100%`)
- Optional texture overlay with SVG noise filter

## Animations

- **Scroll-triggered animations**: Components animate into view with refined timing using Framer Motion
- **Wave pattern animation**: Staggered entrance animation based on row/column position
- **Reduced motion support**: Use CSS `prefers-reduced-motion` and Framer Motion's `useReducedMotion`

## Components Following Glassmorphism

| Component        | File                                   | Key Features                                           |
| ---------------- | -------------------------------------- | ------------------------------------------------------ |
| StaffCarousel    | `src/components/StaffCarousel.tsx`     | Premium glass cards, wave animations, hover effects    |
| GlassPanel       | `src/components/shared/GlassPanel.tsx` | Gradient borders, radial highlights, scroll animations |
| HeroSection      | `src/components/Hero.tsx`              | Premium logo section, animated gradient                |
| Partners         | `src/components/Partners.tsx`          | Glassmorphism section design                           |
| Testimonials     | `src/components/Testimonials.tsx`      | Navigation, enhanced card styling                      |
| News             | `src/components/News.tsx`              | Premium glassmorphism design                           |
| FeaturedGallery  | `src/components/FeaturedGallery.tsx`   | Glassmorphism visual effects                           |
| Services         | `src/components/Services.tsx`          | Glassmorphism with scroll animations                   |
| ConsultationPage | `src/components/ConsultationPage.tsx`  | Premium glassmorphism effects                          |

---

# FILE CONVENTIONS

Components → PascalCase
Hooks → use\*
API routes → src/app/api/\*\*/route.ts
Express → server/routes + controllers
Providers → src/app/providers/index.tsx
Domains → src/domains/{domain}/{types,validation,services}/

## Domain-Driven Structure

New domain modules follow this pattern (see `src/domains/medical-travel/`):

```
src/domains/{domain}/
├── types/           # Domain types and interfaces
├── validation/      # Input validation logic
├── services/        # Business logic and API clients
│   └── __tests__/   # Vitest test files
└── index.ts         # Public exports
```

Follow existing structure exactly.

---

# DEVELOPMENT WORKFLOW (MANDATORY)

Before finishing:

npm run typecheck
npm run lint
npm run build

If any fail → fix before returning.

Scope lint/tests to changed files first.

---

# CHANGE STRATEGY

Prefer:
small edits > rewrites
existing patterns > new abstractions
server components > client
existing SQL/Drizzle patterns > introducing new ORM

If unsure:
read more files first.

---

# HIGH VALUE FILES (read before editing related areas)

src/app/layout.tsx
src/app/[locale]/layout.tsx
src/app/providers/index.tsx
middleware.ts
next.config.ts
lib/logger.ts
lib/withErrorHandling.ts
src/db/drizzle.ts
src/db/schema.ts

## Domain High-Value Files

When working with domain modules (e.g., `src/domains/medical-travel/`):

- `src/domains/{domain}/types/index.ts` — Domain type definitions
- `src/domains/{domain}/validation/index.ts` — Input validation logic
- `src/domains/{domain}/services/index.ts` — Business logic entry point

## Recent Updates (2026-03-16)

### Authentication & Session

- **Session Management**: `src/server/security/sessionManager.ts` - AdminSessionManager for session handling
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
    - Common password deny-list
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

---

# DEFAULT BEHAVIOR

When generating code:

- match existing style
- be minimal
- be production-ready
- avoid comments unless helpful
- no console.logs
- no TODOs

Act like a principal engineer, not a prototype generator.
