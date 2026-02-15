# AI Context File — AMC-VISION

**Purpose**: This file provides AI assistants with project-specific rules, patterns, and architectural constraints to maintain consistency and prevent breaking changes.

---

## 🚨 CRITICAL RULES (NEVER VIOLATE)

### 1. Theme System Integrity (S5 - System Breaking)

**OKLCH Color Space is Mandatory**
- ✅ All color math MUST use OKLCH space via `src/utils/oklchStyleResolver.ts`
- ❌ FORBIDDEN: `hsl()`, `rgb()`, hex manipulation in logic layer
- ✅ ALLOWED: HSL/RGB in CSS output layer only (for browser compatibility)
- **Files to preserve**: `src/utils/oklchStyleResolver.ts`, `src/utils/designTokenSync.ts`

**Draft/Commit Separation Must Never Break**
- ✅ Draft state stored in `draftTheme` (ThemeConfigContext)
- ✅ Committed state stored in `theme` (ThemeConfigContext)
- ❌ Draft MUST NEVER mutate committed state directly
- ✅ Only `commitDraftToSite()` merges draft → committed
- **File**: `src/contexts/ThemeConfigContext.tsx`

**Token Auto-Derivation Chain is Protected**
- ✅ Primary color changes auto-derive: `glow`, `border`, `focus`, `premiumPrimary`, `premiumSecondary`
- ❌ DO NOT break derivation logic in `designTokenSync.ts`
- ✅ Preserve `autoTokenSync` flag behavior
- **File**: `src/utils/designTokenSync.ts`

### 2. Architecture Lock (S5 - System Breaking)

**State Management is Fixed**
- ✅ Zustand for theme editor (`src/store/themeEditorStore.ts`)
- ✅ React Context for global theme (`src/contexts/ThemeConfigContext.tsx`)
- ❌ FORBIDDEN: Redux, MobX, Recoil, Jotai
- **Reason**: Prevents unnecessary re-renders in precision controls

**Storage Driver Pattern Must Persist**
- ✅ Dual-mode: `STORAGE_DRIVER=blob` OR `STORAGE_DRIVER=local`
- ❌ DO NOT replace with hardcoded `process.env.VERCEL` checks
- ✅ Vercel Blob for production, local filesystem for dev
- **File**: `server/middleware/upload.js`

### 3. Type Safety (S4 - Critical)

**No `any` Type in New Code**
- ❌ FORBIDDEN: `: any`, `as any`
- ✅ Use `unknown` and type guards
- ✅ Shared types in `src/types/theme.ts`
- **CI Check**: Static scan blocks build on `any` usage

### 4. Security (S5 - System Breaking)

**Never Expose Server Secrets to Client**
- ❌ FORBIDDEN in frontend: `JWT_SECRET`, `DATABASE_URL`, `BLOB_READ_WRITE_TOKEN`
- ✅ Only expose via environment-specific runtime checks
- ✅ Server-side validation ALWAYS required
- **Files**: `server/index.js`, `api/index.js`

### 5. Accessibility (S5 - System Breaking)

**WCAG 2.1 AA Compliance is Mandatory**
- ✅ Text contrast ratio ≥ 4.5:1 (normal), ≥ 3:1 (large)
- ✅ Auto-enforcement in `designTokenSync.ts` via `enforceWCAGContrast()`
- ❌ Light backgrounds must adjust text colors toward `DEEP_EBONY_TAUPE`
- **File**: `src/utils/designTokenSync.ts`

---

## 📋 Coding Conventions

### Component Patterns
```typescript
// ✅ CORRECT: Functional components only
export function ComponentName() { }

// ❌ WRONG: No class components
export class ComponentName extends React.Component { }

// ✅ CORRECT: Named exports
export function Button() { }

// ❌ WRONG: No default exports
export default Button;
```

### File Naming
- Components: `PascalCase.tsx` (e.g., `ThemeEditor.tsx`)
- Utilities: `camelCase.ts` (e.g., `oklchStyleResolver.ts`)
- Types: `camelCase.ts` (e.g., `theme.ts`)
- Constants: `UPPER_SNAKE_CASE` inside files

### Import Order
```typescript
// 1. React
import { useState } from 'react';

// 2. Third-party
import { motion } from 'framer-motion';

// 3. Internal - Absolute paths
import { useTheme } from '@/contexts/ThemeConfigContext';
import { Button } from '@/components/shared/Button';

// 4. Relative paths
import { helper } from './utils';

// 5. Types
import type { ThemeConfig } from '@/types/theme';
```

### State Management Rules
- **Zustand**: Theme editor fine-grained state (sliders, pickers)
- **Context**: Global theme, auth, i18n
- **TanStack Query**: Server state (API calls)
- **Local state**: Component-specific UI state

---

## 🗂 Module Responsibilities

### Theme System
| Module | Responsibility | Do NOT |
|--------|---------------|---------|
| `ThemeConfigContext.tsx` | Global theme state, localStorage, backend sync | Replace with Redux |
| `themeEditorStore.ts` | Fine-grained editor controls | Add global theme logic |
| `oklchStyleResolver.ts` | OKLCH→CSS tokens, BroadcastChannel | Use HSL math |
| `designTokenSync.ts` | Auto-derive tokens, WCAG enforcement | Skip contrast checks |
| `siteMapHierarchy.ts` | Page/section/object map, luxury tones | Hardcode CSS selectors |

### Backend
| Module | Responsibility | Do NOT |
|--------|---------------|---------|
| `server/config/database.js` | DB init, DDL, seeding | Skip migrations on existing schema |
| `server/middleware/auth.js` | JWT verification | Store secrets in localStorage |
| `server/middleware/upload.js` | Dual-mode storage (blob/local) | Hardcode Vercel checks |
| `server/controllers/themePresetsController.js` | CRUD + active preset | Return preset without validation |

### Frontend
| Module | Responsibility | Do NOT |
|--------|---------------|---------|
| `src/App.tsx` | Router, global providers | Add business logic |
| `src/pages/ThemeEditor.tsx` | Editor UI orchestration | Mutate theme directly |
| `src/components/theme-editor/` | Editor panels | Call API directly (use adminApi.ts) |
| `src/services/adminApi.ts` | API client layer | Skip error handling |

---

## 🔄 Data Flow Patterns

### Theme Update Flow
```
User adjusts slider
    ↓
themeEditorStore updates (Zustand)
    ↓
Calls ThemeContext.updateTheme()
    ↓
Writes to draftTheme (if isEditMode=true)
    ↓
Debounced BroadcastChannel → IframePreview
    ↓
User clicks "Apply to Site"
    ↓
commitDraftToSite()
    ↓
Copy draft → committed theme
    ↓
Save to localStorage
    ↓
POST /api/settings/theme-presets/active (optional)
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
Subsequent requests include Authorization: Bearer <token>
    ↓
auth.js middleware verifies JWT
```

---

## 🎯 "If You Need X → Go to Y"

### Theme Customization
- **Change primary color** → `ThemeEditor.tsx` → Color Palette panel → Primary color picker
- **Add new token** → `src/types/theme.ts` → Update `ThemeConfig` interface → Update `oklchStyleResolver.ts`
- **Adjust WCAG rules** → `src/utils/designTokenSync.ts` → `enforceWCAGContrast()`
- **Create new preset** → Admin login → Theme Editor → Save as New Preset

### Content Management
- **Add news article** → Admin → News Manager → Create Article
- **Upload gallery image** → Admin → Gallery Manager → Upload
- **Add staff member** → Admin → Staff Manager → Add Member
- **Change page background** → Admin → Section Backgrounds → Select page → Upload

### Database
- **Add table** → `server/config/database.js` → Add DDL in `initDatabase()`
- **Seed data** → `server/data/` → Create JSON seed file → Import in `database.js`
- **Migration** → Update DDL in `database.js` (idempotent CREATE IF NOT EXISTS)

### Deployment
- **Environment variables** → Vercel dashboard → Settings → Environment Variables
- **Storage mode** → Set `STORAGE_DRIVER=blob` in Vercel, `STORAGE_DRIVER=local` locally
- **Migrate media** → `npm run migrate:media:blob` (production)

---

## ⚠️ Common Pitfalls (AVOID)

### 1. Breaking OKLCH Chain
```typescript
// ❌ WRONG
const newColor = hsl(h + 10, s, l); // HSL math breaks perceptual uniformity

// ✅ CORRECT
import { oklchToHsl, hslToOklch } from '@/utils/oklchStyleResolver';
const oklch = hslToOklch(h, s, l);
const adjusted = { ...oklch, h: oklch.h + 10 };
const newColor = oklchToHsl(adjusted.l, adjusted.c, adjusted.h);
```

### 2. Mutating Draft State
```typescript
// ❌ WRONG
theme.colors.primary = newColor; // Mutates committed state

// ✅ CORRECT
updateTheme({ colors: { ...theme.colors, primary: newColor } }); // Uses draft
```

### 3. Hardcoding Storage Mode
```typescript
// ❌ WRONG
if (process.env.VERCEL) { uploadToBlob(); } else { uploadLocal(); }

// ✅ CORRECT
if (process.env.STORAGE_DRIVER === 'blob') { uploadToBlob(); }
```

### 4. Skipping Server Validation
```typescript
// ❌ WRONG (client-only)
if (isValidEmail(email)) { await api.register(email); }

// ✅ CORRECT (server validates)
await api.register(email); // authController.js validates again
```

### 5. Using `any` Type
```typescript
// ❌ WRONG
const data: any = await fetch('/api/data');

// ✅ CORRECT
interface ApiResponse { items: Item[] }
const data: ApiResponse = await fetch('/api/data');
```

---

## 🧪 Testing Guidance

### Before Committing
- [ ] `npm run typecheck` passes (no TS errors)
- [ ] `npm run lint` passes (no ESLint errors)
- [ ] `npm test` passes (Vitest unit tests)
- [ ] No `any` type introduced
- [ ] OKLCH color math preserved
- [ ] Draft/commit separation intact
- [ ] WCAG AA contrast maintained

### Manual Testing
- [ ] Theme changes visible in preview (not main site)
- [ ] "Apply to Site" commits changes
- [ ] Admin auth works (JWT validation)
- [ ] File uploads work (check STORAGE_DRIVER mode)
- [ ] Lighthouse score ≥ 95 (mobile)

---

## 🏗 Dependency Graph

```
ThemeConfigContext (global theme state)
    ├─→ oklchStyleResolver (CSS token generation)
    │       └─→ designTokenSync (auto-derivation + WCAG)
    ├─→ localStorage (persistence)
    └─→ adminApi (backend sync)

themeEditorStore (Zustand)
    └─→ ThemeConfigContext.updateTheme() (writes to draft)

PageSectionOrchestrator
    ├─→ siteMapHierarchy (page/section/object map)
    ├─→ oklchStyleResolver (token preview)
    └─→ BroadcastChannel (iframe sync)

IframePreview
    ├─→ BroadcastChannel (receives orchestrator events)
    └─→ postMessage THEME_UPDATE (injects CSS)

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

| Asset | Max Size | Current | Status |
|-------|----------|---------|--------|
| Main bundle | 350 KB | ~320 KB | ✅ |
| Vendor bundle | 200 KB | ~180 KB | ✅ |
| CSS | 50 KB | ~42 KB | ✅ |
| Images (per) | 200 KB | ~150 KB | ✅ |

**Rules**:
- Do NOT add dependencies >40 KB gzipped without approval
- Lazy-load routes and heavy components
- Optimize images (WebP, AVIF)

---

## 🔍 File Importance Ranking

### Critical (Never Delete)
1. `src/contexts/ThemeConfigContext.tsx`
2. `src/utils/oklchStyleResolver.ts`
3. `src/utils/designTokenSync.ts`
4. `src/types/theme.ts`
5. `server/config/database.js`
6. `server/middleware/upload.js`

### High (Modify Carefully)
7. `src/store/themeEditorStore.ts`
8. `src/data/siteMapHierarchy.ts`
9. `src/components/theme-editor/PageSectionOrchestrator.tsx`
10. `server/middleware/auth.js`

### Medium (Safe to Modify)
11. `src/components/theme-editor/precision/*`
12. `src/pages/admin/*`
13. `server/controllers/*`

---

## 📚 Additional Reading

- `ARCHITECTURE.md` — System architecture, data flow, performance
- `PROJECT_MAP.md` — Detailed dependency graph
- `DEPLOYMENT.md` — Production deployment guide
- `QUICKSTART.md` — Developer onboarding

---

**Last Updated**: February 2026  
**AI Optimization Level**: Maximum  
**Ruleset Version**: 3.0.0
