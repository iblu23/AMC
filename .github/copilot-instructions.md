# AMC-VISION - Copilot / Agent Instructions

Branch: main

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
- `src/domains` domain modules (auth, booking, payments, procedures)

Database:

- PostgreSQL via Neon + pg + Drizzle
- Prefer existing data access patterns (`src/db/drizzle.ts`, `src/db/schema.ts`)
- Schema + migrations: `src/db/schema.ts` + `drizzle.config.ts` (+ existing SQL scripts when present)

NEVER use Prisma
NEVER add a second ORM
NEVER expand legacy Vite app (deprecated and removed)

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
- duplicate business logic across server/client

Note: `src/pages` and `legacy/` directories no longer exist - all code is App Router.

---

# DATABASE RULES

Source of truth:
`src/db/schema.ts` + `drizzle.config.ts` + existing SQL migration scripts

ALWAYS:

- write idempotent SQL
- guarded ALTERs
- backward compatible migrations
- keep Drizzle schema and SQL migrations aligned when both are touched

NEVER:

- Prisma
- schema.prisma
- introducing additional ORM layers
- breaking schema changes without guards

---

# API RULES

Next APIs:
src/app/api/\*\*/route.ts

ALWAYS:

- use `lib/withErrorHandling.ts` where the domain already follows that pattern
- use `lib/logger.ts` / `src/lib/logger.ts` (existing module in that area)
- propagate x-request-id
- structured JSON logs

Return:
{ success, data?, error? }

Rules sync:

- canonical source is this file (`.github/copilot-instructions.md`)
- run `npm run rules:sync` to mirror externally
- run `npm run rules:check` to detect drift

---

# SECURITY (CRITICAL)

Assume hostile input.

ALWAYS:

- validate inputs
- sanitize outputs
- redact PII in logs
- preserve security headers
- enforce least privilege
- protect cookies
- avoid leaking secrets
- follow GDPR/PII rules

NEVER:

- log sensitive data
- expose stack traces
- weaken middleware

Files:
middleware.ts
next.config.ts
lib/logger.ts

Must remain intact.

---

# PERFORMANCE RULES

Target:

- Lighthouse >= 90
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

# FILE CONVENTIONS

Components -> PascalCase
Hooks -> use\*
API routes -> src/app/api/\*\*/route.ts
Server domain logic -> src/server/controllers + services + repositories
Domain modules -> src/domains/{domain}/types + validation + services + api + components
Providers -> src/app/providers/index.tsx

Follow existing structure exactly.

---

# DEVELOPMENT WORKFLOW (MANDATORY)

Before finishing:

npm run typecheck
npm run lint
npm run build

If any fail -> fix before returning.

Scope lint/tests to changed files first.

---

# CHANGE STRATEGY

Prefer:
small edits > rewrites
existing patterns > new abstractions
server components > client
SQL > ORM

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
