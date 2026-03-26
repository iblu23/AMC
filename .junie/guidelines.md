# AMC-VISION — Project Guidelines for Junie

This document consolidates the in-repo rules for AI assistants from `.agents/rules.md` and `.windsurfrules` into a single, operational guideline for Junie. Follow these rules strictly. Prefer small, safe, incremental changes. Never introduce new frameworks or architectural rewrites.

---

## Core Principle

This is a production luxury medical platform. Every change must be secure, fast, minimal, maintainable, and backwards compatible. Do not prototype or hack.

---

## Stack (Do Not Change)

- Frontend: Next.js 15 (App Router) + TypeScript (strict) + TailwindCSS + React 19.x
- State: @tanstack/react-query, zustand, React Context
- 3D: three + @react-three/fiber + drei
- Backend: Next route handlers (App Router), server domain logic in `src/server`
- Database: PostgreSQL (Neon) via `pg` + Drizzle ORM
- i18n: `next-intl` (locales: `pl`, `en`, `de`)
- Never add Prisma or any other ORM. Do not expand any legacy Vite app or add Pages Router.

---

## Architecture

- Use `src/app` (App Router) exclusively; prefer Server Components by default.
- Client Components only when necessary (interactivity, hooks, browser APIs).
- Keep components small; use reusable hooks/services; follow existing patterns exactly.
- Deprecated/legacy locations: `src/pages` and `legacy/`.

---

## File Conventions

- Components → PascalCase
- Hooks → `use*`
- API routes → `src/app/api/**/route.ts`
- Server domain logic → `src/server/{controllers,services,repositories}`
- Domain modules → `src/domains/{domain}/{types,validation,services,api,components}`
- Providers → `src/app/providers/index.tsx`

---

## Database & API

- Source of truth: `src/db/schema.ts` + `drizzle.config.ts`
- Write idempotent SQL with guarded ALTERs; only backward compatible migrations
- API routes return `{ success, data?, error? }`
- Always use `lib/withErrorHandling.ts` and `lib/logger.ts` in APIs; propagate `x-request-id`

---

## Security (Critical)

Assume hostile input at all times.

- Validate all inputs; sanitize all outputs
- Redact PII in logs; never expose stack traces or sensitive data
- Preserve/adhere to security headers and middleware in `middleware.ts` and `next.config.ts`
- Enforce least privilege and protect cookies; follow GDPR/PII rules

---

## Performance & i18n & Theme

- Performance: Lighthouse ≥ 90, initial load < 2s; minimize client bundles; lazy-load heavy modules; optimize images/fonts; use SSR/ISR and caching
- i18n: Use `next-intl` and existing helpers in `src/app/i18n/*`; never hardcode user-facing strings
- Theme: Source from `src/data/themePresets.ts`; use Safari-safe colors (`rgba(var(--token-rgb), alpha)`); bump `THEME_STORAGE_VERSION` on schema changes

---

## Design System (Glassmorphism)

### Color Palette

| Token                  | Hex     | Usage                                    |
| ---------------------- | ------- | ---------------------------------------- |
| `--beige-richest-hex`  | #cea378 | Champagne gold accent, highlights        |
| `--beige-cashmere-hex` | #e4dde2 | Light backgrounds (soft warm white)      |
| `--beige-iris-hex`     | #eae4ec | Secondary backgrounds (light lavender)   |
| `--dark-plum`          | #2e192b | Base text, dark backgrounds (soft plum)  |
| `--glass-violet`       | #8b5cf6 | Purple glass border accent (20% opacity) |

### Transparent Header Design

- **Scrolled state**: `bg-transparent backdrop-blur-none shadow-none border border-transparent`
- **Default state**: `bg-transparent backdrop-blur-none border border-transparent`
- Components: `LandingHeader`, `MedicalHeader`

### GlassPanel Multi-Layer Glassmorphism

- **Layer 0**: Ambient glow behind card (`blur-2xl`)
- **Layer 1**: Purple/gold glow effect
- **Layer 2**: Gradient border frame
- **Layer 3**: Main glass panel with backdrop blur
- **Layer 4**: Inner glass gradient
- **Layer 5**: Radial highlights

### Animations

- Scroll-triggered animations with Framer Motion
- Wave pattern animations (staggered entrance)
- Reduced motion support (`prefers-reduced-motion`)

### Enhanced Components

StaffCarousel, GlassPanel, HeroSection, Partners, Testimonials, News, FeaturedGallery, Services, ConsultationPage

---

## Coding Standards

- TypeScript strict; avoid `any`
- Descriptive naming; explicit types
- Proper error handling; no silent failures
- No `console.log` in production; no dead code, TODOs, or partial work
- Match existing code style and patterns in surrounding files

---

## High-Value Files (read first when touching related areas)

- `src/app/layout.tsx`
- `src/app/[locale]/layout.tsx`
- `src/app/providers/index.tsx`
- `middleware.ts`
- `next.config.ts`
- `lib/logger.ts`
- `lib/withErrorHandling.ts`
- `src/db/drizzle.ts`
- `src/db/schema.ts`

---

## Workflow for Junie

1. **Discover**
    - Read `ai-docs/*`, `.agents/rules.md`, `.windsurfrules`, and target files/context.
    - Search for related logic and patterns before editing.
2. **Plan**
    - Choose the smallest safe, production-ready change. Avoid new abstractions.
3. **Implement**
    - Keep changes minimal and localized. Follow conventions and architecture rules above.
4. **Verify**
    - Run typecheck, lint, build, and tests locally before submitting (see Commands below).
5. **Summarize**
    - Provide a concise summary of what changed and why. Ensure no security/perf regressions.

---

## Commands to Run Before Submitting

Execute all of the following and ensure they pass:

```bash
npm run typecheck
npm run lint
npm run build
npm test
```

- Optional/when relevant: `npm run test:coverage`, `npm run test:watch` (local dev)
- If E2E/Playwright tests are added in the future, run via project defaults in `playwright.config.ts`

---

## Local Development & Run

- Start dev server: `npm run dev`
- Production build: `npm run build` then `npm start`
- Storybook (if working on UI components): `npm run storybook` / `npm run build:storybook`

---

## Database & Migrations (Drizzle)

- Validate/generate/push/migrate using scripts in `package.json`:
    - `npm run db:check` / `db:validate`
    - `npm run db:generate` → `db:push` → `db:migrate` (backwards compatible only)
- Never introduce another ORM. Favor SQL and Drizzle patterns used in-repo.

---

## Debugging Protocol

1. Reproduce → confirm the bug exists
2. Isolate → narrow to the smallest code path
3. Root-cause → identify actual cause, not symptoms
4. Fix minimally → change only what is necessary
5. Add/adjust tests → prevent recurrence

---

## Completion Criteria

Task is complete only if:

- Types, lint, and build succeed (`npm run typecheck && npm run lint && npm run build`)
- Relevant unit/integration tests are green (`npm test`), and any newly added tests are stable
- Security and performance constraints above are maintained
- Changes are minimal, documented in the submission, and follow all conventions here
