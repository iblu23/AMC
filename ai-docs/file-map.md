# File Map

## Core Structure

- `src/app/`: App Router (Pages, Layouts, API).
- `src/components/`: UI (UI, 3D, Effects, Shared).
- `src/domains/`: Domain logic (Auth, Booking, Payments, Procedures).
- `src/server/`, `src/db/`: Backend logic and Drizzle schema.
- `src/lib/`, `src/utils/`, `lib/`: Utilities, logger, db wrappers.
- `src/hooks/`, `src/contexts/`, `src/stores/`: React state/logic.
- `src/data/`, `src/config/`, `src/constants/`: Configuration and static data.
- `public/`: Static assets. `tests/`: Playwright E2E.

## Key Files

- `src/app/layout.tsx`: Root layout.
- `src/app/[locale]/layout.tsx`: Locale-specific layout.
- `middleware.ts`: Locale, trace-id, and security headers.
- `next.config.ts`: Build and security config.
- `.agents/rules.md`: Agent behavior and constraints.
- `src/db/schema.ts` & `drizzle.config.ts`: Database definition.
- `lib/logger.ts`, `lib/withErrorHandling.ts`: API helpers.

## Library Structure (`src/lib/`)

### Core Utilities

- `src/lib/procedureSeo.ts`: SEO utilities for procedures.
- `src/lib/staffSeo.ts`: SEO utilities for staff profiles.
- `src/lib/generatePageMetadata.ts`: Page metadata generation with OpenGraph.
- `src/lib/seoConfig.ts`: SEO configuration and site URL helpers.
- `src/lib/queryClient.ts`: React Query client configuration.
- `src/lib/visitTracking.ts`: Visit analytics tracking.

### Performance & Caching

- `src/lib/cache/policies.ts`: Cache-Control policy constants and helper.
- `src/lib/cache/invalidation.ts`: Cache invalidation strategies.
- `src/lib/performance/longTaskObserver.ts`: Long task performance monitoring.

### Analytics & Cookies

- `src/lib/analytics/runtime.ts`: Analytics runtime configuration.
- `src/lib/cookies/`: Cookie management utilities.

### Build & Runtime

- `src/lib/buildRequestHeaders.ts`: Request header builders.
- `src/lib/runtimeEnv.ts`: Runtime environment validation.
- `src/lib/client-logger.ts`: Client-side logging utilities.

## Database Migration Scripts

- `scripts/add-procedure-seo-columns.sql`: Adds SEO columns to procedures table.
- `scripts/add-staff-seo-columns.sql`: Adds SEO columns to staff table.
- `scripts/add-patient-content-table.sql`: Creates patient_content table.
- `scripts/validate-drizzle-migration.ts`: Validates Drizzle schema against database.

## Web Workers (`src/workers/`)

- `src/workers/photoGridRows.worker.ts`: Web Worker for photo grid layout calculations.

## App-Level Components (`src/app/components/`)

- `src/app/components/AnalyticsTracker.tsx`: Analytics tracking component.

## Marketing Routes (`src/app/[locale]/(marketing)/`)

- Home, News, Blog, Pricing, Contact, Gallery, Team, Procedures (`zabiegi/`), Booking (`rezerwacja/`).

## Admin Routes (`src/app/[locale]/(admin)/`)

- Login and Dashboard.
- News Editor with Block Editor (`admin/news/create/`).
- Patient Content Manager (`admin/dashboard/`).
- SEO Configuration for Procedures and Staff.

## Unit/Integration Tests

- `tests/`: E2E. `src/components/__tests__/`: UI unit tests.
