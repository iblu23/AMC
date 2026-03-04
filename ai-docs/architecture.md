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

## Design System (Glassmorphism)

### Color Palette

| Token                  | Hex     | Usage                       |
| ---------------------- | ------- | --------------------------- |
| `--beige-richest-hex`  | #cea277 | Gold accent, highlights     |
| `--beige-cashmere-hex` | #f0e8ef | Light backgrounds           |
| `--beige-iris-hex`     | #ede8f5 | Secondary backgrounds       |
| `--dark-plum`          | #2d202c | Base text, dark backgrounds |

### Transparent Header Design

The platform uses a transparent header approach that adapts based on scroll state:

- **Scrolled state**: `bg-transparent backdrop-blur-none shadow-none border border-transparent`
- **Default state**: `bg-transparent backdrop-blur-none border border-transparent`
- Navigation items use: `rounded-full bg-transparent px-6 py-3 text-sm font-medium tracking-widest uppercase`
- Buttons use: `rounded-full bg-transparent px-8 py-4 border border-primary/20`

Components: `LandingHeader` (transparent, scroll-aware), `MedicalHeader` (silk layer effects)

### GlassPanel Multi-Layer Glassmorphism

GlassPanel component uses multi-layer glassmorphism:

- **Layer 0**: Ambient glow behind card (`blur-2xl`)
- **Layer 1**: Purple/gold glow effect
- **Layer 2**: Gradient border frame using `linear-gradient(135deg, rgba(255,255,255,0.5) 0%, rgba(255,255,255,0.15) 50%, rgba(206, 162, 119, 0.35) 100%)`
- **Layer 3**: Main glass panel with backdrop blur
- **Layer 4**: Inner glass with `bg-gradient-to-br from-white/45 via-white/30 to-white/40`
- **Layer 5**: Radial highlights (`ellipse at 30% 0%` and `ellipse at 70% 100%`)
- Optional texture overlay with SVG noise filter

### Animations

- **Scroll-triggered animations**: Components animate into view with refined timing using Framer Motion
- **Wave pattern animation**: Staggered entrance animation based on row/column position
- **Reduced motion support**: Use CSS `prefers-reduced-motion` and Framer Motion's `useReducedMotion`

### Components Following Glassmorphism

| Component        | File                                   | Key Features                                           |
| ---------------- | -------------------------------------- | ------------------------------------------------------ |
| StaffCarousel    | `src/components/StaffCarousel.tsx`     | Premium glass cards, wave animations, hover effects    |
| GlassPanel       | `src/components/shared/GlassPanel.tsx` | Gradient borders, radial highlights, scroll animations |
| HeroSection      | `src/components/Hero.tsx`              | Premium logo section, animated gradient                |
| Partners         | `src/components/Partners.tsx`          | Glassmorphism section design                           |
| Testimonials     | `src/components/Testimonials.tsx`      | Navigation, enhanced card styling                      |
| News             | `src/components/News.tsx`              | Premium glassmorphism design                           |
| FeaturedGallery  | `src/components/FeaturedGallery.tsx`   | Glassmorphism visual effects                           |
| Services         | `src/components/Services.tsx`          | Glassmorphism with scroll animations                   |
| ConsultationPage | `src/components/ConsultationPage.tsx`  | Premium glassmorphism effects                          |

## Performance Optimizations

### Image Optimization

- **Sharp-based optimization** (`src/app/api/optimize-image/route.ts`): On-the-fly image resizing and format conversion.
- **WebP/AVIF support**: Automatic modern format serving with JPEG fallback.
- **Responsive images**: `src/components/images/ResponsiveImage.tsx` and `ProgressiveImage.tsx` with lazy loading.
- **CDN integration**: Cloudflare R2 for media storage with edge caching.

### Caching Strategy

| Cache Type       | Policy                                                                   | Use Case           |
| ---------------- | ------------------------------------------------------------------------ | ------------------ |
| Immutable Assets | `public, max-age=31536000, immutable`                                    | Versioned JS/CSS   |
| Public SWR Long  | `public, max-age=86400, s-maxage=604800, stale-while-revalidate=2592000` | Static content     |
| Semi-Dynamic SWR | `public, max-age=300, s-maxage=3600, stale-while-revalidate=86400`       | API responses      |
| Private Short    | `private, max-age=30, stale-while-revalidate=120`                        | User-specific data |

Cache policies defined in `src/lib/cache/policies.ts`.

### Code Splitting & Lazy Loading

- **Deferred sections** (`src/components/DeferredHomeSections.tsx`): Below-fold content lazy loaded.
- **Heavy component dynamic imports**: 3D backgrounds, effect modules loaded on demand.
- **Web Workers**: Photo grid calculations offloaded to `src/workers/photoGridRows.worker.ts`.

### Performance Monitoring

- **Long Task Observer** (`src/lib/performance/longTaskObserver.ts`): Monitors main thread blocking.
- **Core Web Vitals**: Integrated with `@vercel/speed-insights`.
- **Analytics deferral**: Non-critical analytics scripts loaded after hydration.

## SEO Architecture

### Slug Management

- **Polish transliteration** (`src/lib/procedureSeo.ts`, `src/lib/staffSeo.ts`): Automatic character mapping (ą→a, ć→c, etc.).
- **Cross-entity uniqueness**: `src/app/api/admin/check-slug/route.ts` validates slugs across procedures, staff, services, news.
- **Locale-aware URLs**: Language-prefixed routes (`/pl/`, `/en/`, `/de/`) with German TLD support.

### Dynamic Sitemaps

- **Sitemap index** (`src/app/api/sitemap/index/route.ts`): XML index linking all sitemaps.
- **Entity sitemaps**: Separate sitemaps for procedures, staff, news, patient content.
- **Lastmod tracking**: Automatic update timestamps.

### Metadata Generation

- **OpenGraph support** (`src/lib/generatePageMetadata.ts`): Dynamic OG images, titles, descriptions.
- **JSON-LD structured data**: Schema.org Physician markup for staff profiles.
- **Canonical URLs**: Locale-aware canonical link generation.

## Constraints

- App Router only (no `/pages`).
- Luxury aesthetic + stable animations.
- Mandatory security headers + request tracking.
- GDPR/CCPA compliant cookie consent.
