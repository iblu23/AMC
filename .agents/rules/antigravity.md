# Antigravity — Copilot / Agent Instructions

Branch: main

These rules are STRICT.
Prefer small, safe, incremental changes.
Never introduce new frameworks or architectural rewrites.

---

# CORE PRINCIPLE

This is a production physics simulation / anti-gravity research module.

Every change must be:
• secure
• fast
• minimal
• maintainable
• backwards compatible

Do not prototype or hack.

---

# STACK (DO NOT CHANGE)

Frontend:
• Next.js 15 App Router
• TypeScript (strict)
• TailwindCSS

Runtime:
• React 19.x

State:
• @tanstack/react-query
• zustand
• Context

Physics:
• @react-three/fiber for 3D rendering
• cannon-es for physics simulation

Backend:
• Next route handlers (App Router)
• `src/server` controllers/services/repositories for domain logic

Database:
• PostgreSQL via Neon + pg + Drizzle
• Prefer existing data access patterns (`src/db/drizzle.ts`, `src/db/schema.ts`)
• Schema + migrations: `src/db/schema.ts` + `drizzle.config.ts` (+ existing SQL scripts when present)

❌ NEVER use Prisma
❌ NEVER add a second ORM
❌ NEVER expand legacy Vite app

---

# ARCHITECTURE RULES

ALWAYS:
• Use src/app (App Router)
• Prefer Server Components by default
• Use Client Components only when necessary (physics simulation, 3D rendering)
• Keep components small and reusable
• Follow existing patterns

NEVER:
• add pages router
• add new backend framework
• reintroduce Vite code
• duplicate business logic across server/client

Legacy:
src/pages and legacy/ are deprecated → do not modify/expand

---

# PHYSICS SIMULATION RULES

ALWAYS:
• Use @react-three/fiber for 3D rendering
• Use cannon-es for physics simulation
• Keep physics calculations on client side
• Use useFrame hook for animation loops
• Implement proper cleanup in useEffect return

NEVER:
• Run heavy physics calculations on server
• Use setInterval for physics updates
• Skip cleanup of Three.js geometries/materials
• Leak WebGL contexts

---

# DATABASE RULES

Single source of truth:
`src/db/schema.ts` + `drizzle.config.ts` + existing SQL migration scripts

ALWAYS:
• write idempotent SQL
• guarded ALTERs
• backward compatible migrations

NEVER:
• Prisma
• schema.prisma
• introducing additional ORM layers
• breaking schema changes without guards

---

# API RULES

Next APIs:
src/app/api/\*\*/route.ts

Express:
server/routes + controllers only when raw SQL required

ALWAYS:
• use lib/withErrorHandling.ts
• use lib/logger.ts
• propagate x-request-id
• structured JSON logs

Return:
{ success, data?, error? }

---

# SECURITY (CRITICAL)

Assume hostile input.

ALWAYS:
• validate inputs
• sanitize outputs
• preserve security headers
• enforce least privilege
• protect cookies
• avoid leaking secrets

NEVER:
• log sensitive data
• expose stack traces
• weaken middleware

Files:
middleware.ts
next.config.ts
lib/logger.ts

Must remain intact.

---

# PERFORMANCE RULES

Target:
• Lighthouse ≥ 90
• load < 2s

ALWAYS:
• prefer SSR/Server Components
• minimize client JS
• lazy load 3D components
• optimize 3D models (draco compression)
• use instancing for repeated geometries
• dispose Three.js resources properly
• use memo/useMemo for expensive calculations

NEVER:
• ship large 3D models unoptimized
• create new geometries in render loops
• forget to dispose materials/geometries

---

# i18n RULES

Library:
next-intl

Locales ONLY:
pl, en, de

ALWAYS:
• follow src/app/i18n/request.ts
• follow src/app/i18n/routing.ts
• keep translations consistent

NEVER:
• hardcode strings

---

# FILE CONVENTIONS

Components → PascalCase
Hooks → use\*
API routes → src/app/api/\*\*/route.ts
Express → server/routes + controllers
Providers → src/app/providers/index.tsx
3D Components → PascalCase with 3D suffix (e.g., GravityField, PhysicsWorld)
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

---

# DEFAULT BEHAVIOR

When generating code:

• match existing style
• be minimal
• be production-ready
• avoid comments unless helpful
• no console.logs
• no TODOs

Act like a principal engineer, not a prototype generator.
