# Project Map — AMC-VISION Dependency Graph

**Purpose**: Visual dependency graph and "go-to" guide for navigating the codebase efficiently.

**Last Audited**: February 18, 2026 — all file references verified against actual codebase.

---

## 🗺 High-Level Architecture Map

```
┌──────────────────────────────────────────────────────────────────────┐
│                          USER BROWSER                                │
├──────────────────────────────────────────────────────────────────────┤
│  Next.js 15 App Router (amc-next/ — PRIMARY)                        │
│  ├── Server Components (11 locale pages, ISR 600s–86400s)           │
│  │   ├── Prisma ORM → PostgreSQL (Neon) — direct, no API hop        │
│  │   ├── generateMetadata() — SEO + hreflang alternates             │
│  │   └── HTML streamed with data pre-rendered                        │
│  │                                                                   │
│  ├── Client Islands (minimal JS)                                     │
│  │   ├── ProcedureCategoryFilter (startTransition)                   │
│  │   ├── NewsPagination (URL-based)                                  │
│  │   ├── ContactForm / ConsultationForm (useActionState)             │
│  │   └── BookingFormClient (service selector)                        │
│  │                                                                   │
│  ├── Code Splitting (next/dynamic)                                   │
│  │   ├── Static: LandingHeader (above-fold)                          │
│  │   ├── dynamic(): Footer, Partners (below-fold)                    │
│  │   ├── dynamic(ssr:false): ChatWidget, PremiumBG, Consent          │
│  │   └── React.lazy(): 10 admin managers (tab-based)                 │
│  │                                                                   │
│  ├── next-intl (PL/EN/DE, 630+ keys)                                │
│  ├── next/font/local (Inter Light/Medium/Bold)                       │
│  ├── Vercel Analytics + SpeedInsights                                │
│  └── Framer Motion (header + partners animations only)               │
├──────────────────────────────────────────────────────────────────────┤
│  Next.js API Routes (30 files, 18 endpoint groups)                   │
│  ├── Auth: Clerk + JWT (admin)                                       │
│  ├── Security: AES-256-GCM encryption, Upstash rate limiting         │
│  ├── Storage: Cloudflare R2 (AWS Sig V4)                             │
│  ├── AI: OpenAI chatbot (RAG) + Gemini form-fill                    │
│  ├── GDPR: consent, data-erasure, audit-logs                        │
│  └── Prisma ORM → PostgreSQL (Neon) — 26 models                     │
├──────────────────────────────────────────────────────────────────────┤
│  SEO & Performance                                                   │
│  ├── sitemap.ts (dynamic, 33 static + DB-driven)                    │
│  ├── robots.ts (disallow /admin/ + /api/)                            │
│  ├── StructuredData.tsx (JSON-LD MedicalClinic)                      │
│  ├── Image: AVIF > WebP, 1yr cache, optimized sizes                 │
│  └── First Load JS: ~102 KB shared, 0.2–1.8 KB per page             │
├──────────────────────────────────────────────────────────────────────┤
│  Vite + Express SPA (root / — LEGACY)                                │
│  ├── ThemeConfigContext (read-only, 150+ CSS vars)                   │
│  ├── visualStylesStore (Zustand + persist)                           │
│  └── 29 lazy-loaded routes via lazyWithChunkRetry                    │
└──────────────────────────────────────────────────────────────────────┘
```

---

## 📦 Module Dependency Tree

### Theme System Core

```
ThemeConfigContext.tsx (Read-Only State Provider)
│
├─→ themeContrast.ts (Color Conversion Helpers)
│   ├─→ hslToCssVar(color) → "210 50% 60%"
│   ├─→ hslToHex(color) → "#5b8db8"
│   └─→ hslToRgb(color) → { r, g, b }
│
├─→ themePresets.ts (Preset Definitions)
│   ├─→ themePresets object (all preset configs)
│   └─→ getDefaultTheme() → 'royal-wellness' preset
│
├─→ types/theme.ts (Type Definitions — 10KB)
│   ├─→ ThemeConfig (root interface)
│   ├─→ HSLColor { h, s, l, a? }
│   ├─→ Surfaces (baseLayer, elevatedPanel, glassmorphism)
│   ├─→ Components (navbar, footer, sidebar, cards)
│   ├─→ Stateful (hover, active, focus)
│   ├─→ Typography (headingColor, bodyColor, textShadow, barrierEffect)
│   ├─→ BackgroundEffects (solid, linear, radial, mesh, noise, svg-pattern)
│   ├─→ PremiumBackground (3D colors + fallback gradient)
│   ├─→ ExtendedPalette (13-shade beige scale)
│   ├─→ DecorativeLineColors (color1, color2)
│   ├─→ GradientGlowConfig (color1, color2, opacity, blur, spread)
│   ├─→ HeroGlassPanel (radius, maxWidth, minHeight, padding)
│   └─→ HeroLayout (carousel, LC panel, positioning)
│
├─→ localStorage (Persistence)
│   ├─→ Key: 'amc-theme-config' (full ThemeConfig JSON)
│   ├─→ Key: 'amc-active-preset' (preset ID)
│   └─→ Key: 'amc-theme-storage-version' (currently 5)
│
└─→ injectCSSVariables() (DOM Injection — 150+ vars)
    ├─→ Core palette (15 HSL vars)
    ├─→ Semantic colors (8 HSL vars)
    ├─→ Surface tokens (9 mixed vars)
    ├─→ Component tokens (20+ navbar/footer/sidebar/cards)
    ├─→ RGB variants (15 for rgba() Safari fallbacks)
    ├─→ Hex variants (6 for gradients)
    ├─→ Beige scale (39 HSL + RGB + Hex)
    ├─→ Decorative lines + gradient glow (5 vars)
    ├─→ Hero layout positioning (12+ px vars)
    ├─→ Typography + background effects (13+ vars)
    └─→ Auto dark/light class toggle
```

### Visual Styles Engine

```
visualStylesStore.ts (Zustand + persist + subscribeWithSelector)
│
├─→ Layout Sections
│   ├─→ LayoutSection[] (id, type, order, enabled, settings)
│   ├─→ SectionType: MedicalHero | DoctorCarousel | BookingGrid | ServiceCards | ...
│   └─→ SectionSettings: padding, glow, glowIntensity, columnGap, maxWidth, animation
│
├─→ Typography Scale
│   ├─→ baseSize, scaleRatio (golden/silver/major third/etc.)
│   ├─→ headingFont, bodyFont
│   ├─→ kerningH1/H2/H3/Body, opticalSize, lineHeight
│   └─→ calculateFontSize(level) — computed
│
├─→ Animation Config
│   ├─→ scrollReveal (enabled, yOffset, duration, stiffness, damping)
│   ├─→ hoverStates (cardBgFrom/To, glowColor, glowSpread, transitionDuration)
│   └─→ medicalCursor (enabled, color, size, expandScale, blurOnHover)
│
├─→ Content
│   ├─→ toneOfVoice: 'clinical' | 'warm'
│   └─→ toneDictionary (welcome, consultation, procedures, team, etc.)
│
├─→ Photo Filter (brightness, saturation, sepia, contrast)
├─→ Custom Styles (customCSS, tailwindClasses, enabled)
├─→ Nesting Guard (shadowReduction, borderOpacityIncrease)
│
└─→ localStorage 'amc-visual-styles-v2' (persisted)
```

### Backend API Structure

```
server/index.js (Express App)
│
├─→ Middleware Stack
│   ├─→ helmet (security headers)
│   ├─→ cors (CORS_ORIGIN, localhost:5173+5174)
│   ├─→ express.json() (body parser, 50MB limit)
│   ├─→ Accept-Language → req.detectedLang (pl/en/de)
│   ├─→ auth.js (JWT verification — protected routes)
│   ├─→ upload.js (Multer + STORAGE_DRIVER)
│   ├─→ csrf.js (CSRF protection)
│   └─→ express-rate-limit (auth: 10/15min)
│
├─→ Routes (21 files)
│   ├─→ /api/auth (login, register)
│   ├─→ /api/staff (CRUD + ?lang= translations)
│   ├─→ /api/news (CRUD + slug lookup + ?lang=)
│   ├─→ /api/procedures (CRUD + steps + ?lang=)
│   ├─→ /api/services (CRUD + ?lang=)
│   ├─→ /api/bookings (CRUD + time slots + calendar)
│   ├─→ /api/patients (CRUD + communications)
│   ├─→ /api/payments (Stripe intents + webhooks)
│   ├─→ /api/gallery-sections (sections + photo upload)
│   ├─→ /api/images (upload + CRUD)
│   ├─→ /api/section-backgrounds (per-page backgrounds)
│   ├─→ /api/settings (site settings + theme presets + fonts)
│   ├─→ /api/specialties (CRUD)
│   ├─→ /api/translations (CRUD + Gemini auto-translate)
│   ├─→ /api/chatbot (message + config + conversations)
│   ├─→ /api/ai (form fill + schemas)
│   ├─→ /api/contact (email via nodemailer)
│   ├─→ /api/dashboard (stats aggregation)
│   ├─→ /api/data (export/import)
│   └─→ /api/profiles-media (profile + desc photos)
│
├─→ Controllers (23 files)
│   ├─→ authController.js — Login, register, admin management
│   ├─→ staffController.js — Staff CRUD with translations (26KB)
│   ├─→ proceduresController.js — Procedures CRUD with steps (21KB)
│   ├─→ bookingsController.js — Booking flow + time slots (23KB)
│   ├─→ chatbotController.js — RAG chatbot with OpenAI (43KB)
│   ├─→ patientsController.js — Patient records + comms (14KB)
│   ├─→ aiFormController.js — Gemini form-fill (16KB)
│   ├─→ newsController.js — News CRUD with translations
│   ├─→ servicesController.js — Service catalog
│   ├─→ gallerySectionsController.js — Gallery management
│   ├─→ paymentsController.js — Stripe integration
│   ├─→ translationsController.js — i18n + Gemini auto-translate
│   ├─→ themePresetsController.js — Theme preset CRUD
│   ├─→ sectionBackgroundsController.js — Per-page backgrounds
│   ├─→ profilesMediaController.js — Staff profile photos
│   ├─→ specialtiesController.js — Specialty management
│   ├─→ imagesController.js — Image library
│   ├─→ settingsController.js — Site settings key-value
│   ├─→ dashboardController.js — Admin stats
│   ├─→ dataController.js — Data export/import
│   ├─→ contactController.js — Email sending
│   ├─→ procedureStepsController.js — Procedure step builder
│   └─→ apiController.js — Health check
│
└─→ Database (PostgreSQL — Neon)
    ├─→ config/database.js — Idempotent DDL + seeding
    └─→ 25+ tables (see ARCHITECTURE.md for full list)
```

### Storage System

```
server/middleware/upload.js (Multer + Dual Storage)
│
├─→ Environment Check
│   └─→ STORAGE_DRIVER = 'blob' | 'local'
│
├─→ Blob Mode (Production)
│   ├─→ @vercel/blob SDK
│   ├─→ BLOB_READ_WRITE_TOKEN env var (validated)
│   ├─→ Returns: https://[blob-id].vercel-storage.com/[filename]
│   └─→ Auto-cleanup on overwrites
│
└─→ Local Mode (Development)
    ├─→ Saves to public/uploads/[category]/
    ├─→ Returns: /uploads/[category]/[filename]
    ├─→ Served via Express static middleware
    └─→ Migration: npm run migrate:media:blob
```

---

## 🎯 Quick Navigation Guide

### "If you need to..." → "Go to..."

#### Theme Customization
| Task | Primary File | Dependencies |
|------|-------------|-------------|
| Change preset colors | `src/data/themePresets.ts` | Bump `THEME_STORAGE_VERSION` in `ThemeConfigContext.tsx` |
| Add new CSS variable | `src/contexts/ThemeConfigContext.tsx` → `injectCSSVariables()` | `src/types/theme.ts` (add to interface) |
| Add new theme token | `src/types/theme.ts` (interface) | `ThemeConfigContext.tsx` (inject) + `themePresets.ts` (defaults) |
| Color conversion | `src/utils/themeContrast.ts` | — |
| Change visual layout | `src/stores/visualStylesStore.ts` | — |
| Change typography scale | `src/stores/visualStylesStore.ts` → `setTypography()` | — |

#### Content Management
| Task | Primary File | Backend Route |
|------|-------------|--------------|
| Add news article | `src/pages/admin/NewsManager.tsx` | `POST /api/news` |
| Upload gallery image | `src/pages/admin/GallerySectionsManager.tsx` | `POST /api/gallery-sections/:id/images` |
| Add staff member | `src/pages/admin/StaffManager.tsx` | `POST /api/staff` |
| Change page background | `src/pages/admin/SectionBackgroundsManager.tsx` | `POST /api/section-backgrounds/:pageKey` |
| Manage procedures | `src/pages/admin/ProceduresManager.tsx` | `POST /api/procedures` |
| Configure chatbot | `src/pages/admin/ChatbotManager.tsx` | `PUT /api/chatbot/config` |
| Manage patients | `src/pages/admin/PatientsManager.tsx` | `POST /api/patients` |
| Manage bookings | `src/pages/admin/BookingManager.tsx` | `POST /api/bookings` |

#### Database Operations
| Task | Primary File | Notes |
|------|-------------|-------|
| Add new table | `server/config/database.js` → `initDatabase()` | Use idempotent `CREATE IF NOT EXISTS` |
| Seed default data | `server/data/[entity]-seed.json` | Import in `database.js` |
| Migration | `database.js` (DDL runs on every start) | No skip on existing schema |
| Query data | `server/controllers/[entity]Controller.js` | Use parameterized queries |
| Prisma schema | `amc-next/prisma/schema.prisma` | `npx prisma db push` |

#### Deployment
| Task | Where | Notes |
|------|-------|-------|
| Set env vars | Vercel Dashboard → Settings → Environment | `JWT_SECRET`, `DATABASE_URL`, etc. |
| Switch storage mode | `STORAGE_DRIVER=blob` (prod) / `local` (dev) | Requires `BLOB_READ_WRITE_TOKEN` if blob |
| Migrate legacy media | `npm run migrate:media:blob` | Rewrites DB `/uploads` → Blob URLs |
| Deploy to production | Push to `main` branch | Auto-deploys via Vercel |

#### Debugging
| Issue | Check File | Common Causes |
|-------|-----------|---------------|
| Theme not loading | `ThemeConfigContext.tsx` | `THEME_STORAGE_VERSION` mismatch, malformed localStorage |
| CSS vars missing | `ThemeConfigContext.tsx` → `injectCSSVariables()` | Missing fallback in `BEIGE_DEFAULTS` |
| Upload fails | `server/middleware/upload.js` | Missing `BLOB_READ_WRITE_TOKEN`, wrong `STORAGE_DRIVER` |
| Admin can't login | `server/middleware/auth.js` | JWT_SECRET mismatch, rate limited, no admin exists |
| API 500 errors | `server/config/database.js` | DB connection failed, table missing |
| Stale chunks | `src/App.tsx` → `lazyWithChunkRetry` | New deployment, browser cached old chunks |
| Theme flash | `ThemeConfigContext.tsx` | `injectCSSVariables` moved from `useLayoutEffect` to `useEffect` |

---

## 🔗 Critical File Relationships

### Theme Load Flow (Read-Only)
```
App mounts → ThemeConfigProvider
    ↓
loadThemeFromStorage()
    ├─→ Check THEME_STORAGE_VERSION (5) — bust stale cache
    ├─→ Parse localStorage 'amc-theme-config'
    ├─→ Validate: colors.primary + colors.background exist
    ├─→ Version check: stored vs preset version
    └─→ Fallback: getDefaultTheme() → 'royal-wellness'
    ↓
useLayoutEffect → injectCSSVariables(theme)
    └─→ 150+ CSS custom properties on document.documentElement.style
    ↓
Theme applied before first paint (no flash)
```

### Upload & Storage Flow
```
Admin uploads file (FormData)
    ↓
Express receives multipart/form-data
    ↓
upload.js middleware
    ↓
Check process.env.STORAGE_DRIVER
    ↓
If 'blob':
    ├─→ Validate BLOB_READ_WRITE_TOKEN
    ├─→ Upload to Vercel Blob
    ├─→ Return CDN URL (https://...)
    └─→ Save URL to PostgreSQL
If 'local':
    ├─→ Save to public/uploads/[category]/
    ├─→ Return relative URL (/uploads/...)
    └─→ Save URL to PostgreSQL
```

### Admin Auth Flow
```
POST /api/auth/login {email, password}
    ↓
express-rate-limit (10/15min)
    ↓
authController.login()
    ├─→ Query admin_users by email
    ├─→ bcrypt.compare(password, hash)
    └─→ jwt.sign({id, email, role}, JWT_SECRET)
    ↓
Return {token, user}
    ↓
Frontend: localStorage.setItem('auth_token', token)
    ↓
Subsequent requests: Authorization: Bearer <token>
    ↓
auth.js middleware
    ├─→ jwt.verify(token, JWT_SECRET)
    └─→ Attach req.user
    ↓
Protected route handler
```

### Lazy Loading + Chunk Recovery
```
Route navigation → lazyWithChunkRetry(importFn)
    ↓
Dynamic import attempt
    ├─→ Success → Render component
    └─→ Chunk error (stale deployment)
        ├─→ Check sessionStorage 'chunk_reload_attempted'
        ├─→ If not attempted → Hard reload (one-time)
        └─→ If already attempted → Throw → ErrorBoundary
```

---

## 📊 Import Frequency Map (Most-Used Modules)

| Module | Imported By | Usage |
|--------|------------|-------|
| `ThemeConfigContext.tsx` | ~30 components | Global theme state via `useThemeConfig()` |
| `src/types/theme.ts` | ~25 files | ThemeConfig, HSLColor type definitions |
| `adminApi.ts` | ~20 admin pages | All admin API methods (42KB) |
| `api.ts` | ~12 public pages | Public API methods |
| `errorTracking.ts` | ~15 components | Error logging |
| `themeContrast.ts` | 2 files | HSL color conversion |
| `visualStylesStore.ts` | ~5 files | Layout/typography/animation state |

---

## 🧩 Component Composition Patterns

### App Shell
```
App.tsx
├── HelmetProvider
├── ErrorBoundary (global)
├── BrowserRouter
│   ├── ScrollToTop + LoadingOverlay
│   ├── PremiumBackground (Three.js, lazy, ErrorBoundary-wrapped)
│   ├── ConditionalHeader (hidden on /admin)
│   ├── AnimatedRoutes
│   │   ├── AnimatePresence (mode="wait")
│   │   ├── motion.div (pageVariants: opacity + y transform)
│   │   ├── ErrorBoundary (per-route)
│   │   ├── Suspense (route-specific skeletons)
│   │   └── PublicContent (Partners + Footer, hidden on /admin)
│   │       └── Routes (12 public + 2 admin)
│   └── ConditionalChatWidget (lazy, hidden on /admin)
```

### Admin Dashboard Layout
```
AdminDashboard.tsx
├── Sidebar Navigation (17 tabs)
│   ├── Dashboard (stats)
│   ├── News Manager
│   ├── Staff Manager
│   ├── Procedures Manager
│   ├── Procedure Editor
│   ├── Service Manager
│   ├── Booking Manager
│   ├── Patients Manager
│   ├── Price Manager
│   ├── Gallery Sections Manager
│   ├── Section Backgrounds Manager
│   ├── Image Manager
│   ├── Font Manager
│   ├── Chatbot Manager
│   └── Account Settings
└── Main Content Area
    └── {activeTab component} (lazy-loaded)
```

---

## 🔄 State Management Responsibility Matrix

| State Type | Manager | Scope | Persistence |
|------------|---------|-------|-------------|
| Global theme (colors, surfaces, components) | ThemeConfigContext (Context) | App-wide | localStorage `amc-theme-config` |
| Visual styles (layout, typography, animation) | visualStylesStore (Zustand) | App-wide | localStorage `amc-visual-styles-v2` |
| Font settings | FontSettingsContext (Context) | App-wide | localStorage |
| Admin auth | localStorage + ProtectedRoute | App-wide | localStorage `auth_token` |
| Server data (news, staff, etc.) | TanStack Query | Per-query | Cache (5min stale) |
| Form state | Local useState | Component | None |
| i18n language | i18next + localStorage | App-wide | localStorage |
| Route state | React Router | App-wide | URL |

---

## 🛠 Build & Bundle Structure

### Next.js (Primary — `amc-next/`)
```
npx prisma generate && npx next build
    ↓
Next.js processes src/app/
    ├─→ Server Components rendered at build time (SSG) or request time (ISR/Dynamic)
    ├─→ Client islands bundled as separate chunks
    ├─→ next/dynamic splits below-fold components (Footer, Partners, Chat, etc.)
    ├─→ React.lazy() splits admin managers (10 tab-based chunks)
    ├─→ optimizePackageImports tree-shakes lucide-react, framer-motion
    ├─→ Image optimization: AVIF > WebP, 1yr cache
    └─→ Compression enabled (compress: true)
    ↓
Output: .next/
    ├─→ Static HTML for SSG pages (3 locales × 11 pages)
    ├─→ ISR cache for data-driven pages
    ├─→ _next/static/ (immutable JS/CSS chunks)
    │   ├─→ Shared JS: ~102 KB (First Load)
    │   └─→ Per-page JS: 0.2–1.8 KB
    └─→ Serverless functions for API routes + dynamic pages

Route types in build output:
    ○  (Static)   — prerendered as static content (robots.txt, sitemap.xml)
    ●  (SSG)      — prerendered with generateStaticParams (locale pages)
    ƒ  (Dynamic)  — server-rendered on demand (API routes, rezerwacja, konsultacja)
```

### Vite (Legacy — root `/`)
```
npm run build
    ↓
Output: dist/
    ├─→ index-[hash].js (main bundle)
    ├─→ vendor-[hash].js (third-party)
    ├─→ [route]-[hash].js (lazy-loaded chunks × 29)
    └─→ index-[hash].css (~110 KB)
```

---

## 🎨 Theme Token Hierarchy

```
ThemeConfig (src/types/theme.ts)
│
├─→ colors (HSLColor × 15)
│   ├─→ primary, primaryForeground
│   ├─→ secondary, secondaryForeground
│   ├─→ accent, accentForeground
│   ├─→ warm, warmForeground
│   ├─→ background, foreground
│   ├─→ muted, mutedForeground
│   ├─→ border, card, cardForeground
│
├─→ semantic (HSLColor × 8)
│   ├─→ success/Foreground, warning/Foreground
│   └─→ error/Foreground, info/Foreground
│
├─→ surfaces
│   ├─→ baseLayer (color, opacity)
│   ├─→ elevatedPanel (color, opacity, blur, elevation)
│   └─→ glassmorphism (color, opacity, blur, borderOpacity, saturation)
│
├─→ components
│   ├─→ navbar (background, blur, text, borderColor, borderGlow)
│   ├─→ footer (background, text, borderColor)
│   ├─→ sidebar (background, text, activeItem)
│   └─→ cards (background, text, borderColor, borderGlow, barrierShadow)
│
├─→ stateful (hover, active, focus ring)
├─→ typography (headingColor, bodyColor, linkColor, textShadow, barrierEffect)
├─→ backgroundEffects (solid | linear | radial | mesh | noise | svg-pattern)
├─→ premiumBackground (3D colors: light, mid, dark, warm + fallback gradient)
├─→ extendedPalette (13-shade beige scale)
├─→ decorativeLines (color1, color2)
├─→ gradientGlow (color1, color2, opacity, blur, spread)
├─→ heroGlassPanel (radius, maxWidth, minHeight, padding)
└─→ heroLayout (carousel, LC panel, positioning)

CSS Output (ThemeConfigContext.tsx → injectCSSVariables)
├─→ --primary, --secondary, --accent, --warm (HSL)
├─→ --primary-rgb, --accent-rgb, etc. (RGB tuples)
├─→ --primary-hex, --accent-hex, etc. (Hex)
├─→ --beige-richest through --beige-ebony (HSL + RGB + Hex)
├─→ --line-color-1-hex, --line-color-2-hex
├─→ --glow-color-1-hex, --glow-color-2-hex, --glow-opacity
├─→ --glass-radius, --glass-panel-max-width, etc.
├─→ --heading-color, --text-shadow, --barrier-effect
└─→ --bg-effect, --bg-noise-opacity, etc.
```

---

**Last Updated**: February 18, 2026
**Complexity Score**: High (dual-app architecture + advanced theme system)
**Onboarding Time**: 2-3 days (with this map: <1 day)
