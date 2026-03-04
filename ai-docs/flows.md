# Flows

## Page Render (Marketing)

1. Request enters `middleware.ts`.
2. Locale is resolved (`pl/en/de`) and request id is attached.
3. Root + locale layouts load providers (QueryClient, ThemeConfig, FontSettings, Locale).
4. Marketing layout renders shell (LandingHeader, Footer, Partners) and lazy client modules.
5. `DeferredHomeSections` loads below-fold content after initial paint.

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

## Domain Module Pattern

Each domain under `src/domains/{domain}/` contains:

- `types/` - TypeScript type definitions
- `validation/` - Zod schemas and validation logic
- `services/` - client-side service functions
- `api/handlers.ts` - API handler functions
- `components/` - domain-specific React components
- `index.ts` - barrel export file

## Server Layer Pattern

Under `src/server/`:

- `controllers/` - request handlers (auth, booking, news, patient, procedures, services, staff)
- `services/` - business logic (authService, bookingService, newsService, patientService, proceduresService, servicesService, staffService, staffPublicService)
- `repositories/` - data access (booking, news, patient, procedures, services, staff, user)
- `validators/` - input validation (auth, booking, news, patient, procedures, services, staff)
- `utils/` - utilities (rateLimit, withLogging)
