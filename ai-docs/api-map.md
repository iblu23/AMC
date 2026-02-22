# API Map

## Pattern

- All Next APIs live in `src/app/api/**/route.ts`.
- Domain-heavy handlers commonly delegate to `src/server/controllers/*`.
- Most handlers expose `{ success, data?, error? }` envelopes.

## Main Domains

- `auth/*` — login/register/me/password.
- `bookings/*` — CRUD + status + slots + consultation.
- `staff/*` — CRUD + availability + calendar + ordering.
- `procedures/*` — CRUD + categories + steps + pricing + featured.
- `news/*`, `testimonials/*`, `services/*`, `specialties/*` — content domains.
- `patients/*` — patient records, communications, booking links.
- `chatbot/*` and `ai/*` — assistant and AI form-fill flows.
- `images/*`, `gallery-sections/*`, `section-backgrounds/*` — media/content assets.
- `payments/*` — payment intent, confirmation, refund.

## Cross-Cutting

- Per-domain auth helper files (`auth.ts`) enforce access checks.
- Middleware injects `x-request-id` for traceability.
