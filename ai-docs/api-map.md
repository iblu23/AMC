# API Map

## Pattern

- All Next APIs live in `src/app/api/**/route.ts` (186 endpoints total).
- Domain-heavy handlers commonly delegate to `src/server/controllers/*`.
- Most handlers expose `{ success, data?, error? }` envelopes.
- Route handlers support standard HTTP methods: GET, POST, PUT, DELETE, PATCH.

## Route Handler Conventions

### Standard Route Structure

```typescript
// src/app/api/resource/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { withErrorHandling } from '@/lib/withErrorHandling';

export const GET = withErrorHandling(async (request: NextRequest) => {
    const data = await fetchResource();
    return NextResponse.json({ success: true, data });
});

export const POST = withErrorHandling(async (request: NextRequest) => {
    const body = await request.json();
    const data = await createResource(body);
    return NextResponse.json({ success: true, data }, { status: 201 });
});
```

### Dynamic Route Segments

```typescript
// src/app/api/resource/[id]/route.ts
export const GET = withErrorHandling(
    async (request: NextRequest, { params }: { params: Promise<{ id: string }> }) => {
        const { id } = await params;
        const data = await fetchResourceById(id);
        return NextResponse.json({ success: true, data });
    }
);

export const PUT = withErrorHandling(
    async (request: NextRequest, { params }: { params: Promise<{ id: string }> }) => {
        const { id } = await params;
        const body = await request.json();
        const data = await updateResource(id, body);
        return NextResponse.json({ success: true, data });
    }
);

export const DELETE = withErrorHandling(
    async (request: NextRequest, { params }: { params: Promise<{ id: string }> }) => {
        const { id } = await params;
        await deleteResource(id);
        return NextResponse.json({ success: true });
    }
);
```

## Main Domains

### Root

- `route.ts` - root API probe/metadata endpoint.

### Auth (`auth/*`)

- `auth/login` - user login.
- `auth/register` - user registration.
- `auth/me` - current user info.
- `auth/password` - password management.

### Bookings (`bookings/*`)

- `bookings/` - CRUD operations.
- `bookings/[id]` - single booking operations.
- `bookings/[id]/status` - booking status updates.
- `bookings/available-slots` - available time slots.
- `bookings/consultation` - consultation bookings.
- `bookings/bulk-delete` - bulk delete operations.

### Staff (`staff/*`)

- `staff/` - CRUD operations.
- `staff/[id]` - single staff operations.
- `staff/[id]/calendar` - calendar data.
- `staff/[id]/calendar-availability` - calendar availability.
- `staff/[id]/available-slots` - available time slots.
- `staff/[id]/available-dates` - available dates.
- `staff/[id]/consultation-status` - consultation status.
- `staff/[id]/blocked-times` - blocked time management.
- `staff/available` - available staff list.
- `staff/available-at` - staff availability at specific time.
- `staff/reorder` - staff ordering.

### Procedures (`procedures/*`)

- `procedures/` - CRUD operations.
- `procedures/[slugOrId]` - single procedure operations.
- `procedures/[slugOrId]/steps` - procedure steps management.
- `procedures/[slugOrId]/assign-staff` - staff assignment.
- `procedures/[slugOrId]/price-history` - price history.
- `procedures/doctors` - active doctor list for doctor-specific pricing management.
- `procedures/doctor-prices` - list and create doctor-specific procedure price overrides.
- `procedures/doctor-prices/[id]` - update and delete doctor-specific procedure price overrides.
- `procedures/categories` - procedure categories.
- `procedures/featured` - featured procedures.
- `procedures/bulk` - bulk operations.
- `procedures/bulk-price-update` - bulk price updates.
- `procedures/price-list` - price list.
    - Reads from `price_catalog_entries` and `price_catalog_doctor_overrides`, with procedure associations controlling doctor-specific filtering and legacy pricing mirrored for compatibility.
    - Supports standalone `is_price_list_only` entries that remain hidden from the procedures manager while staying visible in the admin/public price list.
- `procedures/price-list/updates` - SSE endpoint for real-time price list updates.
    - Emits `connected` event with revision number.
    - Emits `price-list-updated` event on price changes.

### Price Management (`price-management/*`)

- `price-management` - Admin price catalog management.
    - `GET` list entries, stats, and categories via `action` query params.
    - `POST` create standalone price-list-only entries backed by hidden procedures.
- `price-management/[id]` - `PATCH` update price, display text, and detailed pricing config.
- `price-management/duplicate` - Duplicate an entry into a standalone price-list-only draft.
- `price-management/archive` - Archive or restore price catalog entries.

### Procedure Categories (`procedure-categories/*`)

- `procedure-categories/` - CRUD operations.
- `procedure-categories/[id]` - single category operations.

### Payments (`payments/*`)

- `payments/[booking_id]` - payment for booking.
- `payments/confirm` - payment confirmation.
- `payments/create-intent` - create payment intent.
- `payments/refund` - refund operations.

### Exchange Rates (`exchange-rates/*`)

- `exchange-rates/` - Current PLN base conversion rates for EUR and USD.
    - `GET` public: returns current rates with freshness metadata.
    - `PUT` admin-only: updates PLN→EUR/USD rates manually.
- `exchange-rates/settings` - Commercial display settings for FX conversion.
    - `GET` returns margin/rounding settings per target currency.
    - `PUT` admin-only updates margin and rounding settings.

### User Preferences (`user/preferences/*`)

- `user/preferences/currency` - Currency display preference management.
    - `GET` resolves preferred currency (admin user or visitor token fallback).
    - `PUT` stores preferred display currency (PLN/EUR/USD).

### Patients (`patients/*`)

- `patients/` - CRUD operations.
- `patients/[patientId]` - single patient operations.
- `patients/[patientId]/bookings` - patient bookings.
- `patients/[patientId]/communications` - patient communications.
- `patients/[patientId]/send-email` - send email to patient.
- `patients/[patientId]/send-sms` - send SMS to patient.

### Availability (`availability/*`)

- `availability/` - global availability lookup.

### News (`news/*`)

- `news/` - CRUD operations.
- `news/[slug]` - single news operations.

### Patient Content (`patient-content/*`)

- `patient-content/` - List content with filtering (type, category, published status).
- `patient-content/[id]` - Single content operations (GET/PUT/DELETE).

**Query Parameters:**

- `type` - Filter by content_type (guide, preparation, faq, resource)
- `category` - Filter by category (before-visit, post-op, stay, finance, general)
- `published` - Filter by published status (default: true)
- `lang` - Language for translations
- `limit` / `page` - Pagination

### Locations (`locations/*`)

Location-based SEO infrastructure for geographic targeting.

- `locations/` - CRUD operations for geographic locations.
    - Query params: `country`, `type`, `isPrimary`, `isActive`, `limit`, `offset`
- `locations/[slug]` - Single location operations (GET/PUT/DELETE).

**Location Entity Types:** `city`, `region`, `country`, `metro_area`, `district`

### Content Locations (`content-locations/*`)

Manages relationships between content and geographic locations.

- `content-locations/` - List and create content-location mappings.
    - Query params: `entityType`, `entityId`, `locationId`, `locationSlug`, `aiStatus`
- `content-locations/[id]` - Single mapping operations.

**Supported Entity Types:** `procedure`, `staff`, `news`, `patient_content`, `service`

### AI Content Generation (`ai/*`)

AI-powered content generation for location-based SEO.

- `ai/generate-location-content` - Generate location-aware content.
    - Request: `{ entityType, entityId, locationId, contentType, customInstructions?, generateQueue? }`
    - Content Types: `full_page`, `summary`, `faq`, `meta`, `testimonial_prompt`
    - Features: E-E-A-T compliance, medical disclaimer injection, multilingual support
- `ai/agents` - Multi-agent environment snapshot and task orchestration.
    - `GET` admin-only: returns environment state, connector readiness, startup checklist, and recent run history.
    - `POST` runs Planner → Knowledge → Researcher → Executor → Reviewer → Memory → Monitor.
    - `POST` admin-only: executes a task after payload validation and admin-role verification.
    - Request: `{ task, objective?, domain?, priority?, executionMode?, sourceInputs?, automationActions?, requireHumanReview?, strictSourceValidation?, sessionId?, metadata? }`
    - Features: structured agent messages, reviewer approval gate, runtime memory persistence, vector-sync dispatch via registered ingestion endpoints, native planner/reviewer narratives when direct LLM credentials are configured

### QA & Monitoring (`qa/*`, `dashboard/seo-qa`)

SEO quality assurance and monitoring endpoints (via `src/lib/seoQuality.ts`):

- Duplicate content detection using SimHash algorithm
- Canonical tag management
- Google indexation status tracking
- Content quality scoring (readability, keyword density)
- Automated QA report generation

**Database Tables:**

- `ai_content_queue` - AI generation jobs
- `indexation_status` - Google index tracking
- `duplicate_content_groups` - Duplicate content groups
- `location_faqs` - Location-specific FAQs
- `location_testimonials` - Regional testimonials

#### Dashboard SEO QA (`/api/dashboard/seo-qa`)

Comprehensive SEO quality dashboard for administrators.

**Endpoints:**

- `GET /api/dashboard/seo-qa` - SEO quality overview with duplicate detection
- `GET /api/dashboard/seo-qa?action=indexation` - Google indexation status
- `GET /api/dashboard/seo-qa?action=traffic` - Traffic analytics per page
- `GET /api/dashboard/seo-qa?action=ssr-check` - SSR/render quality checks
- `POST /api/dashboard/seo-qa` - Trigger duplicate content scan

**Features:**

- SimHash-based duplicate content detection (64-bit hashes)
- Google Search Console integration for indexation status
- Page-level traffic and conversion tracking
- SSR schema validation (MedicalClinic, OpenGraph, hreflang, canonical)
- Automated similarity scoring and grouping

### AI Analytics (`ai/analytics-report`)

- `ai/analytics-report/` - Analytics data aggregation and AI-powered insights
- Aggregates visitor data, conversion metrics, and engagement patterns
- Provides AI-generated recommendations for content optimization

### Content Location Extended Operations (`content-locations/*`)

Additional content-location management endpoints:

- `content-locations/bulk/` - Bulk create/update content-location mappings
- `content-locations/generate-all/` - Generate content for all location combinations
- `content-locations/[id]/revisions/` - Content revision history and rollback

### Location Extended (`locations/[slug]/*`)

- `locations/[slug]/content/` - Content specific to a location
- `locations/[slug]/staff/` - Staff members available at a location

### Procedure Extended (`procedures/*`)

- `procedures/check-slug/` - Validate slug availability for new procedures

### Staff Extended (`staff/[id]/*`)

- `staff/[id]/certifications/photos/` - Manage certification photos
- `staff/[id]/certifications/photos/[photoId]/` - Single certification photo operations

### Patient Extended (`patients/[patientId]/*`)

- `patients/[patientId]/communications/` - Patient communication history
- `patients/[patientId]/send-email/` - Send email to patient
- `patients/[patientId]/send-sms/` - Send SMS to patient

### Gallery Extended (`gallery-sections/*`)

- `gallery-sections/photos/all/` - Retrieve all photos across sections

### SSH Management (`ssh/*`)

- `ssh/` - SSH connection management for server administration

### Visits (`visits/*`)

- `visits/` - Visit tracking and analytics aggregation

### Images Extended (`images/*`)

- `images/upload/` - Single image upload endpoint
- `images/upload-multiple/` - Batch image upload endpoint

### Documents (`documents/*`)

- `documents/stream/[id]/` - Secure document streaming with access control

### Media Proxy (`media-proxy/*`)

- `media-proxy/` - Proxy for external media with caching

### Analytics (`analytics-report/*`)

- `analytics-report/` - Analytics data aggregation and reporting

### Consent (`consent/*`)

- `consent/` - Cookie consent management (GDPR/CCPA compliant)
    - POST: Record consent preferences
    - Actions: `accept_all`, `reject_all`, `custom`, `withdraw`
    - Stores: consentId, preferences, region, version

### Dashboard Extended (`dashboard/*`)

- `dashboard/stats/` - Dashboard statistics
- `dashboard/revenue/` - Revenue data
- `dashboard/analytics/` - Detailed analytics data
- `dashboard/seo-qa/` - SEO quality assurance dashboard

### Contact (`contact/*`)

- `contact/` - Contact form submission with hCaptcha validation

### Data (`data/*`)

- `data/` - Utility data endpoint for application configuration

### Optimize Image (`optimize-image/*`)

- `optimize-image/` - Image optimization with Sharp
    - Query params: `src` (required), `width` (16-3840, default 1280), `quality` (30-95, default 75), `format` (webp/avif/jpeg)
    - Returns: Optimized image stream with appropriate cache headers
    - Rate limited per client IP

### Sitemap (`sitemap/*`)

- `sitemap/index/` - Sitemap index (XML) linking all sitemaps
- `sitemap/procedures/` - Procedures sitemap with localized slugs
- `sitemap/staff/` - Staff profiles sitemap
- `sitemap/news/` - News articles sitemap
- `sitemap/patients/` - Patient content sitemap

### Testimonials (`testimonials/*`)

- `testimonials/` - CRUD operations
- `testimonials/[id]/` - Single testimonial operations
- `testimonials/[id]/translate/` - Translation operations
- `testimonials/[id]/visibility/` - Visibility toggle
- `testimonials/sync/` - Sync operations

### Services (`services/*`)

- `services/` - CRUD operations
- `services/[slug]/` - Single service operations
- `services/categories/` - Service categories

### Specialties (`specialties/*`)

- `specialties/` - CRUD operations
- `specialties/[id]/` - Single specialty operations
- `specialties/reorder/` - Specialty ordering

### Images (`images/*`)

- `images/` - CRUD operations
- `images/[id]/` - Single image operations
- `images/categories/` - Image categories

### Gallery Sections (`gallery-sections/*`)

- `gallery-sections/` - CRUD operations
- `gallery-sections/[sectionKey]/` - Single section operations
- `gallery-sections/[sectionKey]/photos/` - Photos management
- `gallery-sections/[sectionKey]/photos/[photoId]/` - Single photo operations
- `gallery-sections/[sectionKey]/photos/reorder/` - Photo ordering
- `gallery-sections/photos/all/` - All photos across sections

### Section Backgrounds (`section-backgrounds/*`)

- `section-backgrounds/` - CRUD operations
- `section-backgrounds/[pageKey]/` - Single background operations

### Profiles Media (`profiles-media/*`)

- `profiles-media/[entityType]/[entityId]/` - Media links by entity

### Translations (`translations/*`)

- `translations/config/` - Translation configuration
- `translations/batch/` - Batch translation
- `translations/auto-translate/` - Automatic translation
- `translations/[entityType]/[entityId]/` - Entity translations

### Chatbot (`chatbot/*`)

- `chatbot/status/` - Chatbot status and welcome message
- `chatbot/config/` - Chatbot configuration (GET/PUT)
- `chatbot/message/` - Send message (POST)
    - Modes: `chat`, `news_draft`, `article_enhance`
    - Supports HuggingFace inference API with key pooling
    - Default model: `Qwen/Qwen2.5-72B-Instruct`
- `chatbot/conversations/` - Conversation management

### AI (`ai/*`)

- `ai/fill-form/` - AI form filling
- `ai/fill-form-multilingual/` - Multilingual form filling
- `ai/form-schemas/` - Form schema definitions
- `ai/generate-location-content/` - AI content generation for locations
    - Content types: `full_page`, `summary`, `faq`, `meta`, `testimonial_prompt`
    - E-E-A-T compliant with medical disclaimers
- `ai/analytics-report/` - AI-powered analytics insights

### Root (`/`)

- `route.ts` - Root API probe/metadata endpoint
    - Returns: `{ success: true, timestamp, environment, version }`

### Admin Utilities (`admin/*`)

- `admin/check-slug` - Validate slug uniqueness across entity types.
    - Query: `?slug={slug}&type={procedure|staff|service|news}&exclude_id={id}`
    - Returns: `{ available: boolean, slug: string, type: string }`
    - Supports exclusion of current entity for edit operations

### Patient Content (`patient-content/*`)

- `patient-content/` - List content with filtering (type, category, published status).
    - Query params: `type`, `category`, `published`, `lang`
    - Returns: Paginated list of patient content items
- `patient-content/[id]` - Single content operations.
    - GET: Retrieve single content item with translations
    - PUT: Update content (admin only)
    - DELETE: Delete content (admin only)

**Content Types:**

- `guide` - Medical guides and educational content
- `preparation` - Pre-visit preparation instructions
- `faq` - Frequently asked questions
- `resource` - Downloadable resources and documents

**Categories:**

- `before-visit`, `post-op`, `stay`, `finance`, `general`

### Location-Based SEO (`locations/*`, `content-locations/*`)

- `locations/` - Location CRUD operations
- `locations/[slug]` - Single location operations
- `content-locations/` - Content-location junction mappings

### AI Content Generation (`ai/*`)

- `ai/generate-location-content/` - AI content generation for location pages.
    - Content types: `full_page`, `summary`, `faq`, `meta`, `testimonial_prompt`
    - E-E-A-T compliant with medical disclaimers
- `ai/fill-form/` - AI form field auto-population
- `ai/fill-form-multilingual/` - Multilingual form filling
- `ai/form-schemas/` - Form schema definitions
- `ai/analytics-report/` - AI-powered analytics insights

### Chatbot (`chatbot/*`)

- `chatbot/status/` - Chatbot status and welcome message
- `chatbot/config/` - Chatbot configuration (GET/PUT)
- `chatbot/message/` - Send message (POST)
    - Modes: `chat`, `news_draft`, `article_enhance`
    - Supports HuggingFace inference API with key pooling
    - Default model: `Qwen/Qwen2.5-72B-Instruct`
- `chatbot/conversations/` - Conversation management

### SEO & Sitemap (`sitemap/*`, `seo-qa/*`)

- `sitemap/index/` - Sitemap index (XML)
- `sitemap/procedures/` - Procedures sitemap with location URLs
- `sitemap/staff/` - Staff profiles sitemap
- `sitemap/news/` - News articles sitemap
- `sitemap/patients/` - Patient content sitemap
- `dashboard/seo-qa/` - SEO quality assurance dashboard

### Image Optimization (`optimize-image/*`)

- `optimize-image/` - Image optimization with Sharp.
    - Query params: `src` (required), `width` (16-3840), `quality` (30-95), `format` (webp/avif/jpeg)
    - Returns: Optimized image stream with cache headers
    - Rate limited per client IP

### Contact & Data

- `contact/` - Contact form submission with hCaptcha validation
- `data/` - Utility data endpoint for application configuration

---

## API Response Format

All API endpoints return a standardized response envelope:

```typescript
// Success response
{
    success: true,
    data: T,           // Response data (type varies by endpoint)
    meta?: {           // Optional pagination/metadata
        total: number,
        page: number,
        perPage: number
    }
}

// Error response
{
    success: false,
    error: {
        code: string,      // Error code (e.g., 'VALIDATION_ERROR')
        message: string,   // Human-readable error message
        details?: object   // Additional error context
    }
}
```

---

## Authentication & Authorization

- Admin endpoints require valid session cookie
- `middleware.ts` handles session validation
- Role-based access control (RBAC) for write operations
- `x-request-id` header propagated for tracing

### Translations (`translations/*`)

- `translations/config` - translation configuration.
- `translations/batch` - batch translation.
- `translations/auto-translate` - automatic translation.
- `translations/[entityType]/[entityId]` - entity translations.

### Chatbot (`chatbot/*`)

- `chatbot/status` - chatbot status.
- `chatbot/config` - chatbot configuration.
- `chatbot/message` - send message.
- `chatbot/conversations` - conversation management.

### AI (`ai/*`)

- `ai/fill-form` - AI form filling.
- `ai/fill-form-multilingual` - multilingual form filling.
- `ai/form-schemas` - form schema definitions.

### Dashboard (`dashboard/*`)

- `dashboard/stats` - dashboard statistics.
- `dashboard/revenue` - revenue data.

### Contact (`contact/*`)

- `contact/` - contact form submission.

### Data (`data/*`)

- `data/` - utility data endpoint.

### Optimize Image (`optimize-image/*`)

- `optimize-image/` - Image optimization with Sharp.
    - Query params: `src` (required), `width` (16-3840, default 1280), `quality` (30-95, default 75), `format` (webp/avif/jpeg)
    - Returns: Optimized image stream with appropriate cache headers
    - Rate limited per client IP

### Sitemap (`sitemap/*`)

- `sitemap/index` - Sitemap index (XML) linking all sitemaps.
- `sitemap/procedures` - Procedures sitemap with localized slugs.
- `sitemap/staff` - Staff profiles sitemap.
- `sitemap/news` - News articles sitemap.
- `sitemap/patients` - Patient content sitemap.

### Consent (`consent/*`)

- `consent/` - Cookie consent management (GDPR/CCPA compliant).
    - POST: Record consent preferences
    - Actions: `accept_all`, `reject_all`, `custom`, `withdraw`
    - Stores: consentId, preferences, region, version

### Documents (`documents/*`)

- `documents/stream/[id]` - Secure document streaming with access control.

### Media Proxy (`media-proxy/*`)

- `media-proxy/` - Proxy for external media with caching.

### Analytics (`analytics-report/*`)

- `analytics-report/` - Analytics data aggregation and reporting.

## Cross-Cutting

- Per-domain auth helper files enforce access checks.
- Middleware injects `x-request-id` for traceability.
- `src/app/api/_lib/methodNotAllowed.ts` - HTTP method helper.
- Sliding-window rate limiting via `src/middleware/rateLimiting.ts`.
- CORS enforcement via middleware for all `/api/*` routes.

### Medical Travel (`medical-travel/*`)

- `medical-travel/dossier/` - Travel dossier generation and management.
- `medical-travel/maps/` - Map/location services for travel planning.

### Medieval Travel (`medieval-travel/*`)

- `medieval-travel/_lib/` - Shared utility library.
- `medieval-travel/audit/` - Audit trail for travel entities.
- `medieval-travel/entities/` - Travel entity CRUD.

### Price Catalog (`price-catalog/*`)

- `price-catalog/[id]/` - Single price catalog entry operations.

### Security (`security/*`)

- `security/csp-report/` - Content Security Policy violation report endpoint.

### Privacy (`privacy/*`)

- `privacy/` - Privacy/GDPR data request handling.
