# API Map

## Pattern

- All Next APIs live in `src/app/api/**/route.ts`.
- Domain-heavy handlers commonly delegate to `src/server/controllers/*`.
- Most handlers expose `{ success, data?, error? }` envelopes.

## Main Domains

- `route.ts` — root API probe/metadata endpoint.
- `auth/*` — login/register/me/password.
- `bookings/*` — CRUD + status + slots + consultation + bulk delete.
- `staff/*` — CRUD + availability + calendar + ordering.
- `availability/*` — global availability lookup endpoints.
- `procedures/*` — CRUD + categories + steps + pricing + featured + assignment.
- `procedure-categories/*` — procedure category CRUD endpoints.
- `news/*`, `testimonials/*`, `services/*`, `specialties/*` — content domains + ordering.
- `patients/*` — patient records, communications, booking links.
- `chatbot/*` and `ai/*` — assistant and AI form-fill flows.
- `images/*`, `gallery-sections/*`, `section-backgrounds/*` — media/content assets.
- `profiles-media/*` — media links by entity type/id.
- `translations/*` — translation config, batch, and auto-translate flows.
- `settings/*` — admin system settings (currently fonts + reset).
- `dashboard/*` — admin dashboard stats/revenue endpoints.
- `contact/*` — contact form/lead ingestion endpoint.
- `data/*` and `optimize-image/*` — utility data/image optimization APIs.
- `payments/*` — payment intent, confirmation, refund.

## Cross-Cutting

- Per-domain auth helper files (`auth.ts`) enforce access checks.
- Middleware injects `x-request-id` for traceability.
