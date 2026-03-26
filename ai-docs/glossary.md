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

---

## Design System Terminology (Glassmorphism)

- **LandingHeader**: Primary navigation header component with transparent styling, scroll-based state, and multi-language support.
- **MedicalHeader**: Medical-themed header component with silk layer effects for premium visual presentation.
- **GlassPanel**: Multi-layered glassmorphism component with gradient borders, radial highlights, and ambient glows.
- **HeroSection**: Reusable hero component with customizable title, subtitle, logo, and CTA buttons.
- **Transparent Header Design**: Pattern using `bg-transparent backdrop-blur-none border border-transparent` for seamless page integration.
- **Glassmorphism**: Premium UI design pattern with multi-layer glass effects, gradient borders, ambient glows, and backdrop blur.
- **StaffCarousel**: Staff member carousel with premium glass card design, wave pattern animations, and hover effects.
- **Wave Pattern Animation**: Staggered entrance animation based on row/column position for visual interest.
- **Scroll-Triggered Animation**: Animation that activates when component enters viewport using Framer Motion's `useInView`.
- **Reduced Motion**: Accessibility feature using CSS `prefers-reduced-motion` and Framer Motion's `useReducedMotion`.

---

## Color Palette

- **Warm Beige Palette**: Current theme color scheme (#d4b896 champagne gold, #f3eff2 cashmere, #f0ecf7 iris).
- **Dark Plum**: Base color (#3d2e3c) used throughout the luxury medical platform.
- **Glass Violet**: Purple glass border accent (#8b5cf6 at 20% opacity) for premium panel distinction.
- **Radial Highlight**: Visual effect using radial gradients for depth and premium appearance.
- **Ambient Glow**: Background blur effect behind glassmorphism cards for soft light effect.
- **Gradient Border Frame**: GlassPanel border using purple glass-like edge with inner gradient overlay.
- **Silk Layer Effect**: MedicalHeader visual effect using silk-like gradients and subtle animations.
- **OKLCH Colors**: Modern color space used for theme palette in `src/data/themePresets.ts`.
- **Safari-safe Colors**: RGBA format `rgba(var(--token-rgb), alpha)` for cross-browser compatibility.

---

## Performance & Caching Terms

| Term                             | Definition                                                    |
| -------------------------------- | ------------------------------------------------------------- |
| **SWR (Stale-While-Revalidate)** | Caching strategy serving stale content while fetching updates |
| **Long Task Observer**           | Performance API monitoring main thread blocking tasks         |
| **Deferred Loading**             | Lazy loading below-fold content after initial paint           |
| **Sharp**                        | High-performance Node.js image processing library             |
| **Cache Invalidation**           | Strategy for removing/refreshing cached data on changes       |
| **Immutable Asset**              | Versioned file with infinite cache lifetime                   |

---

## SEO Terms

| Term                | Definition                                                   |
| ------------------- | ------------------------------------------------------------ |
| **Transliteration** | Converting Polish characters (ą,ć,ę) to ASCII for URLs       |
| **Sitemap Index**   | XML file listing all sitemaps for search engines             |
| **OpenGraph**       | Protocol for rich social media sharing previews              |
| **JSON-LD**         | JavaScript Object Notation for Linked Data (structured data) |
| **Canonical URL**   | Preferred URL for duplicate/similar content                  |
| **Schema.org**      | Collaborative vocabulary for structured data markup          |

---

## Multi-Layer Glassmorphism Structure

- **Layer 0 (Ambient Glow)**: Background blur effect behind card (`blur-2xl`)
- **Layer 1 (Glow Effect)**: Purple/gold gradient glow behind the main panel
- **Layer 2 (Gradient Border)**: Frame using linear-gradient with gold/beige tones
- **Layer 3 (Main Glass Panel)**: Primary glass surface with backdrop blur
- **Layer 4 (Inner Glass)**: Inner gradient with `bg-gradient-to-br from-white/45 via-white/30 to-white/40`
- **Layer 5 (Radial Highlights)**: Subtle highlights at `ellipse at 30% 0%` and `ellipse at 70% 100%`
