# AMC-VISION — Core Rules

These rules are STRICT. Prefer small, safe, incremental changes. Never introduce new frameworks or architectural rewrites.

## 核心原则 (CORE PRINCIPLE)
This is a production luxury medical platform. Every change must be: secure, fast, minimal, maintainable, backwards compatible. Do not prototype or hack.

## STACK (DO NOT CHANGE)
- **Frontend**: Next.js 15 App Router, TypeScript (strict), TailwindCSS, React 19
- **State**: @tanstack/react-query, zustand, Context
- **3D**: three + @react-three/fiber + drei
- **Backend**: Next route handlers (App Router), Express for legacy raw SQL
- **Database**: PostgreSQL via Neon + Drizzle ORM.
- ❌ NEVER use Prisma or other ORMs not specified.

## ARCHITECTURE RULES
- **ALWAYS**: Use `src/app` (App Router), prefer Server Components, kept components small.
- **NEVER**: Add pages router, new backend framework, duplicate business logic. `src/pages` and `legacy/` are deprecated.

## DATABASE & API
- **Database**: Write idempotent SQL via Drizzle. Backward compatible migrations.
- **API**: `src/app/api/**/route.ts`. Use `lib/withErrorHandling.ts`, `lib/logger.ts`. Return `{ success, data?, error? }`.

## SECURITY & PERFORMANCE
- **Security**: Validate inputs, sanitize outputs. `middleware.ts`, `next.config.js`, `lib/logger.ts` must remain intact.
- **Performance**: Lighthouse ≥ 90, load < 2s. Prefer SSR, lazy load, caching.
- **i18n**: `next-intl`. Locales: `pl`, `en`, `de`.
- **Theme**: `src/data/themePresets.ts`. Safari-safe colors.

## AI OPTIMIZATION & WORKFLOW
- **Read Order**: ALWAYS read `ai-docs/*` files first (architecture, file-map, api-map, etc.).
- **Workflow**: Discover (Docs first) → Plan (Smallest safe change) → Implement → Verify (Build/Tests/Types) → Summarize.
- **Completion**: Task complete only if Build, Tests, and Types pass.
