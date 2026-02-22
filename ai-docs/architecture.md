# Architecture

## Overview

AMC-VISION is a Next.js 15 App Router application with:

- SSR-first marketing pages and locale routing (`pl`, `en`, `de`)
- Client-side interactive UI modules (animations, 3D, booking widgets)
- API surface in Next route handlers under `src/app/api/**`
- PostgreSQL access through shared DB utilities (`pg`) and Drizzle (`src/db/*`)

Notes: Runtime targets React 19; repository includes OpenTelemetry instrumentation and AWS SDK clients used for media/storage workflows.

## Runtime Layers

1. **Routing/UI**: `src/app/[locale]/(marketing)` + shared layouts/providers.
2. **Domain Components**: `src/components/**` (marketing + admin + effects + 3D).
3. **Data/API**: `src/app/api/**/route.ts` with auth helpers and shared wrappers.
4. **Core Libraries**: `src/lib/**`, `lib/**`, `src/utils/**`.
5. **Server Domain Layer**: `src/server/**` controllers/services/repositories.

## Request Flow

- Browser request enters `middleware.ts` (locale + request id propagation).
- Page render path resolves locale layout and shared providers.
- Client components fetch from `/api/*` route handlers.
- Route handlers validate/authenticate and execute SQL-backed operations (raw `pg` and Drizzle).

Instrumentations: OpenTelemetry hooks and structured logging are present; keep tracing headers (`x-request-id`) across internal requests.

## Design Constraints

- App Router only (legacy `src/pages` is deprecated).
- Keep visuals/animations stable while optimizing internals.
- Security headers + request correlation are mandatory.
