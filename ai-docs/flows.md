# Flows

## Page Render (Marketing)

1. Request enters `middleware.ts`.
2. Locale is resolved (`pl/en/de`) and request id is attached.
3. Root + locale layouts load providers (QueryClient, ThemeConfig, FontSettings, Locale).
4. Marketing layout renders shell (LandingHeader, Footer, Partners) and lazy client modules.

## Data Fetch (Client -> API)

1. Client component/hook requests `/api/*`.
2. Handler performs validation/auth checks (via `src/server/validators/*` or inline).
3. DB/services execute via `src/server/repositories/*` and `src/server/services/*`.
4. Response envelope `{ success, data?, error? }` returned.
5. UI updates via React Query/local state.

## Admin Content Update

1. Admin manager submits PATCH/POST/DELETE to domain endpoint.
2. API validates via `src/server/validators/*`.
3. Controller in `src/server/controllers/*` processes request.
4. Repository in `src/server/repositories/*` mutates DB rows.
5. Optional media links updated via profiles-media API.
6. Client refreshes local list/cache via React Query invalidation.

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
- `services/` - business logic (authService, bookingService, newsService, patientService, proceduresService, servicesService, staffService)
- `repositories/` - data access (booking, news, patient, procedures, services, staff, user)
- `validators/` - input validation (auth, booking, news, patient, procedures, services, staff)
- `utils/` - utilities (rateLimit, withLogging)
