# Glossary

- **App Router**: Next.js file-system routing under `src/app`.
- **Route Handler**: API endpoint implemented as `route.ts` in App Router.
- **RSC**: React Server Components (default in App Router).
- **Client Component**: Component with `'use client'` for browser interactivity.
- **Locale Prefix (`always`)**: all locales are URL-prefixed (`/pl`, `/en`, `/de`).
- **Request ID**: `x-request-id` header for trace/log correlation.
- **Envelope Response**: JSON shape `{ success, data?, error? }`.
- **Domain Module**: Encapsulated module under `src/domains/` containing types, validation, services, API handlers, and components.
- **Server Layer**: Backend logic under `src/server/` with controllers, services, repositories, and validators.
- **Drizzle ORM**: TypeScript ORM used for database access (`src/db/schema.ts`, `src/db/drizzle.ts`).
- **OpenTelemetry**: Observability framework for tracing and metrics (`src/instrumentation.ts`, `src/instrumentation.node.ts`).
- **React Query**: Data fetching and caching library (`@tanstack/react-query`).
- **Zustand**: State management library for client-side state.
- **next-intl**: Internationalization library for Next.js App Router.
- **Theme Presets**: Theme configuration stored in `src/data/themePresets.ts`.
- **Font Settings**: Custom font configuration managed via `src/config/fonts.ts` and `FontSettingsContext`.
