# File Map

## Root
- `src/app` — App Router pages, layouts, API handlers.
- `src/components` — UI modules (marketing, admin, effects, 3D).
- `src/hooks` — reusable UI/data hooks.
- `src/lib` + `lib` — runtime utilities (db, logger, wrappers).
- `src/utils` — shared helpers (performance, validation, sanitization).
- `public` — static assets.
- `tests` — Playwright E2E tests.
- `scripts` — migration/maintenance scripts.

## High-Value Paths
- `src/app/layout.tsx` — root metadata/layout.
- `src/app/[locale]/layout.tsx` — locale provider composition.
- `src/app/[locale]/(marketing)/layout.tsx` — shared marketing shell.
- `middleware.ts` — locale + request-id middleware.
- `next.config.ts` — build/runtime tuning + security headers.
- `src/app/providers/index.tsx` — app-level client providers.
