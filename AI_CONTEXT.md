# AI Context File — AMC-VISION

**Purpose**: This file provides AI assistants with project-specific rules, patterns, and architectural constraints to maintain consistency and prevent breaking changes.

**Last Audited**: February 18, 2026 — all file references verified against actual codebase.

---

## 🏗 Dual-App Architecture

AMC-VISION currently operates as **two co-located applications**:

1. **Vite + Express SPA** (`/` root) — Production app, fully functional
2. **Next.js 15 App Router** (`/amc-next/`) — Migration target, partially complete

Both share the same PostgreSQL database (Neon) and Vercel Blob storage.

---

## 🚨 CRITICAL RULES (NEVER VIOLATE)

### 1. Theme System Integrity (S5 - System Breaking)

**ThemeConfigContext is Read-Only at Runtime**
- ✅ Theme loaded from localStorage on mount, CSS vars injected via `useLayoutEffect`
- ✅ Color math uses HSL helpers in `src/utils/themeContrast.ts` (`hslToCssVar`, `hslToHex`, `hslToRgb`)
- ❌ DO NOT mutate theme state after initialization (no `setTheme` exposed)
- ✅ Preset switching requires localStorage update + page reload
- **File**: `src/contexts/ThemeConfigContext.tsx`

**CSS Variable Injection Must Stay Synchronous**
- ✅ `injectCSSVariables()` runs in `useLayoutEffect` (before paint)
- ✅ Generates 150+ CSS custom properties (HSL, RGB, Hex formats)
- ❌ DO NOT move to `useEffect` (causes theme flash on load)
- **File**: `src/contexts/ThemeConfigContext.tsx`

**Extended Beige Palette Must Have Fallbacks**
- ✅ 13-shade beige scale with HSL, RGB, and Hex variants
- ✅ `BEIGE_DEFAULTS` hardcoded fallback when `extendedPalette` is missing
- ❌ DO NOT remove fallback — breaks glow/gradient CSS variables
- **File**: `src/contexts/ThemeConfigContext.tsx`

### 2. Architecture Lock (S5 - System Breaking)

**State Management is Fixed**
- ✅ Zustand for visual styles & layout (`src/stores/visualStylesStore.ts`)
- ✅ React Context for global theme (`src/contexts/ThemeConfigContext.tsx`)
- ✅ React Context for font settings (`src/contexts/FontSettingsContext.tsx`)
- ❌ FORBIDDEN: Redux, MobX, Recoil, Jotai
- **Reason**: Prevents unnecessary re-renders; Zustand persists to localStorage

**Storage Driver Pattern Must Persist**
- ✅ Dual-mode: `STORAGE_DRIVER=blob` OR `STORAGE_DRIVER=local`
- ❌ DO NOT replace with hardcoded `process.env.VERCEL` checks
- ✅ Vercel Blob for production, local filesystem for dev
- **File**: `server/middleware/upload.js`

### 3. Type Safety (S4 - Critical)

**No `any` Type in New Code**
- ❌ FORBIDDEN: `: any`, `as any`
- ✅ Use `unknown` and type guards
- ✅ Shared types in `src/types/theme.ts` (ThemeConfig, HSLColor, surfaces, components, etc.)
- **Exception**: `lazyWithChunkRetry` in `App.tsx` has one approved `any` for dynamic import

### 4. Security (S5 - System Breaking)

**Never Expose Server Secrets to Client**
- ❌ FORBIDDEN in frontend: `JWT_SECRET`, `DATABASE_URL`, `BLOB_READ_WRITE_TOKEN`, `OPENAI_API_KEY`
- ✅ Only expose via environment-specific runtime checks
- ✅ Server-side validation ALWAYS required
- **Files**: `server/index.js`, `api/index.js`

### 5. Accessibility (S5 - System Breaking)

**WCAG 2.1 AA Compliance is Mandatory**
- ✅ Text contrast ratio ≥ 4.5:1 (normal), ≥ 3:1 (large)
- ✅ Auto dark/light class toggle based on background lightness (`theme-dark-bg` / `theme-light-bg`)
- ✅ Skip-to-content link in `App.tsx`
- ✅ Focus trap hooks: `useFocusTrap.ts`, `useKeyboardNavigation.ts`
- **File**: `src/utils/accessibility.ts`

---

## 📋 Coding Conventions

### Component Patterns
```typescript
// ✅ CORRECT: Default exports for lazy-loaded pages/components
export default function PageName() { }

// ✅ CORRECT: Named exports for shared utilities
export function useCustomHook() { }

// ✅ CORRECT: Functional components only
export function ComponentName() { }

// ❌ WRONG: No class components
export class ComponentName extends React.Component { }
```

### File Naming
- Components: `PascalCase.tsx` (e.g., `LandingHeader.tsx`)
- Utilities: `camelCase.ts` (e.g., `themeContrast.ts`)
- Stores: `camelCase.ts` (e.g., `visualStylesStore.ts`)
- Types: `camelCase.ts` (e.g., `theme.ts`)
- Constants: `UPPER_SNAKE_CASE` inside files

### Import Order
```typescript
// 1. React / React Router
import { useState, useEffect } from 'react';
import { useLocation } from 'react-router-dom';

// 2. Third-party
import { motion } from 'framer-motion';

// 3. Internal - Absolute paths (@/ alias)
import { useThemeConfig } from '@/contexts/ThemeConfigContext';
import { useVisualStylesStore } from '@/stores/visualStylesStore';

// 4. Relative paths
import { helper } from './utils';

// 5. Types (import type)
import type { ThemeConfig } from '@/types/theme';
```

### State Management Rules
- **Zustand** (`visualStylesStore`): Layout sections, typography scale, animation config, photo filters, tone of voice — persisted to localStorage
- **Context** (`ThemeConfigContext`): Global theme colors/surfaces/components — persisted to localStorage
- **Context** (`FontSettingsContext`): Font family settings
- **TanStack Query**: Server state (API calls with caching)
- **Local state**: Component-specific UI state

---

## 🗂 Module Responsibilities

### Theme System (Current)
| Module | Responsibility | Do NOT |
|--------|---------------|---------|
| `src/contexts/ThemeConfigContext.tsx` | Read-only theme state, CSS var injection, localStorage persistence | Add mutation methods or draft state |
| `src/stores/visualStylesStore.ts` | Layout sections, typography, animation, photo filters (Zustand + persist) | Mix with theme color logic |
| `src/utils/themeContrast.ts` | HSL↔CSS, HSL↔Hex, HSL↔RGB conversion helpers | Add OKLCH math (future enhancement) |
| `src/data/themePresets.ts` | Hardcoded theme presets, `getDefaultTheme()` | Remove — fallback source of truth |
| `src/types/theme.ts` | ThemeConfig interface, HSLColor, all sub-interfaces | Break backward compatibility |

### Backend
| Module | Responsibility | Do NOT |
|--------|---------------|---------|
| `server/config/database.js` | DB init, DDL (idempotent), seeding | Skip migrations on existing schema |
| `server/middleware/auth.js` | JWT verification, `requireAuth`/`requireAdmin` | Store secrets in localStorage |
| `server/middleware/upload.js` | Dual-mode storage (blob/local) via `STORAGE_DRIVER` | Hardcode Vercel checks |
| `server/controllers/themePresetsController.js` | CRUD + active preset | Return preset without validation |
| `server/controllers/chatbotController.js` | RAG chatbot with OpenAI, clinic context retrieval | Expose API key to client |

### Frontend
| Module | Responsibility | Do NOT |
|--------|---------------|---------|
| `src/App.tsx` | Router, providers, lazy loading, page transitions | Add business logic |
| `src/pages/admin/AdminDashboard.tsx` | Admin UI orchestration (17 manager pages) | Bypass ProtectedRoute |
| `src/services/adminApi.ts` | API client layer (42KB, all admin endpoints) | Skip error handling |
| `src/services/api.ts` | Public API client | Mix admin auth logic |

### Next.js Migration (`amc-next/`)
| Module | Responsibility | Status |
|--------|---------------|--------|
| `amc-next/prisma/schema.prisma` | Prisma ORM schema (26 models incl. ThemePreset) | ✅ Complete |
| `amc-next/src/lib/auth.ts` | JWT auth helpers (generate/verify/require/permissions) | ✅ Complete |
| `amc-next/src/app/api/` | Route handlers (30 route files, 18 endpoint groups) | ✅ Complete |
| `amc-next/src/app/[locale]/` | i18n pages (12 pages + 2 detail pages) | ✅ Complete |
| `amc-next/src/components/admin/` | Admin dashboard (10 manager components) | ✅ Complete |
| `amc-next/src/components/` | Shared components (Header, Footer, Chat, Partners, Background) | ✅ Complete |

---

## 🔄 Data Flow Patterns

### Theme Load Flow (Current — Read-Only)
```
App mounts
    ↓
ThemeConfigProvider initializes
    ↓
loadThemeFromStorage()
    ├─→ Check THEME_STORAGE_VERSION (bust stale cache)
    ├─→ Parse localStorage 'amc-theme-config'
    ├─→ Validate required fields (colors.primary, colors.background)
    └─→ Fallback to getDefaultTheme() if invalid
    ↓
useLayoutEffect → injectCSSVariables(theme)
    ├─→ 15 core HSL palette vars
    ├─→ 8 semantic color vars
    ├─→ 9 surface token vars
    ├─→ 20+ component token vars (navbar, footer, sidebar, cards)
    ├─→ 15 RGB vars for rgba() / Safari opacity modifiers
    ├─→ 6 Hex vars for gradients
    ├─→ 39 beige scale vars (HSL + RGB + Hex)
    ├─→ Decorative line + gradient glow vars
    ├─→ Hero glass panel + layout positioning vars
    ├─→ Typography + background effect vars
    └─→ Auto dark/light class toggle
    ↓
Theme applied before first paint (no flash)
```

### Upload Flow (Dual Storage)
```
Admin uploads file
    ↓
Multer receives multipart/form-data
    ↓
Check STORAGE_DRIVER env var
    ↓
If 'blob' → Upload to Vercel Blob → Return CDN URL
If 'local' → Save to public/uploads → Return /uploads/filename
    ↓
Save URL to PostgreSQL
    ↓
Return URL to frontend
```

### Admin Auth Flow
```
POST /api/auth/login
    ↓
Rate limit check (10/15min)
    ↓
Validate email/password (bcrypt)
    ↓
Generate JWT (expires 24h)
    ↓
Return token + user
    ↓
Frontend stores in localStorage
    ↓
Subsequent requests: Authorization: Bearer <token>
    ↓
auth.js middleware verifies JWT
```

### Lazy Loading Flow
```
Route navigation
    ↓
lazyWithChunkRetry(importFn)
    ├─→ Success → Render component
    └─→ Chunk error (stale deployment)
        ├─→ Check sessionStorage 'chunk_reload_attempted'
        ├─→ If not attempted → Hard reload (one-time)
        └─→ If already attempted → Throw error → ErrorBoundary
```

---

## 🎯 "If You Need X → Go to Y"

### Theme Customization
- **Change preset** → `src/data/themePresets.ts` → Edit preset config → Bump `THEME_STORAGE_VERSION` in `ThemeConfigContext.tsx`
- **Add new theme token** → `src/types/theme.ts` (interface) → `ThemeConfigContext.tsx` (`injectCSSVariables`) → `themePresets.ts` (default values)
- **Adjust CSS variable output** → `src/contexts/ThemeConfigContext.tsx` → `injectCSSVariables()`
- **Change visual layout/sections** → `src/stores/visualStylesStore.ts`
- **Color conversion helpers** → `src/utils/themeContrast.ts`

### Content Management
- **Add news article** → Admin → `src/pages/admin/NewsManager.tsx` → `POST /api/news`
- **Upload gallery image** → Admin → `src/pages/admin/GallerySectionsManager.tsx` → `POST /api/gallery-sections/:id/images`
- **Add staff member** → Admin → `src/pages/admin/StaffManager.tsx` → `POST /api/staff`
- **Change page background** → Admin → `src/pages/admin/SectionBackgroundsManager.tsx` → `POST /api/section-backgrounds/:pageKey`
- **Manage procedures** → Admin → `src/pages/admin/ProceduresManager.tsx` → `POST /api/procedures`
- **AI chatbot config** → Admin → `src/pages/admin/ChatbotManager.tsx` → `PUT /api/chatbot/config`

### Database
- **Add table** → `server/config/database.js` → Add DDL in `initDatabase()` (idempotent)
- **Seed data** → `server/data/` → Create JSON seed file → Import in `database.js`
- **Prisma schema (Next.js)** → `amc-next/prisma/schema.prisma` → `npx prisma db push`

### Deployment
- **Environment variables** → Vercel dashboard → Settings → Environment Variables
- **Storage mode** → Set `STORAGE_DRIVER=blob` in Vercel, `STORAGE_DRIVER=local` locally
- **Migrate media** → `npm run migrate:media:blob` (production)

---

## ⚠️ Common Pitfalls (AVOID)

### 1. Referencing Deleted Files
```
❌ These files NO LONGER EXIST:
  - src/utils/oklchStyleResolver.ts (removed)
  - src/utils/designTokenSync.ts (removed)
  - src/store/themeEditorStore.ts (removed — replaced by src/stores/visualStylesStore.ts)
  - src/data/siteMapHierarchy.ts (removed)
  - src/components/theme-editor/ (entire directory removed)
  - src/pages/ThemeEditor.tsx (removed)

✅ Current equivalents:
  - Color math → src/utils/themeContrast.ts
  - Theme state → src/contexts/ThemeConfigContext.tsx (read-only)
  - Layout/visual state → src/stores/visualStylesStore.ts (Zustand)
  - Presets → src/data/themePresets.ts
```

### 2. Hardcoding Storage Mode
```typescript
// ❌ WRONG
if (process.env.VERCEL) { uploadToBlob(); } else { uploadLocal(); }

// ✅ CORRECT
if (process.env.STORAGE_DRIVER === 'blob') { uploadToBlob(); }
```

### 3. Skipping Server Validation
```typescript
// ❌ WRONG (client-only)
if (isValidEmail(email)) { await api.register(email); }

// ✅ CORRECT (server validates)
await api.register(email); // authController.js validates again
```

### 4. Using `any` Type
```typescript
// ❌ WRONG
const data: any = await fetch('/api/data');

// ✅ CORRECT
interface ApiResponse { items: Item[] }
const data: ApiResponse = await fetch('/api/data');
```

### 5. Breaking Theme Storage Version
```typescript
// ❌ WRONG — changing preset without bumping version
// Users keep stale localStorage forever

// ✅ CORRECT — bump THEME_STORAGE_VERSION when presets change
const THEME_STORAGE_VERSION = 5; // Increment this
```

---

## 🧪 Testing Guidance

### Before Committing
- [ ] `npm run typecheck` passes (no TS errors)
- [ ] `npm run lint` passes (no ESLint errors)
- [ ] `npm test` passes (Vitest unit tests)
- [ ] No `any` type introduced
- [ ] Theme CSS variables still inject correctly
- [ ] WCAG AA contrast maintained
- [ ] Lazy-loaded routes still resolve

### Manual Testing
- [ ] Admin auth works (JWT validation)
- [ ] File uploads work (check STORAGE_DRIVER mode)
- [ ] Theme loads without flash (useLayoutEffect)
- [ ] Page transitions animate smoothly (AnimatePresence)
- [ ] Lighthouse score ≥ 95 (mobile)

---

## 🏗 Dependency Graph

```
ThemeConfigContext (read-only theme state)
    ├─→ themeContrast.ts (hslToCssVar, hslToHex, hslToRgb)
    ├─→ themePresets.ts (preset definitions, getDefaultTheme)
    ├─→ localStorage (persistence, version-gated)
    └─→ injectCSSVariables() → document.documentElement.style

visualStylesStore (Zustand + persist)
    ├─→ Layout sections (order, type, settings)
    ├─→ Typography scale (golden ratio, fonts, kerning)
    ├─→ Animation config (scroll reveal, hover states, cursor)
    ├─→ Photo filter (brightness, saturation, sepia)
    └─→ localStorage 'amc-visual-styles-v2'

App.tsx (Router + Providers)
    ├─→ HelmetProvider (SEO)
    ├─→ ErrorBoundary (global error catching)
    ├─→ BrowserRouter (client-side routing)
    ├─→ PremiumBackground (Three.js, lazy)
    ├─→ LandingHeader (conditional, hidden on admin)
    ├─→ AnimatedRoutes (AnimatePresence + lazy pages)
    ├─→ ChatWidget (lazy, hidden on admin)
    └─→ Partners + Footer (lazy, hidden on admin)

Upload Middleware
    ├─→ Multer (multipart parsing)
    ├─→ Vercel Blob SDK (if STORAGE_DRIVER=blob)
    └─→ Sharp (image processing)

Admin Auth
    ├─→ bcryptjs (password hashing)
    ├─→ jsonwebtoken (JWT generation)
    └─→ express-rate-limit (brute-force protection)
```

---

## 🚀 Performance Budget

| Asset | Max Size | Notes |
|-------|----------|-------|
| Main bundle | 350 KB | Route-based code splitting via `lazyWithChunkRetry` |
| Vendor bundle | 200 KB | Three.js is largest dep (~150KB gzipped) |
| CSS | 110 KB | `index.css` is large — includes all theme utilities |
| Images (per) | 200 KB | WebP/AVIF preferred |
| New dependency | 40 KB gzip | Requires explicit approval |

**Rules**:
- All pages lazy-loaded via `lazyWithChunkRetry`
- Heavy shell components (PremiumBackground, Partners, Footer) also lazy
- Stale chunk detection with one-time hard reload
- Optimize images (WebP, AVIF)

---

## 🔍 File Importance Ranking

### Critical (Never Delete)
1. `src/contexts/ThemeConfigContext.tsx` — Theme state + 150+ CSS variable injection
2. `src/types/theme.ts` — ThemeConfig interface (10KB, all sub-types)
3. `src/data/themePresets.ts` — Preset definitions + `getDefaultTheme()`
4. `src/utils/themeContrast.ts` — Color conversion helpers
5. `server/config/database.js` — DB schema + migrations + seeding
6. `server/middleware/upload.js` — Dual-mode storage driver

### High (Modify Carefully)
7. `src/App.tsx` — Router, lazy loading, page transitions
8. `src/stores/visualStylesStore.ts` — Visual layout engine (Zustand)
9. `src/services/adminApi.ts` — All admin API methods (42KB)
10. `server/middleware/auth.js` — JWT verification

### Medium (Safe to Modify)
11. `src/pages/admin/*` — 17 admin manager pages
12. `server/controllers/*` — 23 API controllers
13. `src/components/*` — UI components
14. `src/hooks/*` — 22 custom hooks

---

## 📊 Next.js Migration Status — ✅ COMPLETE

### Infrastructure
- Prisma schema (26 models mapping all existing tables incl. ThemePreset)
- Auth helpers (JWT generate/verify/require/permissions)
- Translation helpers (applyTranslationsToRow/Rows)
- API helpers (success/error/paginated responses)
- Global CSS with OKLCH theme variables + Safari-compatible rgba() opacity
- Tailwind config with `withAlpha()` Safari helper
- Vercel deployment config (`vercel.json` with no-store API headers)
- Build passes cleanly (`prisma generate && next build`)

### API Routes (30 route files)
- **Auth**: login, register, me
- **Content**: staff CRUD, news CRUD, procedures CRUD (incl. [id] detail + steps), services, specialties
- **Bookings**: CRUD, available-slots
- **Payments**: Stripe integration
- **Patients**: CRUD
- **Gallery**: gallery-sections
- **Media**: images, profiles-media, section-backgrounds
- **Settings**: site settings, theme-presets CRUD + active preset
- **AI**: fill-form, fill-form-multilingual, form-schemas (Gemini)
- **Chatbot**: message (RAG), status, config
- **Dashboard**: stats
- **Translations**: CRUD
- **Contact**: form submission

### Pages (14 locale pages)
- Home, Staff, Procedures, News, Price List, Gallery, Contact, Booking, Consultation, Our Center, For Patients
- **Detail pages**: News `[slug]`, Procedures `[slug]`

### Admin Dashboard
- Login page + AdminShell with sidebar navigation
- 10 manager components: Dashboard, Staff, Procedures, News, Bookings, Patients, Gallery, Chatbot, Settings

### Shared Components
- LandingHeader (responsive, language switcher, mobile menu)
- Footer (navigation, contact, social links)
- ChatWidget (floating AI chat bubble, dynamic import)
- Partners (logo grid with scroll animation)
- PremiumBackground (gradient background, dynamic import)
- LocaleShell (layout wrapper with header/footer/chat)

### i18n
- next-intl middleware (PL/EN/DE locale detection)
- 3 message files with 630+ translation keys each
- Request config for dynamic message loading

### Remaining for Production Deploy
- Connect to existing Neon DB via `DATABASE_URL`
- Set Vercel environment variables
- Verify production endpoints

---

## 📚 Additional Reading

- `ARCHITECTURE.md` — System architecture, data flow, performance
- `PROJECT_MAP.md` — Detailed dependency graph and navigation guide
- `AGENT.md` — Agent capabilities and task patterns
- `DEPLOYMENT.md` — Production deployment guide
- `QUICKSTART.md` — Developer onboarding

---

**Last Updated**: February 18, 2026
**AI Optimization Level**: Maximum
**Ruleset Version**: 3.1.0
