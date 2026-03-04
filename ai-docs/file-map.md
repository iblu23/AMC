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

- `src/lib/procedureSeo.ts`: SEO utilities for procedures with Polish transliteration and scoring.
- `src/lib/staffSeo.ts`: SEO utilities for staff profiles with Schema.org Physician support.
- `src/lib/generatePageMetadata.ts`: Page metadata generation with OpenGraph.
- `src/lib/seoConfig.ts`: SEO configuration and site URL helpers.
- `src/lib/medicalSchema.ts`: Schema.org structured data builders (MedicalClinic, Physician, MedicalProcedure, FAQPage, Location-aware schemas).
- `src/lib/seoQuality.ts`: SEO quality assurance (SimHash duplicate detection, canonical management, indexation monitoring, content scoring).
- `src/lib/seoSentinel.ts`: SEO Sentinel validation engine with profile-based scoring for publish gating.
- `src/lib/queryClient.ts`: React Query client configuration.
- `src/lib/visitTracking.ts`: Visit analytics tracking.
- `src/lib/transliterate.ts`: Polish character transliteration (ą→a, ć→c, ę→e, ł→l, ń→n, ó→o, ś→s, ź→z, ż→z).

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

## Configuration Files (`src/config/`)

- `src/config/fonts.ts`: Custom font configuration and settings.
- `src/config/seoSentinelProfiles.ts`: SEO Sentinel profile definitions (weights and thresholds for procedures, staff, news, local-seo, patient-content).

## Database Migration Scripts

- `scripts/add-procedure-seo-columns.sql`: Adds 11 SEO columns to procedures table (meta_title, meta_description, og_title, og_description, canonical_url, focus_keywords, schema_markup, seo_score, last_seo_check, slug, image_alt).
- `scripts/add-staff-seo-columns.sql`: Adds 12 SEO columns to staff table (includes slug field).
- `scripts/add-patient-content-table.sql`: Creates patient_content table with indexes.
- `scripts/add-location-tables.sql`: Creates location-based SEO tables (locations, content_locations, location_faqs, location_testimonials).
- `scripts/add-ai-content-queue.sql`: Creates AI content generation queue tables.
- `scripts/validate-drizzle-migration.ts`: Validates Drizzle schema against database.
- `scripts/fix-procedure-deletion.js`: Fixes procedure deletion cascading issues.
- `scripts/migrate-media-to-blob.js`: Migrates media storage to blob format.
- `scripts/export-seed-data.js`: Exports seed data for development.
- `scripts/sync-znany-lekarz.js`: Syncs data with Znany Lekarz platform.

## Web Workers (`src/workers/`)

- `src/workers/photoGridRows.worker.ts`: Web Worker for photo grid layout calculations.

## App-Level Components (`src/app/components/`)

- `src/app/components/AnalyticsTracker.tsx`: Analytics tracking component.

## Marketing Routes (`src/app/[locale]/(marketing)/`)

The marketing route group contains all public-facing pages with the glassmorphism design system.

### File Structure

```
src/app/[locale]/(marketing)/
├── layout.tsx              # Marketing shell with transparent header
├── page.tsx               # Home page with dynamic imports
├── _shell.tsx             # Footer and shell wrapper
├── @modal/                # Parallel route for modals
│   └── (.)zabiegi/
│       └── [slug]/
│           └── page.tsx   # Procedure modal
├── zabiegi/               # Procedures
│   ├── page.tsx
│   └── [slug]/
│       ├── page.tsx
│       └── [location]/    # Location-based SEO pages
│           └── page.tsx
├── zespol/                # Team/Staff
│   ├── page.tsx
│   └── [slug]/
├── aktualnosci/           # News
│   ├── page.tsx
│   └── [slug]/
├── dla-pacjentow/         # Patient info
│   ├── page.tsx
│   └── [slug]/
├── cennik/                # Pricing
│   └── page.tsx
├── galeria/               # Gallery
│   └── page.tsx
├── kontakt/               # Contact
│   └── page.tsx
└── rezerwacja/            # Booking flow
    └── page.tsx
```

### Marketing Page Implementation

```tsx
// src/app/[locale]/(marketing)/page.tsx
import type { Metadata } from 'next';
import dynamic from 'next/dynamic';
import Hero from '@/components/Hero';
import DeferredHomeSections from '@/components/DeferredHomeSections';

// Dynamic imports for code splitting
const AboutSection = dynamic(() => import('@/components/AboutSection'));
const FeaturedGallery = dynamic(() => import('@/components/FeaturedGallery'));
const Partners = dynamic(() => import('@/components/Partners'));

export async function generateMetadata({ params }): Promise<Metadata> {
    const { locale } = await params;
    return generatePageMetadata({
        /* ... */
    });
}

export default function HomePage() {
    return (
        <>
            <Hero /> {/* Static - critical */}
            <FeaturedGallery /> {/* Dynamic - SSR */}
            <AboutSection /> {/* Dynamic - SSR */}
            <DeferredHomeSections /> {/* Client deferred */}
            <Partners /> {/* Dynamic - SSR */}
        </>
    );
}
```

### Marketing Layout Structure

```tsx
// src/app/[locale]/(marketing)/layout.tsx
export default async function MarketingLayout({
    children,
    modal, // Parallel route slot
}: {
    children: React.ReactNode;
    modal: React.ReactNode;
}) {
    return (
        <div className="min-h-screen bg-transparent">
            <SafePremiumBackground />
            <LandingHeader />
            <main id="main-content">
                <PageTransitionOrchestrator>{children}</PageTransitionOrchestrator>
            </main>
            {modal} {/* Modal parallel route */}
            <MarketingShell year={currentYear} />
        </div>
    );
}
```

### Key Marketing Components

| Component                  | File                                                   | Type   | Purpose                          |
| -------------------------- | ------------------------------------------------------ | ------ | -------------------------------- |
| LandingHeader              | `src/components/LandingHeader.tsx`                     | Client | Transparent scroll-aware header  |
| SafePremiumBackground      | `src/components/SafePremiumBackground.tsx`             | Client | 3D background with fallback      |
| Hero                       | `src/components/Hero.tsx`                              | Client | Hero section with animations     |
| Partners                   | `src/components/Partners.tsx`                          | Client | Partner logos with glassmorphism |
| DeferredHomeSections       | `src/components/DeferredHomeSections.tsx`              | Client | Below-fold lazy loader           |
| PageTransitionOrchestrator | `src/components/motion/PageTransitionOrchestrator.tsx` | Client | Page transition animations       |

### Location-Based Pages

- `src/app/[locale]/(marketing)/zabiegi/[slug]/[location]/page.tsx` - Procedure-location intersection pages
    - Dynamic landing pages for procedure + location combinations
    - Full Schema.org markup with speakable properties
    - AI-generated location-specific content
    - Voice search optimized

## API Routes (`src/app/api/`)

### Location-Based SEO APIs

- `src/app/api/locations/route.ts` - Location CRUD (GET/POST)
- `src/app/api/locations/[slug]/route.ts` - Single location operations (GET/PUT/DELETE)
- `src/app/api/content-locations/route.ts` - Content-location mappings
- `src/app/api/ai/generate-location-content/route.ts` - AI content generation
- `src/app/api/sitemap/procedures/route.ts` - Updated to include location URLs

## Database Schema (`src/db/schema.ts`)

### Location-Based Tables

- `locations` - Geographic entities with SEO metadata
- `content_locations` - Content-location junction table
- `location_faqs` - Location-specific FAQ content
- `location_testimonials` - Regional patient testimonials
- `ai_content_queue` - AI generation job queue
- `indexation_status` - Google index monitoring
- `duplicate_content_groups` - Duplicate detection storage

**Enums Added:**

- `location_type_enum` - city, region, country, metro_area, district
- `content_entity_type_enum` - procedure, staff, news, patient_content, service
- `ai_content_status_enum` - pending, generating, review_required, approved, published, rejected

## Admin Routes (`src/app/[locale]/(admin)/`)

- Login and Dashboard.
- News Editor with Block Editor (`admin/news/create/`).
- Patient Content Manager (`admin/dashboard/`).
- SEO Configuration for Procedures and Staff.

## Unit/Integration Tests

- `tests/`: E2E. `src/components/__tests__/`: UI unit tests.
