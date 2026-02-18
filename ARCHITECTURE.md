# Architecture Overview — AMC-VISION

**Last Audited**: February 18, 2026 — all file references verified against actual codebase.

---

## System Architecture

### High-Level Architecture

```
┌──────────────────────────────────────────────────────────────────┐
│                          USER BROWSER                             │
├──────────────────────────────────────────────────────────────────┤
│  Vite SPA (Production)                                            │
│  ├── React 18 + React Router 7 (Client-side routing)             │
│  ├── TanStack Query 5 (Data fetching & caching)                  │
│  ├── Theme System                                                 │
│  │   ├── ThemeConfigContext (Read-only, 150+ CSS vars)           │
│  │   └── visualStylesStore (Zustand — layout/typography/anim)    │
│  ├── i18next (PL/EN/DE internationalization)                     │
│  ├── Framer Motion 12 (Page transitions, scroll reveals)         │
│  ├── Three.js + R3F (3D PremiumBackground)                       │
│  └── Lazy Loading (lazyWithChunkRetry + stale chunk recovery)    │
├──────────────────────────────────────────────────────────────────┤
│  Express Backend (Serverless on Vercel)                           │
│  ├── 23 Controllers / 21 Route files                              │
│  ├── PostgreSQL (Neon) — 25+ tables, idempotent DDL              │
│  ├── Dual Storage (STORAGE_DRIVER: blob | local)                 │
│  ├── JWT Auth + bcrypt + rate limiting                            │
│  └── AI: OpenAI chatbot (RAG) + Gemini form-fill                 │
├──────────────────────────────────────────────────────────────────┤
│  Performance & Observability                                      │
│  ├── Sentry (Error tracking)                                      │
│  ├── Vercel Analytics + Speed Insights                            │
│  ├── Lighthouse CI (GitHub Actions)                               │
│  └── Custom PerformanceMonitor (Web Vitals)                       │
├──────────────────────────────────────────────────────────────────┤
│  Next.js 15 Migration (amc-next/ — in progress)                  │
│  ├── App Router + React 19 + Prisma ORM                          │
│  ├── next-intl (PL/EN/DE)                                         │
│  └── 18 API route groups migrated, 12 pages skeleton              │
└──────────────────────────────────────────────────────────────────┘
```

---

## Core Modules

### 0. Theme System (Current Architecture)

**Location**: `src/contexts/ThemeConfigContext.tsx`, `src/utils/themeContrast.ts`, `src/data/themePresets.ts`

**Purpose**: Read-only theme state with 150+ CSS custom property injection before first paint.

#### State Model
- **ThemeConfigContext** (React Context) — Read-only global theme
  - `theme: ThemeConfig` — Loaded from localStorage on mount
  - `activePresetId: string` — Current preset identifier
  - No mutation methods exposed — preset changes require localStorage update + reload
  - `THEME_STORAGE_VERSION = 5` — Cache busting for schema changes

- **visualStylesStore** (Zustand + persist) — Layout & visual engine
  - Layout sections (type, order, settings per section)
  - Typography scale (golden ratio, fonts, kerning, optical size)
  - Animation config (scroll reveal, hover states, medical cursor)
  - Photo filter (brightness, saturation, sepia, contrast)
  - Tone of voice (clinical vs warm dictionary)
  - Persisted to localStorage key `amc-visual-styles-v2`

#### Color System — HSL with Multi-Format Output
```typescript
// Core type used throughout
interface HSLColor { h: number; s: number; l: number; a?: number }

// Conversion helpers in src/utils/themeContrast.ts
hslToCssVar(color)  → "210 50% 60%"     // For CSS hsl(var(--x))
hslToHex(color)     → "#5b8db8"          // For gradients, inline styles
hslToRgb(color)     → { r, g, b }        // For rgba() Safari fallbacks
```

#### CSS Variable Categories (150+ total)
| Category | Count | Format | Example |
|----------|-------|--------|---------|
| Core palette | 15 | HSL | `--primary`, `--background` |
| Semantic colors | 8 | HSL | `--success`, `--error` |
| Surface tokens | 9 | Mixed | `--surface-glass-blur` |
| Component tokens | 20+ | HSL + numeric | `--navbar-bg`, `--card-border-glow` |
| RGB variants | 15 | RGB tuple | `--primary-rgb` (for `rgba()`) |
| Hex variants | 6 | Hex | `--primary-hex` (for gradients) |
| Beige scale | 39 | HSL + RGB + Hex | `--beige-richest`, `--beige-pearl-rgb` |
| Decorative | 5 | Hex + numeric | `--line-color-1-hex`, `--glow-opacity` |
| Hero layout | 12+ | px | `--glass-panel-max-width` |
| Typography | 5+ | Mixed | `--heading-color`, `--text-shadow` |
| Background effects | 8+ | Mixed | `--bg-effect`, `--bg-noise-opacity` |

#### Auto Dark/Light Toggle
```typescript
// Background lightness < 40 → add 'theme-dark-bg' class (bolder weights)
// Background lightness ≥ 40 → add 'theme-light-bg' class (elegant weights)
```

#### Persistence Strategy
- **localStorage** key `amc-theme-config` — Full ThemeConfig JSON
- **localStorage** key `amc-active-preset` — Preset ID string
- **localStorage** key `amc-theme-storage-version` — Version gate (currently 5)
- **Backend** table `theme_presets` — 16 built-in + custom presets via API

### 1. Accessibility Module

**Location**: `src/utils/accessibility.ts` (22KB), `src/hooks/useFocusTrap.ts`, `src/hooks/useKeyboardNavigation.ts`

**Purpose**: WCAG 2.1 AA compliance

**Components**:
- `useKeyboardNavigation` — Keyboard event handling (Escape, Enter, Arrow keys)
- `useFocusTrap` — Focus management in modals/dialogs
- `announceToScreenReader` — Live region announcements
- Skip-to-content link in `App.tsx`
- Auto dark/light font weight adjustment

### 2. SEO & Metadata Module

**Location**: `src/components/SEO.tsx`, `src/utils/structuredData.ts`, `src/components/StructuredData.tsx`

**Purpose**: Search engine optimization and social media sharing

**Features**:
- Dynamic meta tags (Open Graph, Twitter Cards) via react-helmet-async
- Structured data (JSON-LD): Organization, Medical Business, Website, Breadcrumb
- Canonical URLs with hreflang (PL/EN/DE)
- Sitemap (`public/sitemap.xml`) and robots.txt

### 3. Caching & Network Module

**Location**: `src/utils/cache.ts`, `src/utils/networkOptimization.ts`, `src/utils/fetchWithRetry.ts`

**Cache Layers**:
1. **TanStack Query** — Server state cache (5min default stale time)
2. **Memory Cache** — In-memory Map (volatile)
3. **localStorage** — Theme, visual styles, auth token
4. **Service Worker** — Static asset caching (`public/sw.js`)

**Network Utilities**:
- Debouncing / Throttling
- Retry with exponential backoff (`fetchWithRetry.ts`)
- Request batching
- Route prefetching (`src/utils/prefetchRoutes.ts`)

### 4. Performance Module

**Location**: `src/utils/performance.ts`, `src/utils/performanceMonitoring.ts`, `src/utils/performanceOptimizer.ts`

**Metrics**: FCP, LCP, FID, CLS, TTFB, INP

**Optimization Utilities**:
- `src/utils/hardwareAcceleration.ts` — GPU-accelerated animations
- `src/utils/lazyLoadOptimizer.ts` — Intersection Observer lazy loading
- `src/utils/resourceHints.ts` — Preload/prefetch/preconnect
- `src/utils/routePreloader.ts` — Adjacent route prefetching
- `src/utils/fastLoadInit.ts` — Critical path optimization

### 5. Error Tracking Module

**Location**: `src/utils/errorTracking.ts`, `src/lib/sentry.ts`, `src/components/ErrorBoundary.tsx`

**Features**:
- Sentry integration (production)
- Multi-level ErrorBoundary (global + per-route + per-component)
- `lazyWithChunkRetry` — Stale chunk detection after Vercel deployments
- Contextual error logging with tags and user info

### 6. AI Integration Module

**Backend Location**: `server/controllers/chatbotController.js`, `server/controllers/aiFormController.js`

**Chatbot (OpenAI)**:
- RAG architecture: queries staff, procedures, services, settings for context
- Rate limited: 15 msg/min
- Config stored in `site_settings` table
- Frontend: `src/components/ChatWidget.tsx` (lazy-loaded, hidden on admin)

**AI Form Fill (Gemini)**:
- Gemini 2.5 Flash with temperature=0.1
- Form schemas: staff, procedure, news, service
- Single + multilingual mode
- Frontend: `src/components/admin/AIFormFillButton.tsx`

---

## Backend Architecture

### Express Server (`server/index.js`)

```
server/index.js
├── Middleware Stack
│   ├── helmet (security headers)
│   ├── cors (CORS_ORIGIN, localhost:5173+5174)
│   ├── express.json() (body parser, 50MB limit)
│   ├── Accept-Language detection → req.detectedLang
│   ├── express.static (public/, uploads/, media/)
│   └── express-rate-limit (auth: 10/15min)
│
├── Routes (21 files)
│   ├── /api/auth (login, register)
│   ├── /api/staff (CRUD + ?lang= translations)
│   ├── /api/news (CRUD + slug lookup + ?lang=)
│   ├── /api/procedures (CRUD + steps + ?lang=)
│   ├── /api/services (CRUD + ?lang=)
│   ├── /api/bookings (CRUD + time slots + calendar)
│   ├── /api/patients (CRUD + communications)
│   ├── /api/payments (Stripe intents + webhooks)
│   ├── /api/gallery-sections (sections + photo upload)
│   ├── /api/images (upload + CRUD)
│   ├── /api/section-backgrounds (per-page backgrounds)
│   ├── /api/settings (site settings + theme presets + fonts)
│   ├── /api/specialties (CRUD)
│   ├── /api/translations (CRUD + Gemini auto-translate)
│   ├── /api/chatbot (message + config + conversations)
│   ├── /api/ai (form fill + schemas)
│   ├── /api/contact (email via nodemailer)
│   ├── /api/dashboard (stats aggregation)
│   ├── /api/data (export/import)
│   └── /api/profiles-media (profile + desc photos)
│
├── Controllers (23 files)
│   └── Each controller: parameterized SQL queries, error handling, pagination
│
└── Database (PostgreSQL — Neon)
    ├── config/database.js — Idempotent DDL (CREATE IF NOT EXISTS)
    ├── 25+ tables with indexes
    ├── Auto-seeding: theme presets, default content
    └── Migration: DDL runs on every server start
```

### Database Schema (Key Tables)

| Table | Purpose | Key Fields |
|-------|---------|------------|
| `admin_users` | Authentication | email, password_hash, role, is_active |
| `staff` | Medical team | name, title, specialization, consultation_status |
| `procedures` | Medical procedures | name, slug, category, price, duration_minutes |
| `news` | Blog/articles | title, slug, content, is_published, author_id |
| `services` | Service catalog | name, slug, price, duration_minutes |
| `bookings` | Appointments | booking_reference, date, time, status, payment_status |
| `payments` | Stripe payments | stripe_payment_intent_id, amount, status |
| `patients` | Patient records | first_name, last_name, medical_history |
| `gallery_sections` | Gallery categories | section_key, title, order_index |
| `gallery_section_photos` | Gallery images | section_key, url, alt_text |
| `section_backgrounds` | Page hero images | page_key (unique), url |
| `theme_presets` | Theme configs | preset_id, config_json, is_builtin |
| `site_settings` | Key-value config | setting_key (unique), setting_value |
| `content_translations` | i18n content | entity_type, entity_id, field_name, lang |
| `chatbot_conversations` | Chat logs | user_message, assistant_reply |
| `profiles_media` | Staff photos | entity_type, entity_id, media_type, url |

---

## Frontend Architecture

### App Shell (`src/App.tsx`)

```
App
├── HelmetProvider (SEO meta tags)
├── ErrorBoundary (global)
├── BrowserRouter
│   ├── ScrollToTop (scroll restoration + route prefetch)
│   ├── LoadingOverlay (initial load, 1.5s min)
│   ├── Skip-to-content link (a11y)
│   ├── PremiumBackground (Three.js, lazy, ErrorBoundary-wrapped)
│   ├── ConditionalHeader (hidden on /admin)
│   ├── AnimatedRoutes
│   │   ├── AnimatePresence (page transitions)
│   │   ├── ErrorBoundary (per-route)
│   │   ├── Suspense (route-specific skeletons)
│   │   └── PublicContent (Partners + Footer, hidden on /admin)
│   │       └── Routes
│   │           ├── / (Home)
│   │           ├── /nasze-centrum (OurCenter)
│   │           ├── /zespol (Staff)
│   │           ├── /zabiegi (Procedures)
│   │           ├── /dla-pacjentow (ForPatients)
│   │           ├── /cennik (PriceList)
│   │           ├── /aktualnosci (NewsPage)
│   │           ├── /galeria (Gallery)
│   │           ├── /kontakt (Contact)
│   │           ├── /rezerwacja (Booking)
│   │           ├── /konsultacja (Consultation)
│   │           ├── /admin/login (AdminLogin)
│   │           └── /admin (AdminDashboard — ProtectedRoute)
│   └── ConditionalChatWidget (lazy, hidden on /admin)
```

### Admin Dashboard (`src/pages/admin/AdminDashboard.tsx`)

17 manager pages, all lazy-loaded:
- **Dashboard** — Stats overview
- **NewsManager** — Article CRUD with AI form fill
- **StaffManager** — Team management with profile media
- **ProceduresManager** — Procedure CRUD with steps editor
- **ProcedureEditor** — Detailed procedure step builder
- **ServiceManager** — Service catalog
- **BookingManager** — Appointment management
- **PatientsManager** — Patient records + communications
- **PriceManager** — Pricing management
- **GallerySectionsManager** — Gallery sections + photo upload
- **SectionBackgroundsManager** — Per-page hero backgrounds
- **ImageManager** — General image library
- **FontManager** — Font configuration
- **ChatbotManager** — AI chatbot config + conversation logs
- **AccountSettings** — Admin account management

### Component Categories

| Category | Location | Count | Purpose |
|----------|----------|-------|---------|
| Pages | `src/pages/` | 12 public + 17 admin | Route components |
| 3D | `src/components/3d/` | 11 files | Three.js backgrounds |
| Effects | `src/components/effects/` | 10 files | Visual effects |
| Shared | `src/components/shared/` | 6 files | Reusable UI |
| Booking | `src/components/booking/` | 6 files | Booking flow |
| Icons | `src/components/icons/` | 7 files | Custom SVG icons |
| Loading | `src/components/loading/` | 2 files | Skeleton loaders |
| Core | `src/components/` | 60+ files | Feature components |

### Hooks Library (22 hooks)

| Hook | Purpose |
|------|---------|
| `useApi` | Generic API fetching with loading/error states |
| `useContactForm` | Contact form state + validation |
| `useFocusTrap` | Modal focus management |
| `useGallery` / `useGallerySections` | Gallery data fetching |
| `useIntersectionObserver` | Lazy loading trigger |
| `useKeyboardNavigation` | Keyboard event handling |
| `useNavigationScroll` | Scroll-linked navigation |
| `useNews` | News data fetching |
| `useReducedMotion` | Respects prefers-reduced-motion |
| `useSectionBackground` | Per-page background fetching |
| `useTranslatedContent` | i18n content with lang param |
| `useViewTransitions` | View Transitions API |
| `useVisualStyles` | Visual styles store consumer |
| `useHardwareCapabilities` | GPU/device detection |
| `useCarouselDrag` | Touch/mouse carousel |
| `useOptimizedScroll` | Throttled scroll handler |

---

## Performance Optimization Strategy

### Build-Time
- **Code Splitting**: All 12 public pages + 17 admin pages lazy-loaded via `lazyWithChunkRetry`
- **Tree Shaking**: Vite + Rollup removes unused exports
- **Minification**: Terser (JS), Lightning CSS (CSS)
- **Compression**: `vite-plugin-compression2` (Gzip + Brotli)
- **Bundle Analysis**: `rollup-plugin-visualizer` (`npm run build:analyze`)

### Runtime
- **Stale Chunk Recovery**: `lazyWithChunkRetry` detects failed dynamic imports after Vercel deployments, triggers one-time hard reload
- **GPU Acceleration**: Page transitions use `transform` + `opacity` only (`willChange`, `backfaceVisibility: hidden`)
- **Route Prefetching**: `prefetchAdjacentRoutes()` after navigation settles
- **Skeleton Loaders**: Route-specific skeletons (Home, Gallery, Admin, generic)
- **Conditional Rendering**: Header, Footer, Partners, ChatWidget hidden on admin routes

### Network
- **CDN**: Vercel Edge Network for static assets
- **API Caching**: `Cache-Control: no-store` on API routes (prevents stale reads)
- **TanStack Query**: Client-side cache with configurable stale times
- **Image Optimization**: WebP/AVIF in `public/Gallery/`, Sharp processing on upload

---

## Security Architecture

### HTTP Headers (`public/_headers`)
- Content-Security-Policy
- X-Frame-Options: DENY
- X-Content-Type-Options: nosniff
- Referrer-Policy: strict-origin-when-cross-origin
- Strict-Transport-Security (HSTS)

### Authentication
- JWT tokens (24h expiry) via `jsonwebtoken`
- bcrypt password hashing (10 rounds)
- Rate limiting: 10 login attempts / 15 minutes
- `requireAuth` / `requireAdmin` middleware guards

### Input Validation
- Server-side: `express-validator` on all mutation endpoints
- Client-side: Schema validation (`src/constants/schemas.ts`)
- XSS prevention: `isomorphic-dompurify` for HTML content
- CSRF: Token-based protection (`server/middleware/csrf.js`)

### Storage Security
- `STORAGE_DRIVER` env var controls blob vs local mode
- `BLOB_READ_WRITE_TOKEN` validated before blob operations
- No secrets in client bundle (enforced by build rules)

---

## Next.js Migration Architecture (`amc-next/`)

### Stack
- Next.js 15.1 + React 19 + App Router + TypeScript
- Prisma ORM (25+ models mapping all existing tables)
- next-intl (PL/EN/DE locale detection via middleware)
- Same dependencies: Zustand, Framer Motion, Three.js, Stripe, TanStack Query

### Structure
```
amc-next/
├── prisma/schema.prisma          # 25+ models (complete)
├── src/
│   ├── app/
│   │   ├── [locale]/             # 12 i18n pages (skeleton)
│   │   ├── admin/                # Login + dashboard (skeleton)
│   │   └── api/                  # 18 route handler groups
│   ├── components/               # 6 shared + 10 admin
│   ├── lib/
│   │   ├── auth.ts               # JWT helpers
│   │   ├── prisma.ts             # Prisma client singleton
│   │   ├── translations.ts       # i18n helpers
│   │   └── api-helpers.ts        # Response utilities
│   └── middleware.ts             # Locale detection
├── messages/                     # PL/EN/DE translation files
└── tailwind.config.js            # withAlpha() Safari helper
```

### Migration Parity Checklist
| Feature | Vite App | Next.js | Status |
|---------|----------|---------|--------|
| Prisma schema | N/A (raw SQL) | 25+ models | ✅ |
| Auth system | Express middleware | Route handler helpers | ✅ |
| API routes | 21 Express route files | 18 route handler groups | ⚠️ 85% |
| Public pages | 12 pages | 12 skeleton pages | ⚠️ Skeleton |
| Admin dashboard | 17 manager pages | Login + skeleton | ⚠️ 10% |
| Theme system | ThemeConfigContext | Not ported | ❌ |
| 3D background | PremiumBackground | Placeholder | ❌ |
| Shared components | 60+ components | 6 ported | ❌ |
| i18n | i18next | next-intl | ✅ |
| Build | ✅ passes | ✅ passes | ✅ |

---

## Deployment Pipeline

```
Code Push → GitHub
    ↓
GitHub Actions
    ├── ci.yml: Lint + Typecheck + Test (Vitest)
    └── lighthouse.yml: Performance audit
    ↓
Vercel Auto-Deploy
    ├── Preview (PR branches)
    └── Production (main branch)
    ↓
Runtime
    ├── Vite SPA served as static files
    ├── Express API as Vercel Serverless Functions
    ├── PostgreSQL via Neon (DATABASE_URL)
    └── File storage via Vercel Blob (STORAGE_DRIVER=blob)
```

### Environment Variables (Production)
| Variable | Purpose |
|----------|---------|
| `DATABASE_URL` | Neon PostgreSQL connection string |
| `JWT_SECRET` | JWT signing secret |
| `STORAGE_DRIVER` | `blob` (production) or `local` (dev) |
| `BLOB_READ_WRITE_TOKEN` | Vercel Blob access token |
| `OPENAI_API_KEY` | Chatbot API key (optional, can set via admin) |
| `STRIPE_SECRET_KEY` | Payment processing |
| `SENTRY_DSN` | Error tracking |

---

## Testing Strategy

### Unit Tests (Vitest)
- Component logic, utility functions, custom hooks
- Config: `vitest.config.js` (excludes `test-repo/**` and Playwright specs)
- Run: `npm test` or `npm run test:watch`

### E2E Tests (Playwright)
- `tests/admin-layout.spec.ts` — Admin dashboard layout
- `tests/booking.spec.ts` — Booking flow
- `tests/booking-slots.spec.ts` — Time slot availability
- Config: `playwright.config.ts`

### Performance Tests
- Lighthouse CI: `lighthouserc.json` (GitHub Actions)
- Bundle analysis: `npm run build:analyze`

---

**Last Updated**: February 18, 2026
**Version**: 2.0.0
