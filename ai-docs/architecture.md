# Architecture

## Stack

- **Framework**: Next.js 15 App Router + React 19.
- **Data**: PostgreSQL (Neon) + Drizzle ORM / `pg`.
- **i18n**: `next-intl` (pl, en, de).
- **Interactive**: Three.js/R3F, Framer Motion.
- **Instrument**: OpenTelemetry.

## Layout

1. **Routes**: `src/app/[locale]/(marketing|admin)`.
2. **Business**: `src/domains/**` (auth, booking, payments, procedures).
3. **Components**: `src/components/**` (UI, 3D, effects).
4. **Server**: `src/server/**` (logic/db), `src/app/api/**` (endpoints).
5. **Utils**: `src/lib/**`, `src/utils/**`, `src/db/**`.

## Flow

- `middleware.ts` (locale + trace-id) → `src/app` (SSR/Layouts) → `src/app/api` (Route Handlers) → `src/server` (logic) → `src/db` (SQL).

## Design System

- **Glassmorphism**: Premium multi-layer glass panels with gradient borders, radial highlights, and ambient glows.
- **Animations**: Scroll-triggered animations with Framer Motion, wave patterns, reduced motion support.
- **Color Palette**: Warm beige tones (#cea277, #f0e8ef, #ede8f5) with dark plum base (#2d202c).
- **Components**: StaffCarousel, GlassPanel, HeroSection with enhanced visual effects.

## Constraints

- App Router only (no `/pages`).
- Luxury aesthetic + stable animations.
- Mandatory security headers + request tracking.
