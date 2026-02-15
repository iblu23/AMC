# Project Map — AMC-VISION Dependency Graph

**Purpose**: Visual dependency graph and "go-to" guide for navigating the codebase efficiently.

---

## 🗺 High-Level Architecture Map

```
┌─────────────────────────────────────────────────────────────────────┐
│                          USER BROWSER                                │
├─────────────────────────────────────────────────────────────────────┤
│  React App (SPA)                                                     │
│  ├── ThemeConfigContext (global theme state)                        │
│  │   ├── localStorage (persistence)                                 │
│  │   ├── oklchStyleResolver (CSS tokens)                            │
│  │   │   └── designTokenSync (auto-derivation + WCAG)              │
│  │   └── adminApi → Backend /api/settings/theme-presets           │
│  │                                                                   │
│  ├── themeEditorStore (Zustand - fine-grained state)               │
│  │   └── calls ThemeContext.updateTheme() → writes to draft        │
│  │                                                                   │
│  ├── TanStack Query (server state cache)                            │
│  │   └── adminApi service layer → Backend /api/*                   │
│  │                                                                   │
│  └── BroadcastChannel 'amc-theme-orchestrator'                     │
│      ├── PageSectionOrchestrator (editor)                          │
│      └── IframePreview (live preview)                              │
├─────────────────────────────────────────────────────────────────────┤
│  Backend (Express + PostgreSQL)                                     │
│  ├── Auth Middleware (JWT verification)                             │
│  ├── Upload Middleware (Multer + Blob/Local)                       │
│  ├── Rate Limiting (10 req/15min on auth)                          │
│  ├── Controllers                                                     │
│  │   ├── authController → admin_users table                        │
│  │   ├── themePresetsController → theme_presets table              │
│  │   ├── sectionBackgroundsController → section_backgrounds table  │
│  │   └── [12+ content controllers]                                 │
│  └── Database (PostgreSQL - Neon)                                   │
│      ├── DDL in database.js (idempotent migrations)                │
│      └── Seed data in server/data/*.json                           │
└─────────────────────────────────────────────────────────────────────┘
```

---

## 📦 Module Dependency Tree

### Theme System Core

```
ThemeConfigContext.tsx (Root State Manager)
│
├─→ oklchStyleResolver.ts (Token Generator)
│   ├─→ hslToOklch() - HSL → OKLCH conversion
│   ├─→ oklchToHsl() - OKLCH → HSL conversion
│   ├─→ generateGlobalTokens() - Base CSS vars
│   ├─→ generateExtendedTokens() - Derived tokens
│   ├─→ injectCSSVariables() - DOM injection
│   ├─→ applyLuxuryTone() - Preset tone switcher
│   └─→ BroadcastChannel utilities
│
├─→ designTokenSync.ts (Auto-Derivation Engine)
│   ├─→ deriveGlowFromPrimary() - Lighten primary → glow
│   ├─→ deriveFocusRingFromPrimary() - Saturate primary → focus
│   ├─→ deriveBorderGlowFromPrimary() - Desaturate primary → border
│   ├─→ derivePremiumGradient() - Generate gradient stops
│   ├─→ enforceWCAGContrast() - AA compliance checker
│   └─→ syncTokens() - Orchestrates all derivations
│
├─→ localStorage (Persistence)
│   ├─→ Key: 'amc-theme-config'
│   └─→ Version: THEME_STORAGE_VERSION = 2
│
└─→ adminApi.ts → Backend
    ├─→ GET /api/settings/theme-presets (fetch all)
    ├─→ POST /api/settings/theme-presets (create)
    ├─→ PUT /api/settings/theme-presets/:id (update)
    ├─→ DELETE /api/settings/theme-presets/:id (delete)
    ├─→ GET /api/settings/theme-presets/active (get active)
    └─→ PUT /api/settings/theme-presets/active (set active)
```

### Theme Editor UI

```
ThemeEditor.tsx (Orchestrator Page)
│
├─→ PageSectionOrchestrator.tsx (Pages Tab)
│   ├─→ siteMapHierarchy.ts (page/section/object map)
│   ├─→ oklchStyleResolver.generateSiteManifest()
│   ├─→ BroadcastChannel (page navigation, section focus)
│   └─→ Luxury Tone Switcher
│
├─→ ColorPalettePanel.tsx (Colors Tab)
│   └─→ OKLCHColorPicker.tsx
│       ├─→ EyeDropper API (browser)
│       ├─→ Contrast ratio calculator
│       └─→ WCAG badge display
│
├─→ TypographyPanel.tsx (Typography Tab)
├─→ EffectsPanel.tsx (Effects Tab)
├─→ SpacingPanel.tsx (Spacing Tab)
├─→ EnvironmentEngine.tsx (Backgrounds Tab)
│   ├─→ 2D Layer Controls
│   └─→ 3D Layer Controls (Three.js config)
│
├─→ PrecisionTab.tsx (Precision Tab)
│   ├─→ PrecisionSlider.tsx (Shift-key fine-tune)
│   ├─→ MicroShadowStack.tsx (5-layer shadow editor)
│   ├─→ GlassmorphismControls.tsx
│   └─→ LiveSpecHUD.tsx (floating CSS inspector)
│
├─→ ContextualObjectEditor.tsx (Object Editor)
│   ├─→ COLOR_TOKEN_MAP (editable color tokens)
│   ├─→ SLIDER_TOKEN_MAP (editable numeric tokens)
│   └─→ Direct CSS custom property writes
│
└─→ MultiPagePreview.tsx / IframePreview.tsx
    ├─→ Receives THEME_UPDATE via postMessage
    ├─→ Receives orchestrator events via BroadcastChannel
    ├─→ Injects CSS vars into iframe <head>
    └─→ Highlights sections/objects on demand
```

### Backend API Structure

```
server/index.js (Express App)
│
├─→ Middleware Stack
│   ├─→ helmet (security headers)
│   ├─→ cors (CORS_ORIGIN env var)
│   ├─→ express.json() (body parser)
│   ├─→ auth.js (JWT verification - protected routes)
│   ├─→ upload.js (Multer + storage driver)
│   └─→ express-rate-limit (brute-force protection)
│
├─→ Routes
│   ├─→ /api/auth
│   │   ├─→ POST /login (authController.login)
│   │   └─→ POST /register (authController.register)
│   │
│   ├─→ /api/settings
│   │   ├─→ /theme-presets (themePresetsController)
│   │   ├─→ /theme-presets/active (active preset get/set)
│   │   └─→ /fonts (fontsController)
│   │
│   ├─→ /api/section-backgrounds (sectionBackgroundsController)
│   │
│   ├─→ /api/news (newsController)
│   ├─→ /api/staff (staffController)
│   ├─→ /api/procedures (proceduresController)
│   ├─→ /api/gallery-sections (gallerySectionsController)
│   ├─→ /api/bookings (bookingsController)
│   └─→ [9+ more content endpoints]
│
└─→ Database (PostgreSQL)
    ├─→ config/database.js
    │   ├─→ initDatabase() - Idempotent DDL
    │   ├─→ seedBuiltinThemePresets() - 16 presets
    │   └─→ seedContent() - Default articles/staff/etc
    │
    └─→ Tables
        ├─→ admin_users (id, email, password_hash, role)
        ├─→ theme_presets (preset_id, name, config_json, is_builtin)
        ├─→ section_backgrounds (id, page_key, url, width, height)
        ├─→ news (id, title, content, featured_image, published)
        ├─→ staff (id, name, title, bio, photo_url, order_index)
        └─→ [15+ content tables]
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
│   ├─→ BLOB_READ_WRITE_TOKEN env var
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
| Change primary color | `ThemeEditor.tsx` → Color Palette panel | `ThemeConfigContext.tsx` |
| Add new theme token | `src/types/theme.ts` (interface) | `oklchStyleResolver.ts` (CSS gen) |
| Adjust auto-derivation | `designTokenSync.ts` | `oklchStyleResolver.ts` |
| Create new preset | Theme Editor → "Save as New Preset" | `server/controllers/themePresetsController.js` |
| Adjust WCAG rules | `designTokenSync.ts` → `enforceWCAGContrast()` | - |
| Add luxury tone | `siteMapHierarchy.ts` → `LuxuryTone` | `oklchStyleResolver.ts` |

#### Content Management
| Task | Primary File | Backend Route |
|------|-------------|--------------|
| Add news article | `src/pages/admin/NewsManager.tsx` | `POST /api/news` |
| Upload gallery image | `src/pages/admin/GallerySectionsManager.tsx` | `POST /api/gallery-sections/:id/images` |
| Add staff member | `src/pages/admin/StaffManager.tsx` | `POST /api/staff` |
| Change page background | `src/pages/admin/SectionBackgroundsManager.tsx` | `POST /api/section-backgrounds/:pageKey` |
| Manage procedures | `src/pages/admin/ProceduresManager.tsx` | `POST /api/procedures` |

#### Database Operations
| Task | Primary File | Notes |
|------|-------------|-------|
| Add new table | `server/config/database.js` → `initDatabase()` | Use idempotent `CREATE IF NOT EXISTS` |
| Seed default data | `server/data/[entity]-seed.json` | Import in `database.js` |
| Migration | `database.js` (DDL runs on every start) | No skip on existing schema |
| Query data | `server/controllers/[entity]Controller.js` | Use parameterized queries |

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
| Theme not applying | `ThemeConfigContext.tsx` | Draft not committed, localStorage version mismatch |
| OKLCH colors wrong | `oklchStyleResolver.ts` | HSL math used instead of OKLCH |
| Upload fails | `server/middleware/upload.js` | Missing `BLOB_READ_WRITE_TOKEN`, wrong `STORAGE_DRIVER` |
| Admin can't login | `server/middleware/auth.js` | JWT_SECRET mismatch, rate limited, no admin exists |
| API 500 errors | `server/config/database.js` | DB connection failed, table missing |

---

## 🔗 Critical File Relationships

### Theme State Flow
```
User edits theme
    ↓
themeEditorStore (Zustand) - local UI state
    ↓
ThemeContext.updateTheme() - writes to draftTheme
    ↓
designTokenSync.syncTokens() - auto-derives tokens
    ↓
oklchStyleResolver.generateGlobalTokens() - generates CSS
    ↓
BroadcastChannel → IframePreview - live preview
    ↓
User clicks "Apply to Site"
    ↓
ThemeContext.commitDraftToSite()
    ↓
├─→ theme state updated (committed)
├─→ localStorage.setItem('amc-theme-config', ...)
└─→ adminApi.setActiveThemePreset() - backend sync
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
Protected route handler (e.g., POST /api/news)
```

---

## 📊 Import Frequency Map (Most-Used Modules)

| Module | Imported By | Usage |
|--------|------------|-------|
| `ThemeConfigContext.tsx` | ~30 components | Global theme state |
| `src/types/theme.ts` | ~25 files | Type definitions |
| `oklchStyleResolver.ts` | 8 files | CSS token generation |
| `designTokenSync.ts` | 3 files | Auto-derivation |
| `adminApi.ts` | ~20 admin pages | Backend API calls |
| `errorTracking.ts` | ~15 components | Error logging |
| `siteMapHierarchy.ts` | 3 files | Page/section map |

---

## 🧩 Component Composition Patterns

### Theme Editor Tabs
```
ThemeEditor.tsx
├── TabButton[] (orchestrator, colors, typography, effects, spacing, backgrounds, precision, presets)
└── Tab Content
    ├── PageSectionOrchestrator (orchestrator)
    ├── ColorPalettePanel (colors)
    ├── TypographyPanel (typography)
    ├── EffectsPanel (effects)
    ├── SpacingPanel (spacing)
    ├── EnvironmentEngine (backgrounds)
    ├── PrecisionTab (precision)
    │   ├── PrecisionSlider[]
    │   ├── OKLCHColorPicker[]
    │   ├── MicroShadowStack
    │   └── LiveSpecHUD
    └── PresetsPanel (presets)
```

### Admin Dashboard Layout
```
AdminLayout.tsx
├── Sidebar Navigation
│   ├── Dashboard
│   ├── News Manager
│   ├── Staff Manager
│   ├── Procedures Manager
│   ├── Gallery Manager
│   ├── Bookings Manager
│   ├── Section Backgrounds
│   └── Settings
└── Main Content Area
    └── {children} (routed admin page)
```

---

## 🔄 State Management Responsibility Matrix

| State Type | Manager | Scope | Persistence |
|------------|---------|-------|-------------|
| Global theme | ThemeConfigContext (Context) | App-wide | localStorage |
| Theme editor controls | themeEditorStore (Zustand) | ThemeEditor page | None (ephemeral) |
| Admin auth | localStorage + Context | App-wide | localStorage |
| Server data (news, staff) | TanStack Query | Per-query | Cache (5min default) |
| Form state | Local useState | Component | None |
| i18n language | i18next + localStorage | App-wide | localStorage |
| Route state | React Router | App-wide | URL |

---

## 🛠 Build & Bundle Structure

```
npm run build
    ↓
Vite processes src/
    ├─→ Code splitting (React Router lazy routes)
    ├─→ Tree shaking (remove unused exports)
    ├─→ Minification (Terser for JS, Lightning CSS for CSS)
    ├─→ Asset optimization (Sharp for images)
    └─→ Bundle analysis (rollup-plugin-visualizer)
    ↓
Output: dist/
    ├─→ index.html (entry point)
    ├─→ assets/
    │   ├─→ index-[hash].js (~320 KB main bundle)
    │   ├─→ vendor-[hash].js (~180 KB third-party)
    │   ├─→ [route]-[hash].js (lazy-loaded chunks)
    │   └─→ index-[hash].css (~42 KB)
    └─→ [static assets copied from public/]
```

---

## 🎨 Theme Token Hierarchy

```
Base Tokens (User-Editable)
├─→ colors.primary
├─→ colors.secondary
├─→ colors.accent
└─→ colors.warm

Auto-Derived Tokens (designTokenSync.ts)
├─→ colors.glowColor (from primary)
├─→ effects.focusRing (from primary)
├─→ effects.borderGlow (from primary)
├─→ effects.premiumPrimary (gradient from primary)
└─→ effects.premiumSecondary (gradient from secondary)

CSS Custom Properties (oklchStyleResolver.ts)
├─→ --primary (HSL format)
├─→ --primary-rgb (RGB tuple for rgba())
├─→ --glow-color-1-hex (gradient glow)
├─→ --glow-color-2-hex (gradient glow)
├─→ --line-color-1-hex (decorative lines)
├─→ --line-color-2-hex (decorative lines)
└─→ [100+ more tokens]
```

---

**Last Updated**: February 2026  
**Complexity Score**: High (advanced theme system)  
**Onboarding Time**: 2-3 days (with this map: <1 day)
