# File Map

# File Map & Purpose

- `/core`: Registry, Executor, Orchestration (The Brain).
- `/intelligence`: UX_Polish, SEO_Engine, CRO_System (The Value).
- `/infrastructure`: Performance, Security, Deployment (The Shield).
- `/lib`: Persistent Memory, Logging (The Memory).

## Core Structure

- `src/app/`: App Router (Pages, Layouts, API — 186 route handlers).
    - `src/app/[locale]/(marketing|admin)`: Locale-scoped marketing & admin pages.
    - `src/app/(country-markets)/`: International SEO satellite pages (procedure/country landing pages).
    - `src/app/api/`: All API route handlers.
    - `src/app/providers/`: React providers (Query, Theme, Locale, etc.).
    - `src/app/sitemap*.xml/`, `src/app/robots.ts`: Dynamic SEO files.
- `src/components/`: UI (admin, booking, 3d, effects, icons, images, international, landing, loading, medical-travel, motion, performance, shared, cookies, documents, privacy, terms, ui, OurCenter, Services).
- `src/features/`: Feature modules (agent-platform, auth, booking, content, medical-travel, medieval-travel, news, price-management, procedures, seo).
- `src/server/`: Backend (controllers, services, repositories, validators, security, integrations, utils).
- `src/server/services/agent-platform/`: Multi-agent environment catalog, orchestration runtime, and memory store.
- `src/db/`: Drizzle schema and connection.
- `src/lib/`: Core utilities (SEO, cache, performance, pricing, security, analytics, cookies, sanitization).
- `src/ai/`: AI utilities and integrations.
- `src/hooks/`: React hooks (35+ custom hooks).
- `src/contexts/`: React contexts (CookieConsent, FontSettings, LoadingOverlay, Locale, ThemeConfig).
- `src/stores/`: Zustand stores (financialStore, medicalTravelWizardStore, visualStylesStore).
- `src/services/`: Client-side API service layers (adminApi, galleryApi).
- `src/middleware/`: Middleware modules (rateLimiting).
- `src/utils/`: General utilities.
- `src/config/`: Configuration files (fonts, seoSentinelProfiles).
- `src/constants/`: Application constants.
- `src/data/`: Static data (themePresets).
- `src/fonts/`: Custom font files.
- `src/i18n/`: Internationalization configuration.
- `src/motion/`: Animation/motion utilities.
- `src/styles/`: CSS styles.
- `src/types/`: Global type definitions.
- `src/workers/`: Web Workers.
- `public/`: Static assets.
- `tests/`: Playwright E2E tests.
- `scripts/`: Database migrations, utilities, security audits.
- `drizzle/`: Canonical Drizzle migration files and journal.

## Key Files

- `src/app/layout.tsx`: Root layout.
- `src/app/[locale]/layout.tsx`: Locale-specific layout.
- `next.config.ts`: Build and security config (includes Sentry wrapping).
- `src/db/schema.ts` & `drizzle.config.ts`: Database definition.
- `lib/logger.ts`, `lib/withErrorHandling.ts`: API helpers.
- `src/middleware/rateLimiting.ts`: Sliding-window rate limiting middleware.
- `src/lib/sanitizeSensitiveData.ts`: PII redaction for logs.
- `src/lib/safeErrorLog.ts`: Safe error logging with allowlisted fields.
- `src/lib/safeLogContext.ts`: Safe metadata allowlisting for GDPR/medical paths.
- `src/server/security/waf.ts`: Web Application Firewall.
- `src/server/validators/security.ts`: Centralized security validators (prompt injection, XSS, HTML sanitization).

## AI Platform

- `src/app/api/ai/agents/route.ts`: Admin-only multi-agent snapshot and orchestration endpoint.
- `src/components/admin/AgentPlatformManager.tsx`: Admin dashboard task submission and run-history UI for the agent platform.
- `ai-docs/agent-platform.md`: Connector inventory, runtime guarantees, and startup env requirements.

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
- `src/lib/queryClient.ts`: React Query client configuration.
- `src/lib/visitTracking.ts`: Visit analytics tracking.
- `src/lib/transliterate.ts`: Polish character transliteration (ą→a, ć→c, ę→e, ł→l, ń→n, ó→o, ś→s, ź→z, ż→z).
- `src/lib/jsonLd.ts`: JSON-LD structured data helpers.
- `src/lib/schemaMarkup.ts`: Schema.org markup utilities.
- `src/lib/adminSeoSchema.ts`: Admin SEO schema definitions.
- `src/lib/localSeoOg.ts`: Local SEO OpenGraph helpers.
- `src/lib/geoAuthority.ts`: Geographic authority scoring.
- `src/lib/internationalMarkets.ts`: International market configuration.
- `src/lib/navigationOverlay.ts`: Navigation overlay utilities.
- `src/lib/objectSerialization.ts`: Safe object serialization.
- `src/lib/crossBrowserCompat.ts`: Cross-browser compatibility helpers.
- `src/lib/customFonts.ts`: Custom font loading utilities.
- `src/lib/webauthnClient.ts`: WebAuthn client-side helpers.
- `src/lib/i18n-compat.ts`: i18n compatibility layer.
- `src/lib/procedureCategoryVisuals.ts`: Procedure category visual mappings.

### Pricing & Currency

- `src/domains/price-management/`: Price management domain module
    - `types/index.ts` - Pricing types and interfaces
    - `validation/index.ts` - Price validation logic
- `src/lib/pricing/displayPrice.ts`: Price display formatting with currency support.
- `src/lib/pricing/unifiedProcedureGrouping.ts`: Procedure grouping logic for price lists.
- `src/lib/currency.ts`: Currency utilities.

### Unified Price List (`src/components/pricing/`)

> See `ai-docs/pricing-system.md` for comprehensive documentation.

| Category                | Files                                                                                                       |
| ----------------------- | ----------------------------------------------------------------------------------------------------------- |
| **Main container**      | `UnifiedPriceList.tsx` (1144 LOC), `UnifiedPriceListServerWrapper.tsx`, `UnifiedPriceListClientIsland.tsx`  |
| **Central export**      | `pricing/index.ts` (104 exports)                                                                            |
| **Header & controls**   | `PricingHeaderPanel.tsx`, `PriceListInteractivePanel.tsx`, `ProcedureSearchBar.tsx`, `CurrencySelector.tsx` |
| **Category navigation** | `CategoryList.tsx`, `CategoryCardHeader.tsx`, `categoryGrouping.ts`, `categoryMetadata.ts`                  |
| **Doctor display**      | `DoctorSelectionCards.tsx`, `DoctorFilter.tsx`, `doctorDisplayOrdering.ts`                                  |
| **Scope badges**        | `priceScopeHeuristics.ts`, `ScopeBadge.tsx`                                                                 |
| **Filter state**        | `priceListFilters.tsx`, `FilterSummary.tsx`                                                                 |
| **Views**               | `ListView.tsx`, `PriceOverview.tsx`, `ViewToggle.tsx`                                                       |
| **Comparison**          | `PhysicianComparison.tsx`                                                                                   |
| **Display**             | `PriceTag.tsx`, `InfoTooltip.tsx`, `priceTypography.ts`                                                     |
| **Design tokens**       | `tokens.ts`                                                                                                 |
| **Decision helper**     | `DecisionHelper.tsx`, `decisionHelperConfig.ts`                                                             |
| **View model**          | `priceListViewModel.ts`                                                                                     |
| **Intro**               | `PriceListIntroSection.tsx`                                                                                 |
| **Footnotes**           | `PriceListFootnotes.tsx`                                                                                    |
| **Skeletons**           | `PriceListHydrationSkeleton.tsx`, `PriceListSkeletonShell.tsx`                                              |

### Price List Hooks (`src/hooks/`)

| Hook                           | Purpose                     |
| ------------------------------ | --------------------------- |
| `usePriceListSSE.ts`           | SSE live updates            |
| `usePersistedExpandedKeys.ts`  | Session storage persistence |
| `usePriceListServerData.ts`    | Server data hydration       |
| `usePersistedPriceListView.ts` | View preference             |
| `usePricelistAnimations.ts`    | Animation config            |

### Price List Server Services (`src/server/services/`)

| Service                           | Purpose                     |
| --------------------------------- | --------------------------- |
| `priceManagementService.ts`       | Admin CRUD                  |
| `proceduresService.ts`            | Procedure management        |
| `procedureDoctorPricesService.ts` | Doctor pricing              |
| `priceListOrchestratorService.ts` | Tiered caching (TIER 1/2/3) |
| `priceListLegacyFetcher.ts`       | Legacy API                  |
| `priceAuditService.ts`            | Audit logging               |

### Price List Stores (`src/stores/`)

| Store                           | Purpose          |
| ------------------------------- | ---------------- |
| `cennikFiltersStore.ts`         | Filter state     |
| `cennikViewPreferencesStore.ts` | View preferences |
| `cennikLiveStore.ts`            | Live SSE state   |
| `cennikUiStore.ts`              | UI state         |

### Price List API Routes

| Endpoint                             | Purpose          |
| ------------------------------------ | ---------------- |
| `/api/procedures/price-list`         | Price list data  |
| `/api/procedures/doctors`            | Pricing doctors  |
| `/api/procedures/price-list/updates` | SSE live updates |
| `/api/price-management/*`            | Admin CRUD       |
| `/api/exchange-rates/*`              | NBP rates        |

### Price List Module Docs

| File                                                           | Purpose                   |
| -------------------------------------------------------------- | ------------------------- |
| `src/components/pricing/CATEGORY_UX_LOGIC.md`                  | Category navigation UX    |
| `src/components/pricing/DESIGN_SYSTEM.md`                      | Design tokens             |
| `src/components/pricing/PRICE_DISPLAY_GUIDE.md`                | Price display rules       |
| `src/components/pricing/UNIFIED_PRICELIST_FRONTEND_CONTENT.md` | Content contract          |
| `src/components/pricing/TEST_PLAN.md`                          | Test plan                 |
| `ai-docs/pricing-system.md`                                    | Comprehensive system docs |

### Performance & Caching

- `src/lib/cache/policies.ts`: Cache-Control policy constants and helper.
- `src/lib/cache/invalidation.ts`: Cache invalidation strategies.
- `src/lib/performance/`: 25 performance modules (~5,700 LOC):
    - `PerformanceOrchestrator.ts`: Central performance coordination.
    - `PerformanceContext.tsx`: React context for performance state.
    - `longTaskObserver.ts`: Long task monitoring.
    - `interactionMonitor.ts`: INP and interaction latency tracking.
    - `memoryIntelligence.ts`: Device memory-based quality adaptation.
    - `sessionModel.ts`: Per-session quality tracking.
    - `telemetry.ts`: Performance metric collection.
    - `ssrAdaptation.ts`: SSR optimization.
    - `hydrationStrategy.tsx`: Progressive hydration control.
    - `adaptiveAssetLoader.ts`: Quality-aware asset loading.
    - `idleLoad.ts`: requestIdleCallback deferred loading.
    - `taskScheduler.ts`: Task priority scheduling.
    - `edgeDetection.ts`: Edge/device detection.
    - `browserCompatibility.ts`: Browser compat checks.
    - `businessMetrics.ts`: Business-level performance metrics.
    - `chaosEngineering.ts`: Performance chaos testing.
    - `delightLayer.ts`: Premium experience enhancements.
    - `microFrontendIsolation.ts`: Resource isolation.
    - `perceivedPerformance.ts`: Perceived load speed optimization.
    - Hooks: `usePerformanceOrchestrator.ts`, `useInteractionMonitor.ts`, `useTaskScheduler.ts`.

### Security

- `src/lib/security/html.ts`: Server-side HTML sanitization.
- `src/lib/sanitizeSensitiveData.ts`: PII pattern redaction (email, phone, IP, SSN/PESEL, IBAN, payment card).
- `src/lib/safeErrorLog.ts`: Allowlisted error detail logging.
- `src/lib/safeLogContext.ts`: Safe metadata allowlisting for GDPR/medical paths.
- `src/lib/safeJson.ts`: Safe JSON parsing.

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

## Server Layer (`src/server/`)

### Controllers (`src/server/controllers/`)

- `auth.ts`, `booking.ts`, `news.ts`, `patient.ts`, `procedures.ts`, `services.ts`, `staff.ts`
- `currencyPreference.ts`, `exchangeRates.ts`, `exchangeRateSettings.ts`, `procedureDoctorPrices.ts`

### Services (`src/server/services/`)

- `authService.ts`, `bookingService.ts`, `newsService.ts`, `patientService.ts`, `proceduresService.ts`
- `servicesService.ts`, `staffService.ts`, `staffPublicService.ts`
- `contactMessagesService.ts`, `currencyPreferencesService.ts`
- `exchangeRateService.ts`, `exchangeRateSettingsService.ts`, `exchangeRatesService.ts`
- `priceManagementService.ts`, `priceAuditService.ts`, `procedureDoctorPricesService.ts`
- `procedurePricingSyncService.ts`, `triangleSyncService.ts`
- `localSeoGenerationService.ts`, `locationAiContentService.ts`, `locationIntersectionService.ts`
- `translationIntegrityService.ts`, `imageUploadProcessing.ts`
- `auth/core/`: `tokens.ts`, `session.ts`, `passwords.ts`, `webauthn.ts`, `emailVerification.ts`, `adapters.ts`, `legacy.ts`
- `chatbot/`: Chatbot service modules

### Repositories (`src/server/repositories/`)

- `booking.repository.ts`, `bookingRepository.ts`, `news.repository.ts`, `patient.repository.ts`
- `procedures.repository.ts`, `services.repository.ts`, `staff.repository.ts`, `user.repository.ts`
- `priceCatalog.repository.ts`, `procedureDoctorPrices.repository.ts`
- `currencyPreferences.repository.ts`, `exchangeRates.repository.ts`, `exchangeRateSettings.repository.ts`
- `contactMessages.repository.ts`, `authSecurity.repository.ts`, `authWebauthn.repository.ts`
- `crudFactory.ts`: Generic CRUD repository factory.
- `reorderableEntity.ts`: Reorderable entity mixin.

### Validators (`src/server/validators/`)

- `auth.ts`, `booking.ts`, `news.ts`, `patient.ts`, `procedures.ts`, `services.ts`, `staff.ts`
- `security.ts`: Centralized security validators (prompt injection, XSS, HTML sanitization, date/time schemas).
- `currencyPreference.ts`, `exchangeRates.ts`, `exchangeRateSettings.ts`
- `procedureDoctorPrices.ts`, `contactMessages.ts`

### Security (`src/server/security/`)

- `waf.ts`, `passwordPolicy.ts`, `auditSanitizer.ts`, `totp.ts`
- `passwordHasher.ts`, `encryption.ts`, `emailValidation.ts`, `captcha.ts`
- `jwtSecret.ts`, `authEnv.ts`, `startupConfigValidation.ts`
- `securityEventAggregator.ts`: Security event aggregation and reporting.

### Integrations (`src/server/integrations/`)

- `google-maps/`: Google Maps integration for location services.

### Utils (`src/server/utils/`)

- `rateLimit.ts`: Rate limiting utilities (sliding window).
- `validationResponses.ts`: Consistent validation error response formatting.
- `withLogging.ts`: Request logging wrapper.

## Feature Modules (`src/features/`)

| Feature          | Path                             | Contents                                     |
| ---------------- | -------------------------------- | -------------------------------------------- |
| agent-platform   | `src/features/agent-platform/`   | types, validation                            |
| auth             | `src/features/auth/`             | types, validation, services, api, components |
| booking          | `src/features/booking/`          | types, validation, services, api, components |
| content          | `src/features/content/`          | types, validation, services                  |
| medical-travel   | `src/features/medical-travel/`   | types, validation, services                  |
| medieval-travel  | `src/features/medieval-travel/`  | types, validation, services                  |
| news             | `src/features/news/`             | types, validation, seo-utils                 |
| price-management | `src/features/price-management/` | types, validation                            |
| procedures       | `src/features/procedures/`       | types, validation, services, api, components |
| seo              | `src/features/seo/`              | types, validation, services                  |

## State Management

### Zustand Stores (`src/stores/`)

- `financialStore.ts`: Financial/pricing display state.
- `medicalTravelWizardStore.ts`: Medical travel wizard state machine.
- `visualStylesStore.ts`: Visual style preferences.

### React Contexts (`src/contexts/`)

- `CookieConsentContext.tsx`: GDPR cookie consent state.
- `LoadingOverlayContext.tsx`: Global loading overlay control.
- `LocaleContext.tsx`: Current locale state.
- `ThemeConfigContext.tsx`: Theme configuration.

### Custom Hooks (`src/hooks/`)

Key hooks (30+):

- `useApi.ts`, `useContactForm.tsx`, `useGallery.ts`, `useNews.ts`, `useModal.ts`
- `useDoctorPricing.ts`, `useExchangeRates.ts`, `usePricelistAnimations.ts`
- `useAdaptivePerformance.ts`, `useHardwareCapabilities.ts`, `useOptimizedScroll.ts`
- `useCarouselDrag.ts`, `useFocusTrap.ts`, `useKeyboardNavigation.ts`
- `useIntersectionObserver.ts`, `useReducedMotion.ts`, `useResponsive.ts`
- `useSpecialties.ts`, `useTranslatedContent.ts`, `useViewTransitions.ts`
- `useDebouncedValue.ts`, `useOptimisticMutation.ts`, `useSessionCache.ts`
- `useGalleryNavigation.ts`, `useGallerySections.ts`, `useNavigationScroll.ts`
- `useSectionBackground.ts`, `usePageLoad.ts`, `useVisualStyles.ts`
- `useProcedureFiltering.tsx`

## Client Services (`src/services/`)

- `api.ts`: Base API client utilities.
- `adminApi.ts` / `adminApi/`: Admin API service layer.
- `galleryApi.ts`: Gallery API service layer.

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
├── zabiegi/               # Procedures (Polish)
│   ├── page.tsx
│   └── [slug]/
│       ├── page.tsx
│       └── [location]/    # Location-based SEO pages
│           └── page.tsx
├── procedures/            # Procedures (English)
├── zespol/                # Team/Staff (Polish)
│   ├── page.tsx
│   └── [slug]/
├── staff/                 # Staff (English)
├── team/                  # Team alias
├── aktualnosci/           # News (Polish)
│   ├── page.tsx
│   └── [slug]/
├── news/                  # News (English)
├── blog/                  # Blog alias
├── dla-pacjentow/         # Patient info (Polish)
│   ├── page.tsx
│   └── [slug]/
├── patients/              # Patients (English)
├── cennik/                # Pricing
│   └── page.tsx
├── galeria/               # Gallery
│   └── page.tsx
├── kontakt/               # Contact (Polish)
│   └── page.tsx
├── contact/               # Contact (English)
├── konsultacja/           # Consultation
├── konsultacje/           # Consultations
├── nasze-centrum/         # Our center
├── services/              # Services listing
├── locations/             # Location pages
├── medical-travel/        # Medical travel wizard
├── polityka-prywatnosci/  # Privacy policy
├── polityka-cookies/      # Cookie policy
├── regulamin/             # Terms of service
├── antigravity-test/      # Performance testing
├── plastic-surgery-usa-patients/        # US satellite
├── plastic-surgery-uk-patients/         # UK satellite
├── plastic-surgery-germany-patients/    # DE satellite
└── international-plastic-surgery-poland/ # Intl hub
```

### Country Markets Routes (`src/app/(country-markets)/`)

International SEO satellite pages at root level (outside locale scope):

```
src/app/(country-markets)/
├── _shared/                                     # Shared components
├── breast-augmentation/                         # Procedure hubs
├── facelift/
├── liposuction/
├── rhinoplasty/
├── tummy-tuck/
├── germany/                                     # Country hubs
├── uk/
├── usa/
├── international/
├── poland/
├── germany-vs-poland-plastic-surgery-cost/      # Comparison articles
├── uk-vs-poland-breast-augmentation/
├── usa-vs-europe-facelift-cost/
└── is-plastic-surgery-in-poland-safe/           # Trust content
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

**Full Component Inventory:**

| Component                          | Purpose                                                   |
| ---------------------------------- | --------------------------------------------------------- |
| `AdminDashboard.tsx`               | Main admin dashboard shell                                |
| `AdminLogin.tsx`                   | Admin login page                                          |
| `Dashboard.tsx`                    | Dashboard content                                         |
| `AccountSettings.tsx`              | Admin account settings                                    |
| `AdminSessionManager.tsx`          | Session overview and termination                          |
| `AdminUsersManager.tsx`            | User management with audit trail                          |
| `BookingManager.tsx`               | Booking CRUD and calendar                                 |
| `StaffManager.tsx`                 | Staff profile management                                  |
| `StaffCalendarModal.tsx`           | Staff calendar modal                                      |
| `StaffCertificationsManager.tsx`   | Staff certifications management                           |
| `ProceduresManager.tsx`            | Procedures CRUD                                           |
| `ProcedureEditor.tsx`              | Procedure editing form                                    |
| `ProcedureSeoFields.tsx`           | SEO management for procedures with Polish transliteration |
| `ProcedureCategorySelect.tsx`      | Procedure category selector                               |
| `ProcedureNameSelect.tsx`          | Procedure name selector                                   |
| `ProcedurePricingConfigEditor.tsx` | Procedure pricing configuration                           |
| `StaffSeoFields.tsx`               | SEO management for staff with Physician schema            |
| `PatientsManager.tsx`              | Patient records management                                |
| `PriceManager.tsx`                 | Legacy price manager                                      |
| `PriceManagerUnified.tsx`          | Unified price catalog manager                             |
| `DoctorPriceOverridesManager.tsx`  | Doctor-specific price overrides                           |
| `PatientContentManager.tsx`        | Patient content management                                |
| `NewsManager.tsx`                  | News CRUD                                                 |
| `news-editor/`                     | Block-based news editor directory                         |
| `TestimonialsManager.tsx`          | Testimonials management                                   |
| `GallerySectionsManager.tsx`       | Gallery sections management                               |
| `ImageManager.tsx`                 | Image management                                          |
| `ServiceManager.tsx`               | Services management                                       |
| `ChatbotManager.tsx`               | Chatbot configuration management                          |
| `ClientMessagesManager.tsx`        | Contact message management                                |
| `SectionBackgroundsManager.tsx`    | Section background configuration                          |
| `LocalSeoManager.tsx`              | Local SEO management                                      |
| `local-seo/`                       | Local SEO components directory                            |
| `SeoSentinel.tsx`                  | SEO validation sentinel component                         |
| `TranslationTabs.tsx`              | Multi-language translation tabs                           |
| `ProfilesMediaUploader.tsx`        | Entity media upload                                       |
| `AIFormFillButton.tsx`             | AI-powered form auto-fill                                 |
| `CategoryEditor.tsx`               | Category editing                                          |
| `SaveStatusBar.tsx`                | Save status indicator                                     |
| `AdminCacheNotice.tsx`             | Cache status notice                                       |
| `WebAnalyticsDashboard.tsx`        | Web analytics dashboard                                   |
| `BatchUploadProgressPanel.tsx`     | Batch upload progress display                             |
| `MedicalUploadProgress.tsx`        | Medical image upload progress                             |
| `price-manager/`                   | Price manager sub-components                              |

## Unit/Integration Tests

- `tests/`: Playwright E2E tests.
- `src/components/__tests__/`: UI unit tests.
- `src/server/services/__tests__/`: Service layer tests.
- `src/server/controllers/__tests__/`: Controller tests.
- `src/server/repositories/__tests__/`: Repository tests.
- `src/server/validators/`: Inline test files (`*.test.ts`) for validation.
- `src/lib/`: Inline test files for utilities (`*.test.ts`).
- `src/hooks/__tests__/`: Hook tests.
- `src/domains/**/services/__tests__/`: Domain service tests.

---

## Global Brain — 21-System Mesh File Map

Modular architecture derived from `AMC_LangChain.py` (3 386 lines).
Each system maps to a specific file in the target directory structure.

### Orchestrator & Entry Point

`main.py` is the canonical repository entrypoint for the extracted subsystem mesh. It exposes System 21 summary and validation utilities directly, and delegates standalone multi-agent runtime execution to `AMC_LangChain.py`.

| System | Name                            | File Path          |
| ------ | ------------------------------- | ------------------ |
| 21     | Final Polish Orchestrator       | `main.py`          |
| —      | Standalone Runtime Orchestrator | `AMC_LangChain.py` |

### `/core` — The Cognitive Engine (Systems 1, 2, 3, 6, 7)

| System | Name                           | File Path                   |
| ------ | ------------------------------ | --------------------------- |
| 1      | Secure Tool Action Wrapping    | `core/agent_core.py`        |
| 2      | Dynamic Skill Registry         | `core/reasoning_engine.py`  |
| 3      | Sub-Agent Orchestration Engine | `core/tool_orchestrator.py` |
| 6      | Standardized Prompt Templating | `core/reasoning_engine.py`  |
| 7      | Persistent Memory & Context    | `core/memory_system.py`     |
| —      | Shared Utilities & Constants   | `core/utils.py`             |
| —      | Output Evaluation & Refinement | `core/reflection_module.py` |

### `/growth` — The Revenue & Engagement Layer (Systems 9, 12, 13, 14, 15, 20)

| System | Name                               | File Path                      |
| ------ | ---------------------------------- | ------------------------------ |
| 9      | SEO Intelligence Engine            | `growth/seo_engine.py`         |
| 14     | Schema / Structured Data Injection | `growth/seo_engine.py`         |
| 15     | Internal Linking Optimizer         | `growth/seo_engine.py`         |
| 12     | Conversion Rate Optimization (CRO) | `growth/cro_system.py`         |
| 13     | Content Quality & E-E-A-T Engine   | `growth/cro_system.py`         |
| 20     | Trust Signal Generator             | `growth/cro_system.py`         |
| —      | User Modeling & Personalization    | `growth/personalization.py`    |
| —      | Interaction Analytics & Retention  | `growth/engagement_tracker.py` |

### `/polish` — The Premium Experience (Systems 11, 16, 17)

| System | Name                                | File Path                     |
| ------ | ----------------------------------- | ----------------------------- |
| 11     | UX Polish & Microinteraction Engine | `polish/brand_consistency.py` |
| 16     | Brand Consistency & Visual Identity | `polish/brand_consistency.py` |
| 17     | Accessibility (WCAG AAA)            | `polish/accessibility.py`     |
| —      | Frontend Component Integration      | `polish/ui_synergy.py`        |

### `/infrastructure` — The Operational Shield (Systems 4, 5, 8, 10, 18, 19)

| System | Name                                | File Path                              |
| ------ | ----------------------------------- | -------------------------------------- |
| 4      | Structured Operation Logging        | `infrastructure/analytics_intel.py`    |
| 5      | Validation Pipeline                 | `infrastructure/deployment_manager.py` |
| 8      | Security & Compliance Enforcement   | `infrastructure/security_layer.py`     |
| 10     | Core Web Vitals & Performance       | `infrastructure/performance.py`        |
| 18     | Real-time Monitoring & Alerts       | `infrastructure/monitoring_alerts.py`  |
| 19     | Cost Governance & Resource Tracking | `infrastructure/cost_governance.py`    |

### `/config` — Centralized Configuration

| File                 | Purpose                                    |
| -------------------- | ------------------------------------------ |
| `config/settings.py` | Global settings, feature flags, env config |
| `config/prompts/`    | Managed prompt templates & chains          |

### Source Traceability

All systems originate from `AMC_LangChain.py`. `main.py` is the canonical repo
entrypoint that binds the extracted System 21 validation layer back to the
standalone runtime. Phase 2 extracts Systems 14, 15, and 20 first. Remaining
systems follow the same isolation pattern in subsequent phases.

| Monolith Section (Line Range) | Target Module          |
| ----------------------------- | ---------------------- |
| Lines 171–240 (SEO Engine)    | `growth/seo_engine.py` |
| Lines 334–380 (CRO System)    | `growth/cro_system.py` |
| Lines 385–425 (E-E-A-T)       | `growth/cro_system.py` |
| Lines 66–168 (Utils/Consts)   | `core/utils.py`        |
