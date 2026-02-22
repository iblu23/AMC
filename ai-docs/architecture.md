# Architecture

## Overview

AMC-VISION is a Next.js 15 App Router application with:

- SSR-first marketing pages and locale routing (`pl`, `en`, `de`)
- Client-side interactive UI modules (animations, 3D, booking widgets)
- API surface in Next route handlers under `src/app/api/**` (94 endpoints)
- PostgreSQL access through Drizzle ORM (`src/db/*`) and raw `pg` when needed
- Domain-driven modules under `src/domains/` for encapsulated business logic

Notes: Runtime targets React 19; repository includes OpenTelemetry instrumentation (`src/instrumentation.ts`, `src/instrumentation.node.ts`) and AWS SDK clients used for media/storage workflows.

## Runtime Layers

1. **Routing/UI**: `src/app/[locale]/(marketing)` for public pages, `src/app/[locale]/(admin)` for admin dashboard, shared layouts/providers.
2. **Domain Modules**: `src/domains/**` (auth, booking, payments, procedures) with types, validation, services, API handlers, and components.
3. **Domain Components**: `src/components/**` (marketing, admin, effects, 3D, booking, icons, images, loading, shared).
4. **Data/API**: `src/app/api/**/route.ts` with auth helpers and shared wrappers.
5. **Core Libraries**: `src/lib/**`, `lib/**`, `src/utils/**`.
6. **Server Domain Layer**: `src/server/**` controllers/services/repositories/validators.

## Request Flow

- Browser request enters `middleware.ts` (locale + request id propagation).
- Page render path resolves locale layout and shared providers.
- Client components fetch from `/api/*` route handlers.
- Route handlers validate/authenticate and execute SQL-backed operations (Drizzle ORM and raw `pg`).

Instrumentations: OpenTelemetry hooks and structured logging are present; keep tracing headers (`x-request-id`) across internal requests.

## Design Constraints

- App Router only (no `src/pages` or `legacy/` directories exist).
- Keep visuals/animations stable while optimizing internals.
- Security headers + request correlation are mandatory.
- Domain modules under `src/domains/` encapsulate types, validation, services, and API handlers.
