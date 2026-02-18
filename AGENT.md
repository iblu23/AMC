# AMC-VISION Agent Configuration

**Last Audited**: February 18, 2026 — all file references verified against actual codebase.

## Workspace Overview

**Project**: AMC-VISION (Art Medical Center Website)
**Type**: Luxury medical aesthetics website with advanced theme system
**Stack**: React 18 + TypeScript + Vite + Express + PostgreSQL (Neon)
**Migration**: Next.js 15 + Prisma ORM (`amc-next/` — ✅ complete, ready for production deploy)
**Deployment**: Vercel (SPA + Serverless API) + Neon (PostgreSQL)

## Agent Skills & Capabilities

### 🎨 Theme System
- **Read-Only ThemeConfigContext**: 150+ CSS custom properties injected via `useLayoutEffect` before first paint
- **HSL Color Helpers**: `themeContrast.ts` provides `hslToCssVar`, `hslToHex`, `hslToRgb`
- **Preset System**: Hardcoded presets in `themePresets.ts` + backend `theme_presets` table (16 built-in)
- **Visual Styles Engine**: Zustand store (`visualStylesStore.ts`) for layout sections, typography scale, animation config, photo filters, tone of voice
- **Extended Beige Palette**: 13-shade scale with HSL + RGB + Hex variants and hardcoded fallbacks
- **Auto Dark/Light**: Background lightness toggle (`theme-dark-bg` / `theme-light-bg` classes)

### 🏗️ Architecture Expertise
- **Lazy Loading**: `lazyWithChunkRetry` for all 29 routes with stale chunk recovery
- **Page Transitions**: Framer Motion `AnimatePresence` with GPU-accelerated variants
- **Multi-layer Caching**: TanStack Query → Memory → localStorage → Service Worker
- **Performance Monitoring**: Web Vitals (FCP, LCP, CLS, FID, INP, TTFB)
- **Error Tracking**: Sentry + multi-level ErrorBoundary (global + per-route + per-component)
- **Accessibility**: WCAG 2.1 AA, skip-to-content, focus traps, keyboard navigation
- **SEO**: Dynamic meta tags, JSON-LD structured data, hreflang (PL/EN/DE)

### 🔧 Backend Integration
- **Database**: PostgreSQL (Neon) with 25+ tables, idempotent DDL in `database.js`
- **File Storage**: Dual-mode via `STORAGE_DRIVER` (blob | local) with migration scripts
- **API**: 21 route files, 23 controllers, RESTful with validation + rate limiting
- **Auth**: JWT (24h) + bcrypt + express-rate-limit (10/15min)
- **AI**: OpenAI chatbot (RAG) + Gemini form-fill (staff, procedures, news, services)
- **i18n**: Content translations with `?lang=` param + Gemini auto-translate

### 🚀 Performance Optimization
- **Code Splitting**: All pages lazy-loaded, heavy shell components (PremiumBackground, Partners, Footer) also lazy
- **Bundle Analysis**: `rollup-plugin-visualizer` (`npm run build:analyze`)
- **Compression**: `vite-plugin-compression2` (Gzip + Brotli)
- **Image Optimization**: Sharp processing, WebP/AVIF in `public/Gallery/`
- **Route Prefetching**: `prefetchAdjacentRoutes()` after navigation settles

## Agent Rules & Guidelines

### 📋 Development Workflow
1. **Always read existing files** before making changes to understand context
2. **Use parallel tool calls** for maximum efficiency
3. **Prefer minimal edits** — single-line changes when sufficient
4. **Test thoroughly** — Vitest for unit tests, Playwright for E2E
5. **Follow existing patterns** — maintain consistency with established code style
6. **Never reference deleted files** — see "Deleted Files" section below

### 🎯 Code Quality Standards
- **TypeScript First**: All new code must have proper type definitions
- **No `any`**: Use `unknown` + type guards (one approved exception in `lazyWithChunkRetry`)
- **Component Composition**: Prefer composition over inheritance
- **State Management**: Zustand for visual styles, Context for theme/fonts
- **Error Boundaries**: Wrap risky operations with proper error handling
- **Default Exports**: Required for lazy-loaded pages/components

### 🔒 Security Requirements
- **Input Validation**: Client-side schemas + server-side `express-validator`
- **XSS Prevention**: `isomorphic-dompurify` for HTML content
- **Secrets**: Never expose `JWT_SECRET`, `DATABASE_URL`, `BLOB_READ_WRITE_TOKEN`, `OPENAI_API_KEY` to client
- **Storage**: Use `STORAGE_DRIVER` env var, never hardcode `process.env.VERCEL`

### 🎨 Theme System Rules
- **Read-Only**: ThemeConfigContext exposes no mutation methods at runtime
- **useLayoutEffect**: CSS variable injection must stay synchronous (prevents flash)
- **Version Gate**: Bump `THEME_STORAGE_VERSION` when changing preset schemas
- **Beige Fallbacks**: Never remove `BEIGE_DEFAULTS` — breaks glow/gradient CSS vars
- **HSL Helpers**: Use `themeContrast.ts` for all color conversions

## Key File Locations

### 🎨 Theme System (CURRENT — verified Feb 18, 2026)
```
src/
├── contexts/ThemeConfigContext.tsx     # Read-only theme state, 150+ CSS var injection
├── contexts/FontSettingsContext.tsx    # Font family settings
├── utils/themeContrast.ts             # HSL→CSS/Hex/RGB conversion helpers
├── data/themePresets.ts               # Preset definitions + getDefaultTheme()
├── types/theme.ts                     # ThemeConfig interface (10KB, all sub-types)
└── stores/visualStylesStore.ts        # Layout/typography/animation (Zustand + persist)
```

### 🏗️ Core Architecture
```
src/
├── App.tsx                             # Router, providers, lazy loading, transitions
├── main.tsx                            # Entry point, ThemeConfigProvider wrapping
├── index.css                           # Global CSS (110KB, all theme utilities)
├── hooks/                              # 22 custom hooks
│   ├── useFocusTrap.ts                # Modal focus management
│   ├── useKeyboardNavigation.ts       # Keyboard event handling
│   ├── useSectionBackground.ts        # Per-page background fetching
│   ├── useTranslatedContent.ts        # i18n content with lang param
│   └── useVisualStyles.ts             # Visual styles store consumer
├── utils/                              # 27 utility files
│   ├── accessibility.ts               # WCAG compliance (22KB)
│   ├── performance.ts                  # Performance monitoring
│   ├── errorTracking.ts               # Error logging & Sentry
│   ├── networkOptimization.ts         # Debounce, throttle, retry
│   ├── prefetchRoutes.ts             # Adjacent route prefetching
│   └── structuredData.ts             # JSON-LD schemas
├── components/SEO.tsx                  # Meta tags & structured data
├── components/ErrorBoundary.tsx       # Multi-level error boundary (17KB)
├── services/adminApi.ts               # All admin API methods (42KB)
├── services/api.ts                     # Public API methods
└── lib/sentry.ts                       # Error tracking configuration
```

### 🔧 Backend System
```
server/
├── index.js                            # Express app (10KB)
├── config/database.js                  # PostgreSQL DDL + seeding
├── controllers/                        # 23 API controllers
│   ├── chatbotController.js           # RAG chatbot (43KB, largest)
│   ├── staffController.js             # Staff CRUD (27KB)
│   ├── proceduresController.js        # Procedures CRUD (21KB)
│   └── [20 more controllers]
├── middleware/
│   ├── auth.js                        # JWT verification
│   ├── upload.js                      # Dual-mode storage (blob/local)
│   └── csrf.js                        # CSRF protection
├── routes/                             # 21 route files
└── data/                               # Seed data
```

### 🔄 Next.js Migration (`amc-next/`) — ✅ COMPLETE
```
amc-next/
├── prisma/schema.prisma               # 26 models (all tables incl. ThemePreset)
├── src/
│   ├── app/
│   │   ├── api/                       # 30 route files across 18 endpoint groups
│   │   │   ├── auth/                  # login, register, me
│   │   │   ├── staff/, news/, procedures/  # Full CRUD + [id] detail
│   │   │   ├── bookings/              # CRUD + available-slots
│   │   │   ├── payments/              # Stripe integration
│   │   │   ├── patients/              # CRUD
│   │   │   ├── chatbot/               # RAG message, status, config
│   │   │   ├── ai/                    # fill-form, fill-form-multilingual, form-schemas
│   │   │   ├── settings/              # site settings + theme-presets CRUD + active
│   │   │   ├── gallery-sections/      # Gallery read
│   │   │   ├── images/                # Image listing
│   │   │   ├── profiles-media/        # Entity media
│   │   │   ├── section-backgrounds/   # Page backgrounds
│   │   │   ├── dashboard/stats/       # Admin dashboard stats
│   │   │   ├── translations/          # Content translations
│   │   │   ├── contact/               # Contact form
│   │   │   ├── services/              # Services listing
│   │   │   └── specialties/           # Specialties listing
│   │   ├── [locale]/                  # 12 pages + 2 detail pages
│   │   │   ├── page.tsx               # Home
│   │   │   ├── zespol/                # Staff
│   │   │   ├── zabiegi/               # Procedures + [slug] detail
│   │   │   ├── aktualnosci/           # News + [slug] detail
│   │   │   ├── cennik/                # Price list
│   │   │   ├── galeria/               # Gallery2
│   │   │   ├── kontakt/               # Contact
│   │   │   ├── rezerwacja/            # Booking
│   │   │   ├── konsultacja/           # Consultation
│   │   │   ├── nasze-centrum/         # Our Center
│   │   │   └── dla-pacjentow/         # For Patients
│   │   └── admin/                     # Admin login + dashboard
│   ├── components/
│   │   ├── LandingHeader.tsx          # Responsive header + language switcher
│   │   ├── Footer.tsx                 # Navigation + contact + social
│   │   ├── ChatWidget.tsx             # AI chat bubble (dynamic import)
│   │   ├── Partners.tsx               # Logo grid with scroll animation
│   │   ├── PremiumBackground.tsx      # Gradient background (dynamic import)
│   │   ├── LocaleShell.tsx            # Layout wrapper
│   │   └── admin/                     # 10 manager components
│   │       ├── AdminShell.tsx         # Sidebar + tab navigation
│   │       ├── StaffManager.tsx       # Staff CRUD
│   │       ├── ProceduresManager.tsx  # Procedures CRUD
│   │       ├── NewsManager.tsx        # News CRUD
│   │       ├── BookingsManager.tsx    # Bookings management
│   │       ├── PatientsManager.tsx    # Patient records
│   │       ├── GalleryManager.tsx     # Gallery sections
│   │       ├── ChatbotManager.tsx     # AI chatbot config
│   │       ├── SettingsManager.tsx    # Site settings
│   │       └── DashboardOverview.tsx  # Stats overview
│   ├── lib/                           # auth, prisma, translations, api-helpers
│   ├── i18n/request.ts                # next-intl request config
│   └── middleware.ts                  # Locale detection middleware
├── messages/                          # PL/EN/DE (630+ keys each)
├── public/                            # fonts, partners, favicon
├── vercel.json                        # Deployment config (no-store API cache)
└── Build: ✅ passes cleanly
```

## ⚠️ Deleted Files (DO NOT REFERENCE)

These files existed in earlier versions but have been **removed**:
```
❌ src/utils/oklchStyleResolver.ts      → Use src/utils/themeContrast.ts
❌ src/utils/designTokenSync.ts         → No auto-derivation engine exists
❌ src/store/themeEditorStore.ts        → Use src/stores/visualStylesStore.ts
❌ src/data/siteMapHierarchy.ts         → Removed
❌ src/components/theme-editor/         → Entire directory removed
❌ src/pages/ThemeEditor.tsx            → Removed (no /theme-editor route)
❌ src/utils/themeEnforcer.ts           → Deprecated and removed
```

## Common Agent Tasks

### 🎨 Theme Development
- Add new CSS variables → `ThemeConfigContext.tsx` → `injectCSSVariables()`
- Create new presets → `themePresets.ts` + bump `THEME_STORAGE_VERSION`
- Add new theme tokens → `types/theme.ts` (interface) + `ThemeConfigContext.tsx` (inject) + `themePresets.ts` (defaults)
- Modify visual layout → `visualStylesStore.ts`

### 🏗️ Feature Development
- Add new pages → Create in `src/pages/`, add lazy import + route in `App.tsx`
- New API endpoints → Controller in `server/controllers/`, route in `server/routes/`, register in `server/routes/api.js`
- Admin features → Manager page in `src/pages/admin/`, add tab in `AdminDashboard.tsx`
- i18n content → Add `?lang=` support in controller, use `useTranslatedContent` hook

### 🚀 Optimization Tasks
- Bundle analysis → `npm run build:analyze`
- Lazy loading → Use `lazyWithChunkRetry` pattern from `App.tsx`
- Image optimization → WebP/AVIF, Sharp processing on upload
- API caching → TanStack Query with appropriate stale times

### 🔄 Next.js Production Deploy Tasks
- Set `DATABASE_URL` in Vercel environment variables (existing Neon DB)
- Set `JWT_SECRET`, `STORAGE_DRIVER=blob`, `BLOB_READ_WRITE_TOKEN` in Vercel
- Set `OPENAI_API_KEY` (chatbot), `GEMINI_API_KEY` (AI form fill), `STRIPE_SECRET_KEY` (payments)
- Run `npx prisma db push` to sync schema with production DB
- Verify all API endpoints return expected responses
- Port theme system (ThemeConfigContext → Next.js client component) for full theme editor parity

## Testing & Verification

### 🧪 Test Commands
```bash
npm test                    # Vitest unit tests
npm run test:watch          # Vitest watch mode
npm run test:coverage       # Coverage report
npm run typecheck           # TypeScript check
npm run lint                # ESLint
npm run format:check        # Prettier check
npm run build:analyze       # Bundle size analysis
```

### 🔍 Verification Tools
- **Vitest**: Unit tests (`vitest.config.js`, excludes `test-repo/**`)
- **Playwright**: E2E tests (`playwright.config.ts`, `tests/` directory)
- **Lighthouse CI**: `lighthouserc.json` (GitHub Actions)
- **TypeScript**: `tsconfig.json` strict mode

## Deployment & Environment

### 🌍 Environment Variables
```bash
# Core
NODE_ENV=development|production
PORT=3000

# Database
DATABASE_URL=postgresql://...

# Storage
STORAGE_DRIVER=local|blob
BLOB_READ_WRITE_TOKEN=...

# Authentication
JWT_SECRET=...

# AI Services
OPENAI_API_KEY=...          # Chatbot (also configurable via admin UI)

# Payments
STRIPE_SECRET_KEY=...
STRIPE_PUBLISHABLE_KEY=...

# Monitoring
SENTRY_DSN=...
VERCEL_ANALYTICS_ID=...
```

### 🚀 Deployment
- **Vercel**: Auto-deploy on push to `main` (SPA + Serverless API)
- **Neon**: PostgreSQL database (shared between Vite app and Next.js migration)
- **Local Dev**: `npm run dev:all` (Vite + Express concurrently)

---

**Last Updated**: February 18, 2026
**Version**: 3.1.0
**Agent**: Cascade
