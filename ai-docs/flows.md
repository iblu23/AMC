# Flows

## Page Render (Marketing)

1. Request enters Next.js App Router.
2. Rate limiting checked via `src/middleware/rateLimiting.ts` (sliding-window).
3. Locale is resolved (`pl/en/de`), request id attached, security headers set, CORS enforced.
4. Root + locale layouts load providers (QueryClient, ThemeConfig, FontSettings, Locale).
5. Marketing layout renders shell (LandingHeader, Footer, Partners) and lazy client modules.
6. `DeferredHomeSections` loads below-fold content after initial paint.

## Data Fetch (Client -> API)

1. Client component/hook requests `/api/*`.
2. Handler performs validation/auth checks (via `src/server/validators/*` or inline).
3. Cache headers applied via `src/lib/cache/policies.ts` based on endpoint type.
4. DB/services execute via `src/server/repositories/*` and `src/server/services/*`.
5. Response envelope `{ success, data?, error? }` returned.
6. UI updates via React Query/local state.

## Image Optimization Flow

1. Image component requests `/api/optimize-image?src={url}&width={w}&format={fmt}`.
2. API validates source URL against allowed hosts (artmedicalcenter.com, R2).
3. Rate limit checked via `src/server/utils/rateLimit.ts`.
4. Sharp processes image (resize, format conversion, quality optimization).
5. Optimized image returned with `Cache-Control: public, max-age=31536000, immutable`.

## Admin Content Update

1. Admin manager submits PATCH/POST/DELETE to domain endpoint.
2. API validates via `src/server/validators/*`.
3. Controller in `src/server/controllers/*` processes request.
4. Repository in `src/server/repositories/*` mutates DB rows.
5. Optional media links updated via profiles-media API.
6. Cache invalidation triggered for affected entities.
7. Client refreshes local list/cache via React Query invalidation.

## Booking Flow

1. User selects service via `ServiceStep` component.
2. `DateTimeStep` fetches available slots from `/api/bookings/available-slots` or `/api/staff/[id]/available-slots`.
3. `DetailsStep` collects user information.
4. `PaymentStep` creates payment intent via `/api/payments/create-intent`.
5. `ConfirmationStep` confirms booking and payment.

## Chatbot

1. `ChatWidget` checks `/api/chatbot/status`.
2. On user message, POST to `/api/chatbot/message`.
3. UI appends assistant reply or fallback contact guidance.

## Cookie Consent Flow

1. User lands on page; consent status checked.
2. If no valid consent, banner displayed.
3. User action (accept/reject/custom) POSTs to `/api/consent`.
4. Consent recorded with ID, preferences, region, version.
5. Analytics scripts loaded conditionally based on consent.

## SEO/Sitemap Flow

1. Search engine requests `/sitemap.xml`.
2. `src/app/api/sitemap/index/route.ts` returns sitemap index XML.
3. Search engine follows links to entity sitemaps (procedures, staff, news).
4. Each sitemap returns URLs with `lastmod` and `priority`.
5. Dynamic pages use `src/lib/generatePageMetadata.ts` for metadata.

## Feature Module Pattern

Each feature under `src/features/{feature}/` contains:

- `types/` - TypeScript type definitions
- `validation/` - Zod schemas and validation logic
- `services/` - client-side service functions
- `api/handlers.ts` - API handler functions (optional)
- `components/` - feature-specific React components (optional)
- `index.ts` - barrel export file

## Server Layer Pattern

Under `src/server/`:

- `controllers/` - request handlers (auth, booking, news, patient, procedures, services, staff)
- `services/` - business logic (authService, bookingService, newsService, patientService, proceduresService, servicesService, staffService, staffPublicService)
- `repositories/` - data access (booking, news, patient, procedures, services, staff, user)
- `validators/` - input validation (auth, booking, news, patient, procedures, services, staff)
- `utils/` - utilities (rateLimit, withLogging)

## International Patient (Medical Tourism) Flow

### Landing Page Flow

1. User from target country (US/UK/DE) arrives at satellite page.
2. Server Component renders with country-specific metadata (SEO-optimized titles, descriptions, keywords).
3. Schema.org JSON-LD injected for MedicalClinic and FAQPage structured data.
4. `SatellitePageClient` hydrates with country-specific configuration from `COUNTRY_CONFIG`.
5. Sections render in sequence: Hero → WhyPoland → Pricing → Journey → Accommodation → FAQ.
6. Global LLM chatbot widget (`ChatWidget`) is available via marketing shell.

### LLM Chatbot Flow

1. `ChatWidget` checks `/api/chatbot/status`.
2. User sends a message through `/api/chatbot/message`.
3. Backend applies configured system prompts and clinic context.
4. Hugging Face model returns assistant response.
5. Widget renders reply (or fallback contact guidance if AI is disabled).

### Patient Journey Steps

```
1. Inquiry Phase
   ├── Website chatbot widget or contact form
   ├── Initial procedure questions
   └── Cost estimate provision

2. Consultation Phase
   ├── Virtual consultation scheduling
   ├── Medical history review
   └── Procedure recommendation

3. Travel Planning
   ├── Airport guidance (SZZ or BER)
   ├── Accommodation recommendations
   └── Transfer arrangements

4. Procedure Phase
   ├── Pre-op preparation
   ├── Surgery day
   └── Immediate post-op care

5. Recovery Phase
   ├── Clinic stay or nearby accommodation
   ├── Follow-up appointments
   └── Travel clearance for return
```

## SEO Management Flow

### Procedure/Staff SEO Update Flow

1. Admin opens Procedure or Staff editor.
2. `ProcedureSeoFields` or `StaffSeoFields` component mounts.
3. Real-time SEO analysis runs on current field values.
4. Visual score meters update with color coding.
5. Admin can:
    - Manually edit fields with character counters
    - Click "AI Generate" to auto-populate from content
    - Check slug availability (debounced API call)
6. On save, SEO score stored in database (`seo_score` column).
7. `last_seo_check` timestamp updated.

### Content Publishing with SEO Sentinel

1. Admin attempts to publish content.
2. `seoSentinel.ts` validates against profile thresholds.
3. If score below minimum:
    - Publish blocked
    - Specific improvement recommendations shown
4. If score acceptable:
    - Content published
    - Sitemap regeneration triggered
    - Indexation status queued for monitoring

## Patient Content Management Flow

### Content Creation Flow

1. Admin opens Patient Content Manager.
2. Clicks "Add Content" → type selection (guide/preparation/faq/resource).
3. Category assigned (before-visit/post-op/stay/finance/general).
4. Content entered with TranslationTabs for multi-language support.
5. Icon selected from Lucide icon set.
6. Optional file attachment uploaded.
7. SEO metadata configured via embedded SEO fields.
8. Publish scheduled or immediate.
9. `order_index` automatically assigned for sorting.

### Content Display Flow

1. Patient visits `/dla-pacjentow` page.
2. Server fetches published content filtered by locale.
3. Content grouped by category.
4. Cards render with icon, title, excerpt.
5. Click navigates to detail page with full content.
6. Downloadable resources tracked via `download_count`.

## News Block Editor Flow

### Content Creation Flow

1. Admin opens News Editor (`/admin/news/create`).
2. BlockEditor initializes with empty paragraph block.
3. Admin adds blocks via toolbar or slash commands.
4. Each block wrapped in `BlockWrapper` (sortable DnD).
5. Content editable via `EditableContent` with cursor preservation.
6. Inline formatting toolbar appears on text selection.
7. Changes pushed to undo/redo history stack.
8. HTML serialization for database storage on save.

### Paste Handling Flow

1. User pastes from Word/Google Docs.
2. `html-parser.ts` sanitizes and converts to blocks.
3. Block structure preserved (headings, lists, paragraphs).
4. Styling stripped to maintain design system consistency.
5. Converted blocks inserted at cursor position.

## Medical Travel Wizard Flow

### Concierge Experience

1. Patient navigates to `/medical-travel` page.
2. `WizardShell` initializes with phase state from `medicalTravelWizardStore` (zustand).
3. `WizardPhaseIndicator` shows current progress.
4. Patient progresses through phases:
    - Phase 1: Procedure selection and initial inquiry
    - Phase 2: Medical history and consultation scheduling
    - Phase 3: Travel planning (airport, accommodation, transfers)
    - Phase 4: Cost estimation with `CostComparisonWidget`
    - Phase 5: Dossier generation via `TravelDossier`
5. `ConciergeChat` provides AI-assisted guidance throughout.
6. Travel dossier generated via `/api/medical-travel/dossier/`.
7. Maps integration via `/api/medical-travel/maps/`.

## Currency Conversion Flow

### Display Price Calculation

1. User selects preferred currency via `CurrencySelector` component.
2. Preference stored via `/api/user/preferences/currency` (admin user or visitor token).
3. `useExchangeRates` hook fetches current rates from `/api/exchange-rates/`.
4. `src/lib/pricing/displayPrice.ts` applies conversion:
    - Base price in PLN from `price_catalog_entries`.
    - Exchange rate from `exchange_rates` table.
    - Commercial margin from `exchange_rate_settings`.
    - Rounding per currency configuration.
5. Formatted price displayed with original PLN reference.
6. Doctor-specific overrides from `price_catalog_doctor_overrides` applied when relevant.

## Country Markets (International SEO) Flow

1. Search engine or user arrives at country-market URL (e.g., `/breast-augmentation/germany/`).
2. `src/app/(country-markets)/_shared/` layout renders.
3. Page components load country/procedure-specific content.
4. Schema.org structured data injected for MedicalProcedure + LocalBusiness.
5. Internal links guide users to locale-scoped marketing pages for deeper engagement.

## CSP Reporting Flow

1. Browser detects Content Security Policy violation.
2. Browser sends report to `/api/security/csp-report/`.
3. Report logged with violation details for security monitoring.

## Rate Limiting Flow

1. Request enters `middleware.ts`.
2. `src/middleware/rateLimiting.ts` classifies route (public read/write, authenticated).
3. Sliding-window counter checked against endpoint-specific limits.
4. If within limits: request proceeds, rate-limit headers added to response.
5. If exceeded: 429 response with `Retry-After`, `X-RateLimit-*` headers.
6. Differentiated tiers: public write (stricter), public read (moderate), authenticated (permissive).
