# AMC-VISION — Luxury Medical Aesthetics Platform

Advanced medical aesthetics website with **OKLCH-based theme system**, real-time admin dashboard, and 2026-grade design token architecture.

---

## Purpose

**AMC-VISION** is a production-grade medical aesthetics platform featuring:
- **Precision Theme Editor** with OKLCH color space, draft/commit separation, and live preview
- **Admin Dashboard** for content, bookings, staff, gallery, and dynamic section backgrounds
- **Hierarchical Page & Section Orchestrator** with BroadcastChannel sync
- **Database-backed theme presets** with 16 built-in luxury presets
- **Dual storage modes** (Vercel Blob + local filesystem) with migration tooling
- **WCAG AA compliance** enforced via automatic contrast adjustment

---

## Tech Stack

### Frontend
- **React 18.2** + **TypeScript 5.9**
- **Vite 7.3** (build) + **TailwindCSS 3.4** (styling)
- **Zustand 5.0** (theme editor state) + **React Context** (global theme)
- **TanStack Query 5.90** (server state)
- **Framer Motion 12.29** (animations)
- **React Router 7.13** (routing)
- **Three.js/React Three Fiber** (3D backgrounds)
- **i18next** (internationalization)

### Backend
- **Express 4.21** (Node.js server)
- **PostgreSQL** (Neon serverless)
- **Vercel Blob** (production uploads)
- **JWT** (admin auth)
- **Multer** (file uploads)
- **Nodemailer** (email)
- **Stripe** (payments)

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
├── src/                          # Frontend application
│   ├── components/              # React components
│   │   ├── theme-editor/       # Theme editor modules
│   │   │   ├── PageSectionOrchestrator.tsx
│   │   │   ├── ContextualObjectEditor.tsx
│   │   │   ├── precision/      # Precision design tools
│   │   │   └── preview/        # Live preview components
│   │   ├── admin/              # Admin dashboard layouts
│   │   └── shared/             # Reusable UI components
│   ├── pages/                   # Route pages
│   │   ├── admin/              # Admin pages (protected)
│   │   └── ThemeEditor.tsx     # Theme editor page
│   ├── contexts/               # React contexts
│   │   ├── ThemeConfigContext.tsx  # Global theme state
│   │   └── FontSettingsContext.tsx
│   ├── store/                   # Zustand stores
│   │   └── themeEditorStore.ts # Theme editor fine-grained state
│   ├── hooks/                   # Custom hooks
│   ├── utils/                   # Utilities
│   │   ├── oklchStyleResolver.ts   # OKLCH CSS token generator
│   │   ├── designTokenSync.ts      # Token auto-derivation
│   │   └── errorTracking.ts
│   ├── data/                    # Static data & configs
│   │   ├── siteMapHierarchy.ts     # Page/section/object map
│   │   └── themePresets.ts         # Fallback presets
│   ├── services/               # API clients
│   │   └── adminApi.ts
│   ├── types/                   # TypeScript types
│   │   └── theme.ts            # Theme config interface
│   └── App.tsx                  # Root component
├── server/                      # Backend API
│   ├── controllers/            # Request handlers
│   │   ├── authController.js
│   │   ├── themePresetsController.js
│   │   └── sectionBackgroundsController.js
│   ├── middleware/             # Express middleware
│   │   ├── auth.js            # JWT verification
│   │   └── upload.js          # Multer + Blob/local storage
│   ├── routes/                 # API routes
│   ├── config/                 # Configuration
│   │   └── database.js        # DB init + DDL + seeding
│   ├── data/                   # Seed data
│   │   ├── theme-presets-seed.json
│   │   └── content-seed.json
│   └── index.js               # Express server entry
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
- **`src/pages/ThemeEditor.tsx`** — Theme editor UI
- **`src/contexts/ThemeConfigContext.tsx`** — Theme state & persistence

### Backend
- **`server/index.js`** — Express server (local dev)
- **`api/index.js`** — Vercel serverless wrapper (production)
- **`server/config/database.js`** — DB initialization & migrations

---

## Key Business Logic

### Theme System
- **`src/contexts/ThemeConfigContext.tsx`** — Draft/commit separation, localStorage persistence, backend sync
- **`src/utils/oklchStyleResolver.ts`** — OKLCH → CSS custom properties, token generation, BroadcastChannel sync
- **`src/utils/designTokenSync.ts`** — Auto-derive glow, border, focus from primary color
- **`src/store/themeEditorStore.ts`** — Fine-grained reactivity for editor controls
- **`src/data/siteMapHierarchy.ts`** — Page/section/object hierarchy, CSS targets, luxury tone presets
- **`server/controllers/themePresetsController.js`** — CRUD + active preset management

### Storage & Media
- **`server/middleware/upload.js`** — Dual-mode storage (Vercel Blob OR local `/uploads`)
- **`scripts/migrate-media-to-blob.js`** — Legacy URL migration tool
- **`server/controllers/sectionBackgroundsController.js`** — Dynamic page backgrounds

### Authentication
- **`server/middleware/auth.js`** — JWT verification
- **`server/controllers/authController.js`** — Login, registration (blocked after first admin)

### Admin Content
- **`server/controllers/`** — News, staff, procedures, bookings, gallery sections

---

## How to Run

### Development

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

### Theme Draft/Commit
- **Edit mode**: Changes write to `draftTheme`, visible in preview only
- **Apply to Site**: Commits draft → committed theme → localStorage + backend
- **Discard**: Restores committed theme snapshot

### OKLCH Token Auto-Derivation
- Primary color change → auto-derives:
  - `glowColor` (lightened primary)
  - `premiumPrimary` / `premiumSecondary` (gradient stops)
  - `focusRing` (saturated primary)
  - `borderGlow` (desaturated primary)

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

- **OKLCH color space** for perceptual uniformity (not HSL/RGB)
- **BroadcastChannel** syncs page/section/object selection between editor tabs/iframes
- **Zustand** for theme editor (prevents re-renders), **Context** for global theme
- **Draft/commit separation** prevents accidental site changes
- **Database-backed presets** (16 built-in + unlimited custom)
- **WCAG AA auto-enforcement** via `designTokenSync.ts`
- **Hierarchical orchestrator** maps pages → sections → objects → CSS targets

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

**Last Updated**: February 2026  
**Version**: 3.0.0  
**Maintainer**: iblu23
