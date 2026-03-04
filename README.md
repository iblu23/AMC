# AMC-VISION - Luxury Medical Platform

Production Next.js 15 platform for Art Medical Center — a luxury medical website with admin dashboard and comprehensive API.

## Overview

AMC-VISION is a production-grade luxury medical platform built with modern web technologies. It features a marketing site with premium 3D visuals, a comprehensive admin dashboard, and a full-featured API for booking management, payments, and content administration.

## Tech Stack

| Category    | Technology                      | Version          |
| ----------- | ------------------------------- | ---------------- |
| Framework   | Next.js (App Router)            | 15.5.4           |
| Runtime     | React                           | 19.2.4           |
| Language    | TypeScript (strict)             | 5.9.3            |
| Styling     | TailwindCSS                     | 3.4.19           |
| Database    | PostgreSQL (Neon) + Drizzle ORM | 0.45.1           |
| i18n        | next-intl                       | 4.8.3            |
| 3D Graphics | Three.js + R3F + Drei           | 0.170.0          |
| Animation   | Framer Motion                   | 12.29.2          |
| State       | React Query + Zustand           | 5.90.20 / 5.0.11 |
| Testing     | Vitest + Playwright             | 4.0.18 / 1.58.2  |
| Payments    | Stripe                          | 16.12.0          |

## Features

### Marketing Site

- **12+ Content Sections**: Hero, FeaturedProcedures, News, Testimonials, Gallery, Contact, About, Services, Staff, Pricing, ForPatients, Partners
- **3D Visuals**: Premium WebGL backgrounds, particle effects, interactive 3D components
- **Theme System**: Customizable themes with Safari-safe color formats
- **Performance**: Dynamic loading, optimized images (AVIF/WebP), lazy-loaded components

### Admin Dashboard

- **20+ Management Modules**: Bookings, Staff, Procedures, Patients, Testimonials, News, Gallery, Chatbot, Translations, Fonts, Services, Section Backgrounds, Patient Content, SEO Configuration, Price Management, and more
- **Real-time Updates**: Live booking status, availability management
- **Content Management**: Full CRUD operations with rich text editing and block editor
- **SEO Management**: Per-entity SEO scoring, auto-generation, and metadata editing
- **Analytics**: Performance insights and user tracking

### API

- **100+ Endpoints** across 25+ domains
- RESTful design with consistent envelope format: `{ success, data?, error? }`
- Full authentication and authorization
- Request ID propagation for debugging
- Image optimization endpoint with Sharp
- Dynamic sitemap generation for SEO
- Cookie consent management (GDPR/CCPA)

### Booking System

- Complete booking flow: service selection → datetime → details → payment → confirmation
- Real-time availability checking
- Staff assignment and calendar integration
- Automated email/SMS notifications

### Payment Integration

- Stripe integration with payment intents
- Payment confirmation and refund processing
- Secure payment flow with 3D Secure support

### Internationalization

- Full i18n support for 3 locales: `pl`, `en`, `de`
- Translatable content across all sections
- Locale-aware routing and content delivery

## Architecture Overview

```
src/
├── app/
│   ├── [locale]/
│   │   ├── (marketing)/     # Public pages
│   │   └── (admin)/         # Admin pages
│   ├── api/                 # 100+ route handlers
│   └── components/          # App-level components (AnalyticsTracker)
├── components/
│   ├── marketing/           # Public-facing components
│   ├── admin/               # Admin dashboard components
│   ├── 3d/                  # Three.js/R3F components
│   ├── effects/             # Visual effects
│   ├── images/              # Image optimization components
│   ├── booking/             # Booking flow components
│   └── shared/              # Reusable UI components
├── domains/                 # Domain modules
│   ├── auth/                # Authentication
│   ├── booking/             # Booking logic
│   ├── payments/            # Payment processing
│   └── procedures/          # Procedure management
├── server/
│   ├── controllers/         # Request handlers
│   ├── services/            # Business logic
│   ├── repositories/        # Data access
│   └── validators/          # Input validation
├── lib/                     # Utilities
│   ├── cache/               # Caching policies
│   ├── performance/         # Performance monitoring
│   ├── analytics/           # Analytics utilities
│   └── cookies/             # Cookie management
├── workers/                 # Web workers
├── db/
│   ├── schema.ts            # Drizzle schema
│   └── drizzle.ts           # Database client
└── data/                    # Static data (themes, etc.)
```

## Getting Started

### Prerequisites

- Node.js 18+ (LTS recommended)
- PostgreSQL database (Neon recommended)
- npm or pnpm

### Installation

1. **Install dependencies:**

    ```bash
    npm install
    ```

2. **Create environment file:**

    ```bash
    cp .env.example .env.local
    ```

3. **Configure environment variables** (see below)

4. **Start development server:**

    ```bash
    npm run dev
    ```

5. **Open in browser:**
    ```
    http://localhost:3000
    ```

## Environment Variables

See `.env.example` for the complete list. Common required keys:

| Variable                        | Description                  |
| ------------------------------- | ---------------------------- |
| `DATABASE_URL`                  | PostgreSQL connection string |
| `NEXT_PUBLIC_SITE_URL`          | Public site URL              |
| `NEXT_PUBLIC_GA_MEASUREMENT_ID` | Google Analytics 4 ID        |
| `NEXT_PUBLIC_POSTHOG_KEY`       | PostHog project API key      |
| `NEXT_PUBLIC_HOTJAR_SITE_ID`    | Hotjar site ID               |
| `NEXT_PUBLIC_MIXPANEL_TOKEN`    | Mixpanel project token       |
| `HCAPTCHA_SECRET_KEY`           | hCaptcha secret              |
| `NEXT_PUBLIC_HCAPTCHA_SITE_KEY` | hCaptcha site key            |
| `R2_*`                          | Cloudflare R2 storage keys   |
| `STRIPE_SECRET_KEY`             | Stripe API secret            |
| `STRIPE_WEBHOOK_SECRET`         | Stripe webhook secret        |

## Scripts

### Development

```bash
npm run dev              # Start Next.js dev server
npm run dev:debug        # Dev server with debug mode
```

### Build & Production

```bash
npm run build            # Production build
npm run start            # Start production server
npm run build:analyze    # Build with bundle analyzer
```

### Quality Assurance

```bash
npm run typecheck        # TypeScript type checking
npm run lint             # ESLint checks
npm run format           # Prettier formatting
npm run format:check     # Check formatting
```

### Testing

```bash
npm run test             # Vitest unit tests
npm run test:watch       # Vitest watch mode
npm run test:coverage    # Vitest with coverage
npm run test:e2e         # Playwright E2E tests
```

### Database

```bash
npm run db:generate      # Generate Drizzle migrations
npm run db:push          # Push schema to database
npm run db:migrate       # Run migrations
npm run db:studio        # Open Drizzle Studio
npm run db:check         # Check migration status
```

### AI Rules

```bash
npm run rules:sync       # Sync AI rules across files
npm run rules:check      # Check rules consistency
```

## Project Structure

### Marketing Pages (`src/app/[locale]/(marketing)`)

- Home page with hero and featured content
- Procedure listings and details
- Staff profiles
- News and blog
- Contact and booking
- About and services

### Admin Pages (`src/app/[locale]/(admin)`)

- Dashboard with analytics
- Booking management
- Staff and procedure administration
- Patient records
- Content management (news, testimonials, gallery)
- System configuration

### API Routes (`src/app/api`)

- Authentication (`/api/auth/*`)
- Bookings (`/api/bookings/*`)
- Staff (`/api/staff/*`)
- Procedures (`/api/procedures/*`)
- Payments (`/api/payments/*`)
- Patients (`/api/patients/*`)
- And 15+ more domains...

## Performance

- **Lighthouse Score**: Target ≥ 90
- **Load Time**: Target < 2s
- **Marketing Shell**: Dynamic loading for non-critical widgets
- **3D Background**: Client-side loading with fallback
- **Images**: Modern formats (AVIF, WebP) with Next.js optimization
- **Caching**: Immutable static assets, optimized media delivery
- **Upload Pipeline**: Cloudflare R2 storage with automatic transcoding

## Contributing

### Code Standards

- TypeScript strict mode — no `any` types
- Small, focused components (< 300 lines)
- Reusable hooks and services
- Descriptive naming conventions
- Proper error handling — no silent failures
- No `console.log` in production code
- No TODOs or partial implementations

### Testing Requirements

- Unit tests for utilities and services
- Integration tests for API routes
- E2E tests for critical user flows
- All tests must pass before merge

### PR Process

1. Create feature branch from `main`
2. Make minimal, focused changes
3. Run `npm run typecheck && npm run lint && npm run build`
4. Add/update tests as needed
5. Submit PR with clear description

### AI Rules Compliance

- Follow `.github/copilot-instructions.md` as canonical source
- Run `npm run rules:check` to verify consistency
- Consult `ai-docs/` before making architectural changes

## License

Proprietary — All rights reserved. This is a private project for Art Medical Center.

---

**Maintained by the AMC development team.** For questions, contact the development team directly.
