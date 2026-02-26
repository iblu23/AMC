# AMC-VISION — Core Rules

These rules are STRICT. Prefer small, safe, incremental changes. Never introduce new frameworks or architectural rewrites.

## CORE PRINCIPLE

This is a production luxury medical platform. Every change must be: secure, fast, minimal, maintainable, backwards compatible. Do not prototype or hack.

## STACK (DO NOT CHANGE)

- **Frontend**: Next.js 15 App Router, TypeScript (strict), TailwindCSS, React 19.x
- **State**: @tanstack/react-query, zustand, Context
- **3D**: three + @react-three/fiber + drei
- **Backend**: Next route handlers (App Router), `src/server` (controllers/services/repositories)
- **Database**: PostgreSQL via Neon + pg + Drizzle ORM.
- ❌ NEVER use Prisma or other ORMs not specified.

## ARCHITECTURE RULES

- **ALWAYS**: Use `src/app` (App Router), prefer Server Components, keep components small.
- **NEVER**: Add pages router, new backend framework, duplicate business logic. `src/pages` and `legacy/` are deprecated.

## DATABASE & API

- **Database**: Write idempotent SQL via Drizzle. Backward compatible migrations. Schema: `src/db/schema.ts`
- **API**: `src/app/api/**/route.ts`. Use `lib/withErrorHandling.ts`, `lib/logger.ts`. Return `{ success, data?, error? }`.

## SECURITY & PERFORMANCE

- **Security**: Validate inputs, sanitize outputs. `middleware.ts`, `next.config.ts`, `lib/logger.ts` must remain intact.
- **Performance**: Lighthouse ≥ 90, load < 2s. Prefer SSR, lazy load, caching.
- **i18n**: `next-intl`. Locales: `pl`, `en`, `de`.
- **Theme**: `src/data/themePresets.ts`. Safari-safe colors.

## DESIGN PATTERNS (Frontend Visual)

- **Transparent Header**: Uses `bg-transparent backdrop-blur-none border border-transparent` with scroll-based state
- **GlassPanel**: Multi-layer glassmorphism with gradient borders and radial highlights
- **Color Palette**: Warm beige (#cea277 gold, #f0e8ef cashmere, #ede8f5 iris), Dark Plum (#2d202c)
- **Animations**: Framer Motion, scroll-triggered, reduced motion support

## AI OPTIMIZATION & WORKFLOW

- **Read Order**: ALWAYS read `ai-docs/*` files first (architecture, file-map, api-map, etc.).
- **Workflow**: Discover (Docs first) → Plan (Smallest safe change) → Implement → Verify (Build/Tests/Types) → Summarize.
- **Completion**: Task complete only if Build, Tests, and Types pass.
