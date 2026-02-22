# File Map

## Root

- `src/app` - App Router pages, layouts, API handlers.
- `src/components` - UI modules (marketing, admin, effects, 3D, booking, icons, images, loading, shared).
- `src/domains` - Domain-driven modules (auth, booking, payments, procedures) with types, validation, services, API handlers, components.
- `src/hooks` - reusable UI/data hooks.
- `src/lib` + `lib` - runtime utilities (db, logger, wrappers).
- `src/utils` - shared helpers (performance, validation, sanitization).
- `src/contexts` - React contexts (ThemeConfig, FontSettings, Locale).
- `src/stores` - Zustand stores (visualStyles).
- `src/services` - client-side API services (adminApi, api, galleryApi).
- `src/config` - configuration files (fonts).
- `src/constants` - constants (animations, schemas).
- `src/data` - static data files (galleryImages, themePresets, staffData, etc.).
- `src/fonts` - local font files (Inter).
- `src/styles` - CSS modules (base, components, responsive, utilities).
- `src/types` - TypeScript declarations (global.d.ts, theme.ts).
- `src/i18n` - i18n configuration and locale JSON files.
- `src/test` - test setup files.
- `src/server` - server-side domain logic (controllers, services, repositories, validators, utils).
- `src/db` - Drizzle ORM schema and helpers.
- `public` - static assets.
- `tests` - Playwright E2E tests.
- `scripts` - migration/maintenance scripts.

## High-Value Paths

- `src/app/layout.tsx` - root metadata/layout.
- `src/app/[locale]/layout.tsx` - locale provider composition.
- `src/app/[locale]/(marketing)/layout.tsx` - shared marketing shell.
- `src/app/[locale]/(admin)/layout.tsx` - admin layout shell.
- `src/app/providers/index.tsx` - app-level client providers (QueryClient, ThemeConfig, FontSettings, Locale).
- `middleware.ts` - locale + request-id middleware.
- `next.config.ts` - build/runtime tuning + security headers.
- `.github/copilot-instructions.md` - canonical Copilot/agent operating rules.
- `ai-docs/agent-rules.md` - AI-docs-first workflow contract.
- `.claude/agents/AMC AGENT.agent.md` - Claude agent profile aligned to repo constraints.
- `scripts/sync-copilot-rules.js` - sync/check helper for external rules mirror.
- `src/db/schema.ts` - Drizzle ORM schema definitions.
- `src/db/drizzle.ts` - Drizzle database connection.
- `drizzle.config.ts` - Drizzle Kit configuration.
- `lib/logger.ts` - server-side logging utility.
- `lib/withErrorHandling.ts` - API error handling wrapper.

## Marketing Pages (src/app/[locale]/(marketing)/)

- `page.tsx` - home page
- `aktualnosci/` - news page
- `blog/` - blog page
- `cennik/` - pricing page
- `contact/` - contact page (English)
- `dla-pacjentow/` - for patients page
- `galeria/` - gallery page
- `konsultacja/` - consultation page
- `konsultacje/` - consultations page
- `kontakt/` - contact page (Polish)
- `nasze-centrum/` - our center page
- `rezerwacja/` - booking page
- `services/` - services page
- `zabiegi/` - procedures page
- `zespol/` - team page

## Admin Pages (src/app/[locale]/(admin)/)

- `dashboard/` - admin dashboard
- `login/` - admin login

## Tests

- `tests/` - Playwright E2E tests (admin-layout, booking, booking-slots, example)
- `src/components/__tests__/` - component unit tests (Contact, ErrorBoundary)
- `src/lib/__tests__/` - library unit tests (i18n-compat)
- `src/test/setup.js` - test setup configuration
