# AMC-VISION — Luxury Medical Aesthetics Platform

Production-grade medical aesthetics platform for **Art Medical Center** (Szczecin, Poland) built with **Next.js 15**, featuring real-time admin dashboard, AI-powered content tools, enterprise security stack, and R2 cloud storage.

---

## Purpose

> **Branch note (`feature/nextjs15-2026-architecture`)**: this repository currently uses PostgreSQL via `pg`/Neon with idempotent SQL schema synchronization in `server/config/database.js`. A `prisma/schema.prisma` file is **not** present in this branch.

**AMC-VISION** is a production-grade medical aesthetics platform featuring:
- **Admin Dashboard** for content, bookings, staff, gallery, and dynamic section backgrounds
- **Database-backed theme presets** with 16 built-in luxury presets
- **GlassPanel UI system** — consistent frosted-glass styling across all section headers
- **Dynamic section backgrounds** — per-page hero images managed via admin
- **3D animated backgrounds** — Three.js waves via `@react-three/fiber` (hardware-accelerated)
- **Gallery fallback system** — 3-step cascade (section photos → all photos → static images)
- **Dual storage modes** (Vercel Blob + local filesystem) with migration tooling
- **WCAG AA compliance** enforced via automatic contrast adjustment
- **Multilingual content** (PL/EN/DE) with Gemini-powered auto-translation
- **AI Form Filling** via Gemini 2.5 Flash for staff, procedures, news, and services
- **AI Chatbot** with RAG architecture pulling live clinic data from PostgreSQL
- **Enterprise Security** — AES-256-GCM encryption, GDPR Art.17 erasure, Clerk auth, Upstash rate limiting, EU geo-blocking

---

## Tech Stack

### Framework
- **Next.js 15.5** + **React 19** + **App Router** + **TypeScript 5.9**
- **PostgreSQL access via `pg` + Neon serverless driver**
- **TailwindCSS 3.4** (styling with custom beige palette)
- **Framer Motion 12.29** (animations)
- **next-intl** (PL/EN/DE locale detection + middleware, 630+ keys per locale)

### Database & Storage
- **PostgreSQL** (Neon serverless)
- **Cloudflare R2** (media storage with AWS S3-compatible API)
- **Upstash Redis** (rate limiting)

### Authentication & Security
- **Clerk** (authentication provider)
- **AES-256-GCM** (field-level encryption with key rotation)
- **JWT** (API tokens)
- **GDPR Art.17** (data erasure requests)
- **EU Geo-blocking** (patient data endpoints)
- **Upstash Rate Limiting** (6 buckets: api, auth, contact, chatbot, patientData, upload)

### AI & Integrations
- **Google Gemini 2.5 Flash** (AI form filling + auto-translation)
- **OpenAI** (chatbot — configurable model)
- **Stripe** (payments)
- **Nodemailer** (email)

### API Architecture
- **30 API Route Handlers** (auth, CRUD, bookings, payments, chatbot, AI, settings, media)
- **14 Locale Pages** (12 main + 2 dynamic: news/[slug], procedures/[slug])
- **10 Admin Managers** (Dashboard, Staff, Procedures, News, Bookings, Patients, Gallery, Chatbot, Settings, Theme)
- **Unified Security Wrapper** (rate limit → auth → RBAC → validation → audit)

### Legacy Vite App (deprecated, in root `/`)
- **React 18.3.1** + **Vite 7.3** + **Express 4.21**
- Still functional for reference but not actively maintained
- Migration to Next.js complete as of Feb 2026

### Observability
- **Sentry** (error tracking)
- **Vercel Analytics** (web analytics)
- **Vercel Speed Insights** (RUM)
- **Lighthouse CI** (performance)
- **OpenTelemetry** (instrumentation)

---

## Folder Structure

```
AMC/
├── amc-next/                    # Next.js 15 Application (PRIMARY)
│   ├── src/app/
│   │   ├── api/                # 30 API Route Handlers
│   │   │   ├── auth/          # Login, register, me
│   │   │   ├── staff/         # Staff CRUD + translations
│   │   │   ├── procedures/    # Procedures CRUD + steps
│   │   │   ├── news/          # News CRUD + translations
│   │   │   ├── bookings/      # Booking management
│   │   │   ├── chatbot/       # RAG chatbot endpoints
│   │   │   ├── ai/            # Gemini form filling
│   │   │   ├── settings/      # Theme presets, fonts, site settings
│   │   │   ├── images/        # R2 image upload
│   │   │   ├── patient-data/  # Encrypted patient data
│   │   │   ├── audit-logs/    # Audit trail
│   │   │   └── data-erasure/  # GDPR Art.17
│   │   ├── [locale]/          # Locale-aware pages (PL/EN/DE)
│   │   │   ├── page.tsx       # Home
│   │   │   ├── zespol/        # Staff
│   │   │   ├── zabiegi/       # Procedures + [slug]
│   │   │   ├── aktualnosci/   # News + [slug]
│   │   │   ├── galeria/       # Gallery
│   │   │   ├── cennik/        # Price list
│   │   │   ├── kontakt/       # Contact
│   │   │   ├── rezerwacja/    # Booking
│   │   │   ├── konsultacja/   # Consultation
│   │   │   ├── nasze-centrum/ # Our center
│   │   │   └── dla-pacjentow/ # For patients
│   │   ├── admin/             # Admin dashboard
│   │   │   ├── login/         # Admin login
│   │   │   └── page.tsx       # Dashboard with managers
│   │   ├── layout.tsx         # Root layout
│   │   ├── sitemap.ts         # Dynamic sitemap
│   │   └── robots.ts          # robots.txt
│   ├── src/components/
│   │   ├── admin/             # 10 Admin Managers
│   │   │   ├── StaffManager.tsx
│   │   │   ├── ProceduresManager.tsx
│   │   │   ├── NewsManager.tsx
│   │   │   ├── BookingsManager.tsx
│   │   │   ├── PatientsManager.tsx
│   │   │   ├── GallerySectionsManager.tsx
│   │   │   ├── ChatbotManager.tsx
│   │   │   ├── SettingsManager.tsx
│   │   │   └── ThemePresetsManager.tsx
│   │   ├── LandingHeader.tsx  # Main navigation
│   │   ├── Footer.tsx         # Footer with links
│   │   ├── ChatWidget.tsx     # AI chatbot bubble
│   │   └── StructuredData.tsx # JSON-LD schemas
│   ├── src/lib/
│   │   ├── db.ts              # DB helpers (where applicable)
│   │   ├── auth.ts            # JWT + Clerk helpers
│   │   ├── encryption.ts      # AES-256-GCM encryption
│   │   ├── audit.ts           # Audit logging
│   │   ├── rate-limit.ts      # Upstash rate limiting
│   │   ├── secure-api.ts      # Unified security wrapper
│   │   ├── r2.ts              # Cloudflare R2 client
│   │   └── seo.ts             # SEO metadata builder
│   ├── server/config/
│   │   └── database.js        # SQL schema + idempotent migrations
│   ├── messages/              # i18n translations
│   │   ├── pl.json            # Polish (630+ keys)
│   │   ├── en.json            # English
│   │   └── de.json            # German
│   ├── public/                # Static assets
│   │   ├── fonts/             # Inter font files
│   │   └── partners/          # Partner logos
│   ├── next.config.ts         # Next.js config
│   ├── tailwind.config.js     # Tailwind + beige palette
│   └── package.json           # Dependencies
├── src/                        # Legacy Vite App (deprecated)
├── server/                     # Legacy Express API (deprecated)
├── scripts/                    # Maintenance scripts
│   └── export-seed-data.js    # Export DB to seed file
├── public/                     # Legacy static assets
├── docs/                       # Documentation
└── tests/                      # Playwright E2E tests
```

---

## Entry Points

### Application
- **`amc-next/src/app/layout.tsx`** — Root layout with providers (Clerk, next-intl, theme)
- **`amc-next/src/app/[locale]/layout.tsx`** — Locale layout with structured data
- **`amc-next/src/middleware.ts`** — Clerk auth + locale detection + security headers + EU geo-blocking

### Database
- **`server/config/database.js`** — Database schema initialization + idempotent migrations
- **`server/controllers/**`** — SQL query layer for API resources

### API
- **`amc-next/src/app/api/*/route.ts`** — 30 API route handlers
- **`amc-next/src/lib/secure-api.ts`** — Unified security wrapper for all API routes

---

## Key Business Logic

### Theme System
- **`src/contexts/ThemeConfigContext.tsx`** — Read-only theme state, localStorage persistence, 150+ CSS var injection via `useLayoutEffect` (before paint, no flash)
- **`src/utils/themeContrast.ts`** — HSL↔CSS/Hex/RGB conversion helpers
- **`src/data/themePresets.ts`** — Preset definitions + `getDefaultTheme()` fallback
- **`src/stores/visualStylesStore.ts`** — Layout/typography/animation (Zustand + persist, `amc-visual-styles-v2`)
- **`server/controllers/themePresetsController.js`** — CRUD + active preset management
- **Version**: `THEME_STORAGE_VERSION = 5` — stale localStorage auto-cleared on bump
- **Safari-compatible**: All opacity modifiers use `rgba(var(--x-rgb), alpha)` — no `hsl(var(--x) / alpha)`

### Gallery System
- **`src/components/InteractiveGallery.tsx`** — GSAP-powered gallery, capped at 12 images to prevent animation crashes
- **`src/hooks/useGallerySections.ts`** — 3-step fallback: section photos → all gallery photos → static `/public/Gallery` images
- **`src/components/OurCenter/CenterGallery.tsx`** — Our Center gallery with same fallback logic

### UI System
- **`src/components/shared/GlassPanel.tsx`** — Frosted-glass panel used consistently across all section intro headers
- **`src/components/SectionIntroBackground.tsx`** — Absolute-positioned background image (95% opacity, rounded corners)
- **`src/hooks/useSectionBackground.ts`** — Fetches per-page background URL from `/api/section-backgrounds/:pageKey`

### 3D Background
- **`src/components/3d/PremiumBackground.tsx`** — Three.js animated waves, lazy-loaded, hardware-accelerated
- Uses `@react-three/fiber 8.17.10` + `@react-three/drei 9.122.0` (pinned — React 19 + fiber v9 reverted due to compatibility issues)
- CSP configured to allow WebGL in production (`vercel.json`)

### Storage & Media
- **`server/middleware/upload.js`** — Dual-mode storage (Vercel Blob OR local `/uploads`) via `STORAGE_DRIVER` env
- **`scripts/migrate-media-to-blob.js`** — Legacy URL migration tool
- **`server/controllers/sectionBackgroundsController.js`** — Dynamic page backgrounds (10 page keys)

### Authentication
- **`server/middleware/auth.js`** — JWT verification
- **`server/controllers/authController.js`** — Login, registration (blocked after first admin)

### Multilingual Content (PL/EN/DE)
- **`server/controllers/translationsController.js`** — CRUD + Gemini auto-translate
- **`src/hooks/useTranslatedContent.ts`** — `useContentLang()`, `useApiUrlWithLang()`
- **`src/components/admin/TranslationTabs.tsx`** — EN/DE tab editor with auto-translate button
- All public pages pass `?lang=` to API and re-fetch on language change

### AI Features
- **`server/controllers/aiFormController.js`** — Gemini 2.5 Flash form filling (staff, procedure, news, service)
- **`server/controllers/chatbotController.js`** — RAG chatbot: queries staff/procedures/services/settings by keyword, injects context into system prompt
- **`src/components/admin/AIFormFillButton.tsx`** — Modal: single or multilingual fill mode
- **`src/pages/admin/ChatbotManager.tsx`** — Enable/disable, model, API key, conversation logs
- **`src/components/ChatWidget.tsx`** — Floating chat bubble, auto-checks `/api/chatbot/status`

### Profiles Media
- **`server/controllers/profilesMediaController.js`** — Profile photo (single) + description photos (up to 10)
- **`src/components/admin/ProfilesMediaUploader.tsx`** — Drag-drop upload, preview grid

### Admin Content & Seed Data Management
- **`server/controllers/`** — News, staff, procedures, bookings, gallery sections
- **`server/data/content-seed.json`** — Auto-loaded on fresh deployments when tables are empty
- **`scripts/export-seed-data.js`** — Export current DB state to seed file after admin changes
- **Workflow**: Make admin changes → Export seed data → Commit → Deploy
- See **[SEED_DATA_WORKFLOW.md](./SEED_DATA_WORKFLOW.md)** for complete documentation

### Security (Next.js app)
- **`amc-next/src/lib/encryption.ts`** — AES-256-GCM field-level encryption with key rotation
- **`amc-next/src/lib/audit.ts`** — Immutable audit logging with PHI stripping
- **`amc-next/src/lib/rate-limit.ts`** — Upstash Redis rate limiting (6 buckets: api, auth, contact, chatbot, patientData, upload)
- **`amc-next/src/lib/secure-api.ts`** — Unified handler: rate limit → Clerk auth → RBAC → Zod validation → audit log
- **`amc-next/src/lib/geo-block.ts`** — EU/EEA + UK + CH geo-blocking for patient data endpoints

---

## How to Run

### Development

```bash
cd amc-next

# Install dependencies
npm install

# Start Express API (runs DB initialization/migrations)
npm run dev:server

# Start Next.js dev server on :3000
npm run dev
```

**Environment variables** (`.env.local`):
```env
# Database
DATABASE_URL=postgresql://...          # Neon PostgreSQL

# Authentication
JWT_SECRET=your-secret-key-min-32-chars
NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY=pk_test_...
CLERK_SECRET_KEY=sk_test_...

# Cloudflare R2 Storage
R2_ACCOUNT_ID=your-account-id
R2_BUCKET=amc-uploads
R2_ACCESS_KEY_ID=your-access-key
R2_SECRET_ACCESS_KEY=your-secret-key
R2_PUBLIC_URL=https://pub-....r2.dev

# Rate Limiting (Upstash Redis)
UPSTASH_REDIS_REST_URL=https://...
UPSTASH_REDIS_REST_TOKEN=...

# Encryption
ENCRYPTION_KEY=your-32-byte-hex-key

# AI Services
GEMINI_API_KEY=your-gemini-key         # AI form filling + translation
OPENAI_API_KEY=your-openai-key         # Chatbot

# Email
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=your-email@gmail.com
SMTP_PASS=your-app-password

# Payments
STRIPE_SECRET_KEY=sk_test_...
NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY=pk_test_...

# Monitoring (optional)
SENTRY_DSN=https://...
```

### Production Build

```bash
cd amc-next

# Build for production
npm run build

# Start production server locally
npm start
```

**Vercel Deployment**:
1. Set all environment variables in Vercel dashboard
2. Push to `main` branch → auto-deploys
3. Vercel regions: `fra1,cdg1` (EU only)

**Required Vercel Environment Variables**:
- All variables from `.env.local` above
- Set for both **Production** and **Preview** environments

---

## Testing

```bash
cd amc-next

# TypeScript type check
npm run typecheck

# Linting
npm run lint

# API process check (includes DB connectivity + schema sync on startup)
npm run dev:server

# Security check
npm run security-check

# Playwright E2E tests (from root)
cd ..
npx playwright test
```

---

## Build & Deploy

```bash
cd amc-next

# Production build
npm run build

# Database migrations
# Automatic and idempotent on API startup via server/config/database.js
# (CREATE TABLE IF NOT EXISTS + guarded ALTER TABLE migrations)

# Export current DB state to seed data (from root)
cd ..
npm run export:seed

# Export from production database
DATABASE_URL="postgresql://..." npm run export:seed
```

---

## Important Patterns

### Theme Preset System
- **16 built-in presets** stored in `theme_presets` database table
- **Read-only at runtime**: Theme loaded from localStorage, CSS vars injected via `useLayoutEffect`
- **Version-gated**: `THEME_STORAGE_VERSION = 5` — bump when changing preset schemas
- **Beige palette**: 13-shade scale with HSL + RGB + Hex variants and hardcoded fallbacks
- **Safari-compatible**: All opacity modifiers use `rgba(var(--x-rgb), alpha)` — no `hsl(var(--x) / alpha)`

### Gallery Fallback Chain
1. Section-specific photos from `gallery_sections` table
2. All photos from any gallery section
3. Static images from `/public/Gallery/` (always available)
- Images capped at **12 per gallery** to prevent GSAP animation crashes
- No minimum photo threshold — any number of photos is valid

### Storage Driver Architecture
- **Local mode**: Writes to `public/uploads/`, serves via static middleware
- **Blob mode**: Uploads to Vercel Blob, returns CDN URLs
- **Migration**: `scripts/migrate-media-to-blob.js` rewrites DB URLs

### Admin Auth
- **First admin**: Auto-created on first DB init (dev only)
- **Production**: Must create admin via direct DB or registration before first admin exists
- **Rate limit**: 10 login attempts per 15 minutes

---

## Architecture Highlights

- **Next.js 15 App Router** with React Server Components and Server Actions
- **PostgreSQL schema synchronization** via idempotent SQL migrations in `server/config/database.js`
- **next-intl** for locale detection (PL/EN/DE) with 630+ translation keys per language
- **Cloudflare R2** for media storage (AWS S3-compatible, cost-effective)
- **Clerk** for authentication with RBAC and session management
- **AES-256-GCM encryption** with key rotation for sensitive patient data
- **Upstash Redis** rate limiting with 6 granular buckets
- **GDPR Art.17** compliant data erasure with audit trail
- **EU geo-blocking** for patient data endpoints
- **RAG chatbot** with live clinic data from PostgreSQL
- **Gemini AI** form filling + auto-translation (PL/EN/DE)
- **Unified security wrapper** for all API routes (rate limit → auth → RBAC → validation → audit)
- **SEO optimized** with dynamic metadata, JSON-LD schemas, sitemap, hreflang tags
- **ISR (Incremental Static Regeneration)** for procedure and news detail pages

---

## Performance

- **Lighthouse Score**: 95+ (mobile), 98+ (desktop)
- **FCP**: <1.2s
- **LCP**: <2.0s
- **CLS**: <0.1
- **First Load JS**: ~103KB shared chunks
- **Per-page JS**: 0.2–1.8KB (excellent code splitting)
- **Image optimization**: AVIF > WebP with 1-year cache
- **Font loading**: next/font/local with metric-matched fallbacks

---

## License

Proprietary — Art Medical Center

---

**Last Updated**: February 21, 2026  
**Version**: 4.0.0 (Next.js Migration Complete)  
**Maintainer**: iblu23
