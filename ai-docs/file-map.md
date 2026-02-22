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
- `middleware.ts`: Locale and trace-id.
- `next.config.ts`: Build and security config.
- `.agents/rules.md`: Agent behavior and constraints.
- `src/db/schema.ts` & `drizzle.config.ts`: Database definition.
- `lib/logger.ts`, `lib/withErrorHandling.ts`: API helpers.

## Marketing Routes (`src/app/[locale]/(marketing)/`)
- Home, News, Blog, Pricing, Contact, Gallery, Team, Procedures (`zabiegi/`), Booking (`rezerwacja/`).

## Admin Routes (`src/app/[locale]/(admin)/`)
- Login and Dashboard.

## Unit/Integration Tests
- `tests/`: E2E. `src/components/__tests__/`: UI unit tests.
