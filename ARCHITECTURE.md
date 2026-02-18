# ARCHITECTURE.md — AMC-VISION v4.1

See `AI_CONTEXT.md` for rules. See `PROJECT_MAP.md` for navigation.

## Theme System (Vite App)
- **ThemeConfigContext** — read-only, loads from localStorage, injects 150+ CSS vars via `useLayoutEffect`
- **visualStylesStore** — Zustand + persist for layout/typography/animation
- **HSLColor** `{ h, s, l, a? }` — core type, converted via `themeContrast.ts` (→ CSS, Hex, RGB)
- **THEME_STORAGE_VERSION = 5** — bump to bust stale localStorage
- Persistence: `amc-theme-config`, `amc-active-preset`, `amc-theme-storage-version` in localStorage
- Backend: `theme_presets` table (16 built-in + custom via API)

## Database (Neon PostgreSQL, 25+ tables)
Key tables: `admin_users`, `staff`, `procedures`, `news`, `services`, `bookings`, `payments`, `patients`, `gallery_sections`, `gallery_section_photos`, `section_backgrounds`, `theme_presets`, `site_settings`, `content_translations`, `chatbot_conversations`, `profiles_media`, `specialties`, `procedure_steps`

Schema managed by:
- Vite app: `server/config/database.js` (idempotent DDL, runs on every cold start)
- Next.js: `amc-next/prisma/schema.prisma` (26 Prisma models)

## Express Backend (`server/index.js`)
Middleware: helmet → cors → rate-limit → JSON parser → CSRF → locale detection → request logging → DB init gate → API routes → static files (`/images`, `/icons`, `/uploads`, `/media`, `/fonts`)

Auth: JWT (24h expiry), bcrypt (10 rounds), rate limit 10/15min. Middleware: `auth.js` (`authMiddleware`, `adminOnly`, `publicRoute`, `enforceAuth`).

Storage: R2 via `upload.js` (`STORAGE_DRIVER=r2`). Functions: `persistFile()`, `removeFile()`, `r2Put()`, `r2Del()`.

AI: OpenAI chatbot (RAG, 15 msg/min) + Gemini form-fill (2.5 Flash).

## Frontend (Vite SPA)
App shell: HelmetProvider → ErrorBoundary → BrowserRouter → PremiumBackground (Three.js, lazy) → AnimatedRoutes (AnimatePresence) → 12 public routes + 2 admin routes. All lazy-loaded via `lazyWithChunkRetry`.

Admin: 17 lazy-loaded manager tabs in `AdminDashboard.tsx`.

Caching: TanStack Query (5min stale) + localStorage (theme, auth) + Service Worker.

Performance: code splitting (29 chunks), Gzip+Brotli compression, GPU-accelerated transitions, stale chunk recovery, route prefetching.

## Security
Headers: CSP, X-Frame-Options DENY, HSTS, nosniff. CSRF via `X-Requested-With` header check. Input validation server-side. No secrets in client bundle.

## Deployment
Push to `main` → GitHub Actions (lint, test, Lighthouse) → Vercel auto-deploy. Runtime: Vite static + Express serverless + Neon DB + R2 storage.

Env vars: `DATABASE_URL`, `JWT_SECRET`, `STORAGE_DRIVER=r2`, `R2_ACCOUNT_ID`, `R2_BUCKET`, `R2_PUBLIC_URL`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`, `OPENAI_API_KEY`, `GEMINI_API_KEY`

## Testing
- Vitest: `npm test` (excludes Playwright specs)
- Playwright: `tests/*.spec.ts` (admin layout, booking flow)
- Lighthouse CI: `lighthouserc.json`

**Last Updated**: February 18, 2026 | v4.1
