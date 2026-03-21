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
    - Real-time SEO scoring with 9 metrics
    - Polish character transliteration (ą→a, ć→c, ę→e, ł→l, ń→n, ó→o, ś→s, ź→z, ż→z)
    - Auto-generation of SEO fields from procedure content
    - Character limits: title (30-60), description (120-160), slug (max 75)
    - Keyword density analysis and readability scoring
- `src/lib/staffSeo.ts`: SEO utilities for staff profiles with Schema.org Physician support.
    - Mirrored procedure SEO for staff profiles
    - Schema.org Physician structured data generation
    - Slug availability checking
- `src/lib/seoSentinel.ts`: SEO Sentinel validation engine with profile-based scoring.
    - Profile definitions for procedures, staff, news, local-seo, patient-content
    - Weighted scoring system with publish gating
- `src/lib/seoQuality.ts`: SEO quality assurance utilities.
    - SimHash duplicate content detection
    - Canonical tag management
    - Indexation monitoring
- `src/lib/generatePageMetadata.ts`: Page metadata generation with OpenGraph.
- `src/lib/seoConfig.ts`: SEO configuration and site URL helpers.
- `src/lib/medicalSchema.ts`: Schema.org structured data builders (MedicalClinic, Physician, MedicalProcedure, FAQPage, Location-aware schemas).
- `src/lib/seoQuality.ts`: SEO quality assurance (SimHash duplicate detection, canonical management, indexation monitoring, content scoring).
- `src/lib/seoSentinel.ts`: SEO Sentinel validation engine with profile-based scoring for publish gating.
- `src/lib/queryClient.ts`: React Query client configuration.
- `src/lib/visitTracking.ts`: Visit analytics tracking.
- `src/lib/transliterate.ts`: Polish character transliteration (ą→a, ć→c, ę→e, ł→l, ń→n, ó→o, ś→s, ź→z, ż→z).

### Pricing & Currency

- `src/domains/pricing/`: Price management domain module
    - `types/index.ts` - Pricing types and interfaces
    - `validation/index.ts` - Price validation logic
    - `services/index.ts` - Price calculation and currency conversion
- `src/lib/currencyUtils.ts`: Currency formatting and conversion utilities
- `src/lib/priceFormatters.ts`: Price display formatting by currency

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

- `drizzle/` - Canonical executable Drizzle migrations and journal metadata.
- `db/migrations/README.md` - Migration governance, release gates, cutover, and rollback process.
- `db/migrations/rollbacks/` - Rollback SQL keyed by the latest Drizzle migration tag.
- `scripts/lint-migration-governance.ts` - Enforces migration naming, rollback presence, and no runtime DDL in app code.
- `scripts/rehearse-migration-rollback.ts` - Executes and verifies the latest rollback rehearsal against a target database.

- `scripts/add-procedure-seo-columns.sql`: Adds 11 SEO columns to procedures table (meta_title, meta_description, og_title, og_description, canonical_url, focus_keywords, schema_markup, seo_score, last_seo_check, slug, image_alt).
- `scripts/add-staff-seo-columns.sql`: Adds 12 SEO columns to staff table (includes slug field).
- `scripts/add-patient-content-table.sql`: Creates patient_content table with indexes.
- `scripts/add-location-tables.sql`: Creates location-based SEO tables (locations, content_locations, location_faqs, location_testimonials).
- `scripts/add-ai-content-queue.sql`: Creates AI content generation queue tables.
- `scripts/add-price-catalog-tables.sql`: Creates dedicated price catalog tables and backfills them from procedures plus legacy doctor overrides.
- `scripts/add-doctor-procedure-pricing.sql`: Creates doctor-specific procedure pricing overrides with `(staff_id, procedure_id)` uniqueness.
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

### International Patient Pages (Medical Tourism)

**Satellite Pages (Country-Specific Landing Pages):**

| Route                                   | File                                                                         | Target Market         |
| --------------------------------------- | ---------------------------------------------------------------------------- | --------------------- |
| `/plastic-surgery-usa-patients`         | `src/app/[locale]/(marketing)/plastic-surgery-usa-patients/page.tsx`         | American patients     |
| `/plastic-surgery-uk-patients`          | `src/app/[locale]/(marketing)/plastic-surgery-uk-patients/page.tsx`          | British patients      |
| `/plastic-surgery-germany-patients`     | `src/app/[locale]/(marketing)/plastic-surgery-germany-patients/page.tsx`     | German patients       |
| `/international-plastic-surgery-poland` | `src/app/[locale]/(marketing)/international-plastic-surgery-poland/page.tsx` | General international |

**Components (`src/components/international/`):**

| Component                      | File                               | Purpose                                 |
| ------------------------------ | ---------------------------------- | --------------------------------------- |
| `SatellitePageClient`          | `SatellitePageClient.tsx`          | Main client wrapper for satellite pages |
| `InternationalHero`            | `InternationalHero.tsx`            | Hero section with country targeting     |
| `WhyPolandSection`             | `WhyPolandSection.tsx`             | Value proposition for medical tourism   |
| `PricingComparison`            | `PricingComparison.tsx`            | Price comparison by country             |
| `PatientJourneySection`        | `PatientJourneySection.tsx`        | Step-by-step patient journey            |
| `AccommodationRecoverySection` | `AccommodationRecoverySection.tsx` | Stay and recovery information           |
| `InternationalFAQSection`      | `InternationalFAQSection.tsx`      | Country-specific FAQs                   |
| `PillarPageClient`             | `PillarPageClient.tsx`             | Wrapper for pillar content pages        |

**Data (`src/components/international/internationalData.ts`):**

- `CLINIC_INFO` - Clinic metadata (address, airports, languages, certifications)
- `PROCEDURES` - Procedure pricing and recovery info by currency (PLN, EUR, GBP, USD)
- `COUNTRY_CONFIG` - Country-specific configuration (US, UK, DE)
- `USA_FAQS`, `UK_FAQS`, `GERMANY_FAQS` - Country-specific FAQ content
- `RECOVERY_TIMELINE` - Standard recovery phases

## API Routes (`src/app/api/`)

### Location-Based SEO APIs

- `src/app/api/locations/route.ts` - Location CRUD (GET/POST)
- `src/app/api/locations/[slug]/route.ts` - Single location operations (GET/PUT/DELETE)
- `src/app/api/content-locations/route.ts` - Content-location mappings
- `src/app/api/ai/generate-location-content/route.ts` - AI content generation
- `src/app/api/sitemap/procedures/route.ts` - Updated to include location URLs

### Pricing & Currency APIs

- `src/app/api/procedures/price-list/route.ts` - Public procedure pricing list (PLN base data + formatted display)
- `src/app/api/exchange-rates/route.ts` - PLN base exchange rates for EUR/USD (public GET, admin PUT)
- `src/app/api/exchange-rates/settings/route.ts` - Margin/rounding settings for commercial FX display (GET, admin PUT)
- `src/app/api/user/preferences/currency/route.ts` - User/visitor preferred display currency endpoint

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

### Pricing Tables

- `price_catalog_entries` - Dedicated default pricing records for procedures
    - Fields: `procedure_id`, `base_price_pln`, `currency`, `is_active`, `valid_from`, `valid_until`
- `price_catalog_doctor_overrides` - Doctor-specific pricing overrides
    - Fields: `doctor_id`, `procedure_id`, `override_price_pln`, `notes`, `created_at`, `updated_at`
    - Unique constraint on `(doctor_id, procedure_id)`
- `doctor_procedure_prices` - Legacy mirrored override table (backward compatibility)
- `exchange_rates` - Currency exchange rates with PLN as base
    - Fields: `currency_code`, `rate`, `updated_at`
- `exchange_rate_settings` - Commercial FX display settings
    - Fields: `currency_code`, `margin_percentage`, `rounding_precision`, `updated_at`

### Patient Content Tables

- `patient_content` - Patient-facing content (guides, preparation, FAQ, resources)
    - Fields: `content_type` (guide, preparation, faq, resource), `category`, `icon_name`, `file_url`, `download_count`, `seo_score`, `is_published`, `published_at`, `order_index`
    - Supports multi-language translations via `content_translations` table
- `content_translations` - Multi-language content storage

### SEO-Enhanced Tables

- `procedures` - Extended with 11 SEO columns:
    - `meta_title`, `meta_description`, `og_title`, `og_description`, `canonical_url`
    - `focus_keywords`, `schema_markup`, `image_alt`, `slug`
    - `seo_score`, `last_seo_check`
- `staff` - Extended with 12 SEO columns (includes slug field for physician profiles)

## Admin Routes (`src/app/[locale]/(admin)/`)

- Login and Dashboard.
- News Editor with Block Editor (`admin/news/create/`).
    - Block-based editor with drag-and-drop (@dnd-kit)
    - 12 block types: paragraph, heading, image, quote, list, orderedList, table, divider, callout, code, html, poll
    - Undo/redo, inline formatting, HTML conversion
- Patient Content Manager (`admin/dashboard/patient-content`).
    - List view with search and filter
    - Drag-and-drop reordering
    - Translation management via TranslationTabs
    - AI form filling support
- SEO Configuration for Procedures and Staff.
    - ProcedureSeoFields component with real-time scoring
    - StaffSeoFields component with Schema.org Physician support
    - Slug availability checking
    - Visual score meter with color-coded metrics

### Admin Components (`src/components/admin/`)

**New/Enhanced Components:**

| Component                   | Purpose                                                   |
| --------------------------- | --------------------------------------------------------- |
| `ProcedureSeoFields.tsx`    | SEO management for procedures with Polish transliteration |
| `StaffSeoFields.tsx`        | SEO management for staff with Physician schema            |
| `PatientContentManager.tsx` | Content management for patient guides and resources       |
| `NewsBlockEditor/`          | Block-based news editor directory                         |
| `AIFormFillButton.tsx`      | AI-powered form auto-fill                                 |

## Unit/Integration Tests

- `tests/`: E2E. `src/components/__tests__/`: UI unit tests.
