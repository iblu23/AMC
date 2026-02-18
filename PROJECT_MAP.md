# PROJECT_MAP.md — AMC-VISION v4.1

## Directory Structure
```
/ (root)                    Vite+Express SPA (current production)
├── src/                    React frontend
│   ├── components/         60+ components (public + admin)
│   ├── contexts/           ThemeConfigContext, FontSettingsContext
│   ├── stores/             visualStylesStore (Zustand)
│   ├── types/              theme.ts (ThemeConfig interface)
│   ├── utils/              themeContrast.ts, fetchWithRetry.ts
│   ├── hooks/              useGallerySections, useSectionBackground, etc.
│   ├── services/           adminApi.ts (42KB), api.ts
│   ├── data/               themePresets.ts, galleryImages.ts
│   └── pages/admin/        17 lazy-loaded admin managers
├── server/                 Express backend (serverless on Vercel)
│   ├── controllers/        23 controllers
│   ├── routes/             21 route files
│   ├── middleware/          auth.js, upload.js (R2), csrf.js
│   └── config/             database.js (DDL + seeding)
├── public/                 Static assets (images, fonts, Gallery, icons)
├── scripts/                migrate-local-to-r2.js, add-admin.js
├── amc-next/               Next.js 15 migration (partially complete)
│   ├── src/app/            App Router pages + API routes
│   ├── src/lib/            prisma, r2, encryption, auth, seo
│   ├── src/components/     Server + client island components
│   └── prisma/             schema.prisma (26 models)
└── vercel.json             Rewrites, headers, function config
```

## Express API Routes (21 files)
auth, staff, news, procedures, services, bookings, patients, payments, gallery-sections, images, section-backgrounds, settings, specialties, translations, chatbot, ai, contact, dashboard, data, profiles-media, testimonials

## State Management (Vite App)
| What | Where | Persistence |
|------|-------|-------------|
| Theme (colors, surfaces) | ThemeConfigContext | localStorage `amc-theme-config` (v5) |
| Visual styles (layout, typography) | visualStylesStore (Zustand) | localStorage `amc-visual-styles-v2` |
| Fonts | FontSettingsContext | localStorage |
| Auth | localStorage `auth_token` | JWT |
| Server data | TanStack Query | 5min stale cache |
| i18n | i18next | localStorage |

## Quick Navigation
| Task | Go to |
|------|-------|
| Theme preset colors | `src/data/themePresets.ts` |
| Add CSS variable | `src/contexts/ThemeConfigContext.tsx` → `injectCSSVariables()` |
| Theme types | `src/types/theme.ts` |
| Color conversion | `src/utils/themeContrast.ts` |
| Upload/storage | `server/middleware/upload.js` |
| DB schema (Vite) | `server/config/database.js` |
| DB schema (Next.js) | `amc-next/prisma/schema.prisma` |
| Admin managers | `src/pages/admin/*.tsx` |
| Gallery photos | `src/hooks/useGallerySections.ts` + `server/controllers/gallerySectionsController.js` |
| Section backgrounds | `src/hooks/useSectionBackground.ts` + `server/controllers/sectionBackgroundsController.js` |

**Last Updated**: February 18, 2026 | v4.1
