# AMC-VISION — Luxury Medical Aesthetics Platform

Production-grade medical aesthetics platform for **Art Medical Center** (Szczecin, Poland) with **OKLCH-based theme system**, real-time admin dashboard, AI-powered content tools, and a **completed Next.js 15 migration** ready for production deployment.

---

## Purpose

**AMC-VISION** is a production-grade medical aesthetics platform featuring:
- **Precision Theme Editor** with OKLCH color space, draft/commit separation, and live preview
- **Admin Dashboard** for content, bookings, staff, gallery, and dynamic section backgrounds
- **Hierarchical Page & Section Orchestrator** with BroadcastChannel sync
- **Database-backed theme presets** with 16 built-in luxury presets
- **Dual storage modes** (Vercel Blob + local filesystem) with migration tooling
- **WCAG AA compliance** enforced via automatic contrast adjustment
- **Multilingual content** (PL/EN/DE) with Gemini-powered auto-translation
- **AI Form Filling** via Gemini 2.5 Flash for staff, procedures, news, and services
- **AI Chatbot** with RAG architecture pulling live clinic data from PostgreSQL
- **Next.js 15 migration** (`amc-next/`) — ✅ Complete — App Router, Prisma ORM, next-intl, React 19

---

## Tech Stack

### Frontend (Vite app — current production)
- **React 18.2** + **TypeScript 5.9**
- **Vite 7.3** (build) + **TailwindCSS 3.4** (styling)
- **Zustand 5.0** (theme editor state) + **React Context** (global theme)
- **TanStack Query 5.90** (server state)
- **Framer Motion 12.29** (animations)
- **React Router 7.13** (routing)
- **Three.js/React Three Fiber** (3D backgrounds)
- **i18next** (internationalization — PL/EN/DE)

### Backend (Express — current production)
- **Express 4.21** (Node.js server)
- **PostgreSQL** (Neon serverless, 25+ tables)
- **Vercel Blob** (production uploads)
- **JWT** (admin auth)
- **Multer** (file uploads)
- **Nodemailer** (email)
- **Stripe** (payments)
- **Google Gemini 2.5 Flash** (AI form filling + auto-translation)
- **OpenAI** (chatbot — configurable model)

### Next.js 15 Migration (`amc-next/` — ✅ complete)
- **Next.js 15.5** + **React 19** + **App Router** + **TypeScript**
- **Prisma ORM** (26 models mapping all existing tables incl. ThemePreset)
- **next-intl** (PL/EN/DE locale detection + middleware, 630+ keys per locale)
- **30 API route files** (auth, CRUD, bookings, payments, chatbot, AI, settings, media)
- **14 locale pages** (12 main + 2 detail pages: news `[slug]`, procedures `[slug]`)
- **10 admin manager components** (Dashboard, Staff, Procedures, News, Bookings, Patients, Gallery, Chatbot, Settings)
- **6 shared components** (LandingHeader, Footer, ChatWidget, Partners, PremiumBackground, LocaleShell)
- Build: ✅ passes cleanly (`prisma generate && next build`)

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
├── src/                          # Frontend application (Vite)
│   ├── components/              # React components
│   │   ├── admin/              # Admin dashboard layouts
│   │   │   ├── AIFormFillButton.tsx    # Gemini AI form filling
│   │   │   ├── TranslationTabs.tsx     # EN/DE translation editor
│   │   │   └── ProfilesMediaUploader.tsx
│   │   └── shared/             # Reusable UI components
│   ├── pages/                   # Route pages
│   │   └── admin/              # Admin pages (protected)
│   │       └── ChatbotManager.tsx      # AI chatbot config
│   ├── contexts/               # React contexts
│   │   ├── ThemeConfigContext.tsx  # Global theme state
│   │   └── FontSettingsContext.tsx
│   ├── hooks/                   # Custom hooks
│   │   ├── useTranslatedContent.ts # Multilingual content hook
│   │   └── useSectionBackground.ts # Dynamic page backgrounds
│   ├── utils/                   # Utilities
│   │   ├── oklchStyleResolver.ts   # OKLCH CSS token generator
│   │   └── designTokenSync.ts      # Token auto-derivation
│   ├── data/                    # Static data & configs
│   │   └── themePresets.ts         # Fallback presets
│   ├── services/               # API clients
│   │   └── adminApi.ts
│   ├── types/                   # TypeScript types
│   │   └── theme.ts            # Theme config interface
│   └── App.tsx                  # Root component
├── server/                      # Backend API (Express)
│   ├── controllers/            # Request handlers
│   │   ├── authController.js
│   │   ├── aiFormController.js         # Gemini AI form filling
│   │   ├── chatbotController.js        # RAG chatbot
│   │   ├── translationsController.js   # Multilingual CRUD + Gemini
│   │   ├── themePresetsController.js
│   │   ├── sectionBackgroundsController.js
│   │   └── profilesMediaController.js
│   ├── middleware/             # Express middleware
│   │   ├── auth.js            # JWT verification
│   │   └── upload.js          # Multer + Blob/local storage
│   ├── routes/                 # API routes
│   ├── config/                 # Configuration
│   │   └── database.js        # DB init + DDL + seeding (25+ tables)
│   ├── data/                   # Seed data
│   │   ├── theme-presets-seed.json
│   │   └── content-seed.json
│   └── index.js               # Express server entry
├── amc-next/                    # Next.js 15 migration (✅ complete)
│   ├── src/app/api/            # 30 API route files
│   ├── src/app/[locale]/       # 14 locale pages (PL/EN/DE)
│   ├── src/app/admin/          # Admin login + dashboard
│   ├── src/components/         # 6 shared + 10 admin components
│   ├── src/lib/                # Auth, Prisma, translations, API helpers
│   ├── prisma/schema.prisma    # 26 Prisma models
│   └── messages/               # PL/EN/DE (630+ keys each)
├── scripts/                     # Maintenance scripts
│   └── migrate-media-to-blob.js
├── public/                      # Static assets
│   ├── Gallery/                # Gallery images
│   ├── icons/                  # Service icons
│   └── images/                 # Brand assets
├── docs/                        # Documentation
├── tests/                       # Playwright E2E tests
└── api/                         # Vercel serverless entry
```

---

## Entry Points

### Frontend
- **`src/main.tsx`** — App initialization, theme provider setup
- **`src/App.tsx`** — Router, layout, global providers
- **`src/contexts/ThemeConfigContext.tsx`** — Theme state & persistence

### Backend
- **`server/index.js`** — Express server (local dev)
- **`api/index.js`** — Vercel serverless wrapper (production)
- **`server/config/database.js`** — DB initialization & migrations

---

## Key Business Logic

### Theme System
- **`src/contexts/ThemeConfigContext.tsx`** — Read-only theme state, localStorage persistence, 150+ CSS var injection
- **`src/utils/themeContrast.ts`** — HSL↔CSS/Hex/RGB conversion helpers
- **`src/data/themePresets.ts`** — Preset definitions + `getDefaultTheme()` fallback
- **`src/stores/visualStylesStore.ts`** — Layout/typography/animation (Zustand + persist)
- **`server/controllers/themePresetsController.js`** — CRUD + active preset management

### Storage & Media
- **`server/middleware/upload.js`** — Dual-mode storage (Vercel Blob OR local `/uploads`)
- **`scripts/migrate-media-to-blob.js`** — Legacy URL migration tool
- **`server/controllers/sectionBackgroundsController.js`** — Dynamic page backgrounds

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

### Admin Content
- **`server/controllers/`** — News, staff, procedures, bookings, gallery sections

---

## How to Run

### Development (Vite + Express)

```bash
# Install dependencies
npm install

# Start frontend (Vite dev server on :5173)
npm run dev

# Start backend (Express on :3001) — separate terminal
npm run dev:server

# OR run both concurrently
npm run dev:all
```

### Development (Next.js)

```bash
cd amc-next
npm install
npx prisma generate
npm run dev          # Next.js dev server on :3000
```

**Environment variables** (`.env`):
```env
# Frontend
VITE_API_URL=/api                     # Use /api for Vercel proxy

# Backend
DATABASE_URL=postgresql://...          # Neon PostgreSQL
JWT_SECRET=your-secret-key
STORAGE_DRIVER=local                   # 'local' or 'blob'
BLOB_READ_WRITE_TOKEN=vercel_blob_...  # Required if STORAGE_DRIVER=blob
CORS_ORIGIN=http://localhost:5173,http://localhost:5174
```

### Production (Vercel)

```bash
# Build
npm run build

# Preview production build
npm run preview
```

**Vercel environment variables**:
```env
DATABASE_URL=postgresql://...
JWT_SECRET=...
STORAGE_DRIVER=blob
BLOB_READ_WRITE_TOKEN=vercel_blob_...
```

**Deploy**: Push to `main` → auto-deploys to Vercel

---

## Testing

```bash
# TypeScript type check
npm run typecheck

# Vitest unit tests
npm test

# Vitest watch mode
npm run test:watch

# Coverage report
npm run test:coverage

# Playwright E2E tests
npx playwright test

# Linting
npm run lint

# Format check
npm run format:check
```

---

## Build & Deploy

```bash
# Production build
npm run build

# Analyze bundle size
npm run build:analyze

# Migrate legacy media to Blob (production)
npm run migrate:media:blob

# Dry-run migration
npm run migrate:media:blob:dry
```

---

## Important Patterns

### Theme Preset System
- **16 built-in presets** stored in `theme_presets` database table
- **Read-only at runtime**: Theme loaded from localStorage, CSS vars injected via `useLayoutEffect`
- **Version-gated**: Bump `THEME_STORAGE_VERSION` when changing preset schemas
- **Beige palette**: 13-shade scale with HSL + RGB + Hex variants and hardcoded fallbacks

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

- **Dual-app architecture**: Vite+Express SPA (production) + Next.js 15 (migration complete)
- **Zustand** for visual styles (prevents re-renders), **Context** for global theme
- **Database-backed presets** (16 built-in + unlimited custom)
- **WCAG AA compliance** enforced via automatic contrast adjustment
- **Dual storage modes** (Vercel Blob + local filesystem) via `STORAGE_DRIVER` env var
- **RAG chatbot** with live clinic data from PostgreSQL
- **Gemini AI** form filling + auto-translation (PL/EN/DE)

---

## Performance

- **Lighthouse Score**: 95+ (mobile), 98+ (desktop)
- **FCP**: <1.2s
- **LCP**: <2.0s
- **CLS**: <0.1
- **Bundle size**: ~320KB gzipped (main chunk)

---

## License

Proprietary — Art Medical Center

---

**Last Updated**: February 18, 2026  
**Version**: 3.2.0  
**Maintainer**: iblu23
