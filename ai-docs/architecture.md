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

## Constraints

- App Router only (no `/pages`).
- Luxury aesthetic + stable animations.
- Mandatory security headers + request tracking.
