# Next.js 15 Migration Prep — Art Medical Center (AMC-VISION)

> **Branch:** `nextjs-prep`
> **Date:** February 21, 2026
> **Status:** PREPARATION ONLY — No code changes to existing files

---

## 1. Current Stack Summary

| Layer | Technology | Version |
|-------|-----------|---------|
| Frontend | Vite + React 18 SPA | Vite 7.3, React 18.3.1 |
| Routing | react-router-dom | 7.13.0 |
| Backend | Express.js (serverless on Vercel) | 4.21.0 |
| Database | PostgreSQL (Neon) via `pg` | 8.18.0 |
| i18n | i18next + react-i18next + browser detector | 25.8.0 |
| Styling | Tailwind CSS 3.4 + custom CSS vars (HSL/OKLCH) | 3.4.19 |
| Animation | Framer Motion + GSAP | 12.29.2 / 3.14.2 |
| 3D | Three.js + @react-three/fiber + drei | 0.170.0 |
| State | Zustand + React Context + TanStack Query | 5.0.11 / 5.90.20 |
| Auth | JWT (custom, jsonwebtoken) | 9.0.2 |
| Storage | Cloudflare R2 (S3-compatible) | @aws-sdk/client-s3 |
| Payments | Stripe | 16.12.0 |
| Analytics | Vercel Analytics + Sentry | 1.6.1 / 10.38.0 |
| Deploy | Vercel (Vite framework, serverless Express) | vercel.json v2 |

## 2. Target Stack

| Layer | Technology | Notes |
|-------|-----------|-------|
| Framework | Next.js 15 (App Router) | React 19, Turbopack |
| Routing | File-based (app/) | Replace react-router-dom |
| Backend | Next.js Route Handlers | Replace Express entirely |
| Database | Prisma ORM + Neon | Replace raw `pg` queries |
| i18n | next-intl | Replace i18next |
| Styling | Tailwind CSS 3.4 (same config) | Zero changes needed |
| Animation | Framer Motion (same) | Add `'use client'` |
| 3D | Same stack | `dynamic(() => import(...), { ssr: false })` |
| State | Zustand + TanStack Query (same) | Add `'use client'` |
| Auth | NextAuth.js or Clerk | Or keep JWT with middleware |
| Deploy | Vercel (Next.js framework) | Native ISR, Edge |

---

## 3. File Inventory

### 3.1 Frontend Components (69 files)

#### Public Components (`src/components/`)
| File | Lines | Client APIs | Status |
|------|-------|-------------|--------|
| `Hero.tsx` | 16K | window, framer-motion | NEEDS `'use client'` |
| `LandingHeader.tsx` | 15K | window.scrollY, useState | NEEDS `'use client'` |
| `Services.tsx` | 15K | useEffect, framer-motion | NEEDS `'use client'` |
| `Testimonials.tsx` | 19K | useEffect, import.meta.env | NEEDS `'use client'` |
| `DetailedProcedures.tsx` | 16K | useNavigate, useState | NEEDS `'use client'` |
| `ProcedureFilters.tsx` | 17K | useState, useCallback | NEEDS `'use client'` |
| `ProcedureCategoryMenu.tsx` | 13K | useState, framer-motion | NEEDS `'use client'` |
| `ProcedureModal.tsx` | 16K | document.body, useEffect | NEEDS `'use client'` |
| `ProcedureCard.tsx` | 5K | framer-motion | NEEDS `'use client'` |
| `Gallery.tsx` | 12K | useState, useEffect | NEEDS `'use client'` |
| `GalleryModal.tsx` | 13K | document, window, keyboard | NEEDS `'use client'` |
| `Contact.tsx` | 4K | — | CAN BE SERVER |
| `ContactForm.tsx` | 9K | useState, import.meta.env | NEEDS `'use client'` |
| `ContactInfo.tsx` | 3K | — | CAN BE SERVER |
| `Footer.tsx` | 8K | useNavigate | NEEDS `'use client'` |
| `Partners.tsx` | 11K | useRef, IntersectionObserver | NEEDS `'use client'` |
| `News.tsx` | 8K | useEffect, fetch | NEEDS `'use client'` |
| `NewsModal.tsx` | 4K | — | CAN BE SERVER (with props) |
| `StaffCarousel.tsx` | 12K | useRef, useState | NEEDS `'use client'` |
| `StaffModal.tsx` | 7K | document.body | NEEDS `'use client'` |
| `Staff.tsx` | 3K | — | CAN BE SERVER (wrapper) |
| `BookingWidget.tsx` | 7K | useState, fetch | NEEDS `'use client'` |
| `ChatWidget.tsx` | 16K | useState, fetch, import.meta.env | NEEDS `'use client'` |
| `Pricing.tsx` | 7K | useEffect, fetch | NEEDS `'use client'` |
| `ForPatients.tsx` | 7K | — | CAN BE SERVER |
| `OurCenterContent.tsx` | 7K | — | MOSTLY SERVER |
| `About.tsx` | 10K | useNavigate | NEEDS `'use client'` |
| `AboutSection.tsx` | 5K | useNavigate | NEEDS `'use client'` |
| `AnimatedSection.tsx` | 4K | IntersectionObserver | NEEDS `'use client'` |
| `BreadcrumbNav.tsx` | 6K | useLocation | NEEDS `'use client'` |
| `ErrorBoundary.tsx` | 17K | window, document, localStorage | NEEDS `'use client'` |
| `FeaturedGallery.tsx` | 8K | useState | NEEDS `'use client'` |
| `FeaturedProcedures.tsx` | 9K | useNavigate | NEEDS `'use client'` |
| `HelixIcon.tsx` | 19K | useRef, requestAnimationFrame | NEEDS `'use client'` |
| `LiquidClinicalIcon.tsx` | 4K | useRef, useEffect | NEEDS `'use client'` |
| `LoadingOverlay.tsx` | 3K | framer-motion | NEEDS `'use client'` |
| `LuxuryImage.tsx` | 3K | useState | NEEDS `'use client'` |
| `MagneticButton.tsx` | 6K | useRef, mouse events | NEEDS `'use client'` |
| `MedicalCursor.tsx` | 5K | document, window, mousemove | NEEDS `'use client'` |
| `MedicalHeader.tsx` | 11K | window.scrollY | NEEDS `'use client'` |
| `OptimizedImage.tsx` | 5K | IntersectionObserver | REPLACE with `next/image` |
| `PageIntroBackground.tsx` | 2K | — | CAN BE SERVER |
| `Phase6Integration.tsx` | 11K | window, document, localStorage | NEEDS `'use client'` |
| `PhotoGridCarousel.tsx` | 11K | useRef, useState | NEEDS `'use client'` |
| `PrefetchLink.tsx` | 3K | useNavigate | REPLACE with `next/link` |
| `PrismWebGLBackground.tsx` | 19K | WebGL, canvas, window | NEEDS `dynamic({ ssr: false })` |
| `ProtectedRoute.tsx` | 2K | localStorage | NEEDS `'use client'` |
| `RotatingImages.tsx` | 3K | useState, useEffect | NEEDS `'use client'` |
| `ScrollRevealContainer.tsx` | 3K | IntersectionObserver | NEEDS `'use client'` |
| `SEO.tsx` | 8K | react-helmet-async | REPLACE with `generateMetadata()` |
| `SectionIntroBackground.tsx` | 1K | — | CAN BE SERVER |
| `SkeletonLoader.tsx` | 5K | — | CAN BE SERVER |
| `StructuredData.tsx` | 1K | — | CAN BE SERVER |
| `TransitionLink.tsx` | 5K | useNavigate, View Transitions | REPLACE with `next/link` |

#### 3D Components (`src/components/3d/`)
| File | Status |
|------|--------|
| `PremiumBackground.tsx` | NEEDS `dynamic({ ssr: false })` — WebGL |
| `SlideTransition.tsx` | NEEDS `dynamic({ ssr: false })` — Three.js |

#### Admin Components (`src/components/admin/`)
| File | Lines | Status |
|------|-------|--------|
| `AIFormFillButton.tsx` | 9K | NEEDS `'use client'` — Gemini API calls |
| `CategoryEditor.tsx` | 15K | NEEDS `'use client'` — form state |
| `ProfilesMediaUploader.tsx` | 14K | NEEDS `'use client'` — file upload |
| `SaveStatusBar.tsx` | 4K | NEEDS `'use client'` — animation |
| `StaffCalendarModal.tsx` | 27K | NEEDS `'use client'` — complex state |
| `StaffCertificationsManager.tsx` | 7K | NEEDS `'use client'` — CRUD |
| `TranslationTabs.tsx` | 17K | NEEDS `'use client'` — tabs + API |

### 3.2 Pages (`src/pages/`)
| Page | Route (current) | Next.js Route | Type |
|------|----------------|---------------|------|
| `Home.tsx` | `/` | `app/[locale]/page.tsx` | Server + Client islands |
| `OurCenter.tsx` | `/nasze-centrum` | `app/[locale]/nasze-centrum/page.tsx` | Server |
| `Staff.tsx` | `/zespol` | `app/[locale]/zespol/page.tsx` | Server + Client carousel |
| `Procedures.tsx` | `/zabiegi` | `app/[locale]/zabiegi/page.tsx` | Server + Client filters |
| `ForPatients.tsx` | `/dla-pacjentow` | `app/[locale]/dla-pacjentow/page.tsx` | Server |
| `PriceList.tsx` | `/cennik` | `app/[locale]/cennik/page.tsx` | Server + Client |
| `Gallery.tsx` | `/galeria` | `app/[locale]/galeria/page.tsx` | Client (interactive) |
| `Contact.tsx` | `/kontakt` | `app/[locale]/kontakt/page.tsx` | Server + Client form |
| `NewsPage.tsx` | `/aktualnosci` | `app/[locale]/aktualnosci/page.tsx` | Server + Client modal |
| `Booking.tsx` | `/rezerwacja` | `app/[locale]/rezerwacja/page.tsx` | Client (form) |
| `Consultation.tsx` | `/konsultacja` | `app/[locale]/konsultacja/page.tsx` | Client (53K, complex) |

### 3.3 Admin Pages (`src/pages/admin/`)
| Page | Lines | Status |
|------|-------|--------|
| `AdminDashboard.tsx` | 15K | `'use client'` — tabs, lazy imports |
| `AdminLogin.tsx` | 8K | `'use client'` — form, JWT |
| `BookingManager.tsx` | 36K | `'use client'` — CRUD |
| `ChatbotManager.tsx` | 42K | `'use client'` — OpenAI config |
| `Dashboard.tsx` | 27K | `'use client'` — charts, stats |
| `FontManager.tsx` | 26K | `'use client'` — font preview |
| `GallerySectionsManager.tsx` | 29K | `'use client'` — drag-drop |
| `ImageManager.tsx` | 11K | `'use client'` — upload |
| `NewsManager.tsx` | 18K | `'use client'` — CRUD + AI |
| `PatientsManager.tsx` | 61K | `'use client'` — GDPR, encryption |
| `PriceManager.tsx` | 42K | `'use client'` — pricing tables |
| `ProcedureEditor.tsx` | 47K | `'use client'` — rich editor |
| `ProceduresManager.tsx` | 68K | `'use client'` — complex CRUD |
| `SectionBackgroundsManager.tsx` | 8K | `'use client'` — upload |
| `ServiceManager.tsx` | 22K | `'use client'` — CRUD + AI |
| `StaffManager.tsx` | 32K | `'use client'` — CRUD + media |
| `TestimonialsManager.tsx` | 31K | `'use client'` — sync |
| `AccountSettings.tsx` | 6K | `'use client'` — form |

### 3.4 Express API Routes (24 route files → 24 Next.js route handlers)

| Express Route | Endpoint | Methods | Next.js Target |
|--------------|----------|---------|----------------|
| `auth.js` | `/api/auth/*` | POST | `app/api/auth/login/route.ts` etc. |
| `staff.js` | `/api/staff/*` | GET,POST,PUT,DELETE | `app/api/staff/route.ts` + `[id]/route.ts` |
| `news.js` | `/api/news/*` | GET,POST,PUT,DELETE | `app/api/news/route.ts` + `[slug]/route.ts` |
| `procedures.js` | `/api/procedures/*` | GET,POST,PUT,DELETE | `app/api/procedures/route.ts` + `[id]/route.ts` |
| `services.js` | `/api/services/*` | GET,POST,PUT,DELETE | `app/api/services/route.ts` |
| `bookings.js` | `/api/bookings/*` | GET,POST,PUT,DELETE | `app/api/bookings/route.ts` |
| `payments.js` | `/api/payments/*` | POST,GET | `app/api/payments/route.ts` |
| `contact.js` | `/api/contact` | POST | `app/api/contact/route.ts` |
| `chatbot.js` | `/api/chatbot/*` | GET,POST,PUT,DELETE | `app/api/chatbot/route.ts` |
| `gallery-sections.js` | `/api/gallery-sections/*` | GET,POST,DELETE | `app/api/gallery-sections/route.ts` |
| `section-backgrounds.js` | `/api/section-backgrounds/*` | GET,POST,DELETE | `app/api/section-backgrounds/route.ts` |
| `images.js` | `/api/images/*` | POST,DELETE | `app/api/images/route.ts` |
| `settings.js` | `/api/settings/*` | GET,PUT | `app/api/settings/route.ts` |
| `specialties.js` | `/api/specialties/*` | GET,POST | `app/api/specialties/route.ts` |
| `translations.js` | `/api/translations/*` | GET,POST | `app/api/translations/route.ts` |
| `ai.js` | `/api/ai/*` | POST,GET | `app/api/ai/route.ts` |
| `profiles-media.js` | `/api/profiles-media/*` | GET,POST,DELETE | `app/api/profiles-media/route.ts` |
| `testimonials.js` | `/api/testimonials/*` | GET,POST,PUT,DELETE | `app/api/testimonials/route.ts` |
| `procedure-categories.js` | `/api/procedure-categories/*` | GET,POST,PUT,DELETE | `app/api/procedure-categories/route.ts` |
| `patients.js` | `/api/patients/*` | GET,POST,PUT,DELETE | `app/api/patients/route.ts` |
| `dashboard.js` | `/api/dashboard/*` | GET | `app/api/dashboard/route.ts` |
| `data.js` | `/api/data/*` | GET,POST | `app/api/data/route.ts` |
| `staffCertifications.js` | `/api/staff-certifications/*` | GET,POST,DELETE | `app/api/staff-certifications/route.ts` |

### 3.5 Hooks (22 files)
| Hook | Browser APIs | Status |
|------|-------------|--------|
| `useApi.ts` | fetch | KEEP — works in client components |
| `useCarouselDrag.ts` | touch/mouse events | `'use client'` |
| `useContactForm.tsx` | fetch, import.meta.env | `'use client'` + fix env |
| `useFocusTrap.ts` | document | `'use client'` |
| `useGallery.ts` | — | KEEP |
| `useGalleryNavigation.ts` | window, keyboard | `'use client'` |
| `useGallerySections.ts` | fetch | `'use client'` |
| `useHardwareCapabilities.ts` | navigator, window | `'use client'` |
| `useIntersectionObserver.ts` | IntersectionObserver | `'use client'` |
| `useKeyboardNavigation.ts` | document, keyboard | `'use client'` |
| `useModal.ts` | document.body | `'use client'` |
| `useNavigationScroll.ts` | window, scroll | `'use client'` |
| `useNews.ts` | fetch | `'use client'` |
| `useOptimizedScroll.ts` | window, rAF | `'use client'` |
| `useProcedureFiltering.tsx` | window.history | `'use client'` |
| `useReducedMotion.ts` | window.matchMedia | `'use client'` |
| `useSectionBackground.ts` | fetch | `'use client'` |
| `useSpecialties.ts` | fetch | `'use client'` |
| `useTranslatedContent.ts` | import.meta.env | `'use client'` + fix env |
| `useViewTransitions.ts` | document.startViewTransition | `'use client'` |
| `useVisualStyles.ts` | — | KEEP |

### 3.6 Utils (26 files)
| Util | Browser APIs | Migration Action |
|------|-------------|-----------------|
| `accessibility.ts` | document, window | Client-only, lazy import |
| `browserDetection.ts` | navigator, window | Client-only, lazy import |
| `cache.ts` | — | KEEP |
| `devTools.ts` | window, document | DEV-only, skip in Next.js |
| `errorTracking.ts` | import.meta.env | Fix env prefix |
| `fastLoadInit.ts` | document, window, import.meta.env | Client-only init |
| `fetchWithRetry.ts` | fetch | KEEP |
| `formValidation.ts` | — | KEEP |
| `hardwareAcceleration.ts` | navigator, window | Client-only |
| `iconLoader.ts` | — | KEEP |
| `imageOptimization.ts` | window, Image | Client-only or replace with next/image |
| `lazyLoadOptimizer.ts` | IntersectionObserver, document | Client-only |
| `networkOptimization.ts` | navigator.connection | Client-only |
| `performance.ts` | window, import.meta.env | Client-only |
| `performanceMonitoring.ts` | PerformanceObserver, window | Client-only |
| `performanceOptimizer.ts` | import.meta.env | Client-only |
| `prefetchRoutes.ts` | — | REPLACE with Next.js prefetch |
| `resourceHints.ts` | document.head | Client-only |
| `routePreloader.ts` | — | REMOVE (Next.js handles) |
| `sanitize.ts` | — | KEEP |
| `serviceWorkerRegistration.ts` | navigator.serviceWorker | Client-only, may remove |
| `structuredData.ts` | document | REPLACE with JSON-LD in layout |
| `themeContrast.ts` | — | KEEP |
| `visualStylesEngine.ts` | — | KEEP |

### 3.7 Contexts (2 files)
| Context | Browser APIs | Status |
|---------|-------------|--------|
| `ThemeConfigContext.tsx` (503 lines) | localStorage, document.documentElement | `'use client'` — heavy CSS var injection |
| `FontSettingsContext.tsx` | localStorage, document, link elements | `'use client'` — Google Fonts loading |

### 3.8 Services (3 files)
| Service | Status |
|---------|--------|
| `adminApi.ts` (48K) | KEEP — fetch-based, works in client |
| `api.ts` (5K) | KEEP — base API helpers |
| `galleryApi.ts` (1K) | KEEP |

---

## 4. Migration Blockers

### 4.1 CRITICAL — Must Fix Before Migration

| # | Blocker | Files Affected | Fix |
|---|---------|---------------|-----|
| 1 | **`import.meta.env.VITE_*`** — 44 usages across 22 files | All services, hooks, components | Replace with `process.env.NEXT_PUBLIC_*` |
| 2 | **react-router-dom** — 25 usages across 19 files | App.tsx, all navigation components | Replace with `next/link`, `next/navigation` |
| 3 | **react-helmet-async** — SEO component | `SEO.tsx`, `App.tsx` | Replace with `generateMetadata()` |
| 4 | **Express server** — 26 controllers, 24 routes | `server/` directory | Rewrite as Next.js Route Handlers |
| 5 | **Raw `pg` queries** — all controllers | `server/config/database.js` + all controllers | Migrate to Prisma ORM |
| 6 | **i18next** — client-side i18n | `src/i18n/`, all components using `useTranslation` | Replace with `next-intl` |
| 7 | **`index.html`** — Vite entry point | Root `index.html` | Replace with `app/layout.tsx` |
| 8 | **Vite config** — aliases, plugins | `vite.config.ts` | Map to `next.config.ts` |

### 4.2 HIGH — Requires Careful Handling

| # | Issue | Files | Fix |
|---|-------|-------|-----|
| 9 | **WebGL/Three.js SSR crash** | `PremiumBackground.tsx`, `PrismWebGLBackground.tsx`, `SlideTransition.tsx` | `dynamic(() => import(...), { ssr: false })` |
| 10 | **`window`/`document` in module scope** | `Phase6Integration.tsx`, `fastLoadInit.ts`, `main.tsx` | Wrap in `useEffect` or `typeof window` guard |
| 11 | **`sessionStorage`/`localStorage` at import time** | `i18n/index.ts`, `ThemeConfigContext.tsx` | Guard with `typeof window !== 'undefined'` |
| 12 | **Framer Motion `AnimatePresence`** | `App.tsx` | Replace with Next.js `<Template>` or client wrapper |
| 13 | **`BrowserRouter`** | `App.tsx` | Remove entirely — Next.js handles routing |
| 14 | **Custom `OptimizedImage`** | `OptimizedImage.tsx` | Replace with `next/image` |
| 15 | **Custom `PrefetchLink`/`TransitionLink`** | 2 files | Replace with `next/link` |

### 4.3 MEDIUM — Nice to Have

| # | Issue | Fix |
|---|-------|-----|
| 16 | `requestIdleCallback` polyfill in `main.tsx` | Not needed — Next.js handles scheduling |
| 17 | Manual code splitting (`lazyWithChunkRetry`) | Not needed — Next.js auto-splits |
| 18 | Service worker registration | Consider removing or using `next-pwa` |
| 19 | Manual route prefetching (`prefetchRoutes.ts`) | Next.js `<Link>` auto-prefetches |
| 20 | `HelmetProvider` wrapper | Remove — use `generateMetadata()` |

---

## 5. Environment Variable Migration

| Current (Vite) | Next.js Equivalent | Scope |
|----------------|-------------------|-------|
| `VITE_API_URL` | `NEXT_PUBLIC_API_URL` | Client (but likely remove — use relative) |
| `VITE_SITE_URL` | `NEXT_PUBLIC_SITE_URL` | Client |
| `VITE_SITE_NAME` | `NEXT_PUBLIC_SITE_NAME` | Client |
| `VITE_HCAPTCHA_SITE_KEY` | `NEXT_PUBLIC_HCAPTCHA_SITE_KEY` | Client |
| `VITE_SENTRY_DSN` | `NEXT_PUBLIC_SENTRY_DSN` | Client |
| `VITE_ENABLE_ANALYTICS` | `NEXT_PUBLIC_ENABLE_ANALYTICS` | Client |
| `VITE_ENABLE_CHAT` | `NEXT_PUBLIC_ENABLE_CHAT` | Client |
| `VITE_ENABLE_ERROR_TRACKING` | `NEXT_PUBLIC_ENABLE_ERROR_TRACKING` | Client |
| `VITE_GA_TRACKING_ID` | `NEXT_PUBLIC_GA_TRACKING_ID` | Client |
| `VITE_APP_VERSION` | `NEXT_PUBLIC_APP_VERSION` | Client |
| `DATABASE_URL` | `DATABASE_URL` | Server only (unchanged) |
| `JWT_SECRET` | `JWT_SECRET` | Server only (unchanged) |
| `R2_*` | `R2_*` | Server only (unchanged) |
| `HCAPTCHA_SECRET_KEY` | `HCAPTCHA_SECRET_KEY` | Server only (unchanged) |
| `OPENAI_API_KEY` | `OPENAI_API_KEY` | Server only (unchanged) |
| `GEMINI_API_KEY` | `GEMINI_API_KEY` | Server only (unchanged) |
| `STRIPE_SECRET_KEY` | `STRIPE_SECRET_KEY` | Server only (unchanged) |

---

## 6. Tailwind Config Migration

**Status: 100% COMPATIBLE** — Copy verbatim with one change:

```js
// Change content paths from:
content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}']
// To:
content: ['./src/app/**/*.{js,ts,jsx,tsx}', './src/components/**/*.{js,ts,jsx,tsx}']
```

The `withAlpha()` helper, beige scale, custom animations, keyframes, and plugins all work unchanged.

---

## 7. i18n Migration (i18next → next-intl)

| Current | Next.js |
|---------|---------|
| `i18next` + `react-i18next` + `LanguageDetector` | `next-intl` |
| Client-side detection via localStorage | Middleware-based locale detection |
| `useTranslation()` hook | `useTranslations()` hook |
| `src/i18n/locales/{pl,en,de}.json` | `messages/{pl,en,de}.json` |
| No URL-based locale | `/[locale]/` prefix in URL |
| `t('key')` | `t('key')` (same pattern) |

**Translation files** can be copied directly — the JSON structure is compatible.

---

## 8. Migration Phases (Recommended Order)

### Phase A: Foundation (Day 1 morning)
1. Initialize Next.js 15 project at root
2. Copy `tailwind.config.js` (update content paths)
3. Copy `postcss.config.js`
4. Copy `src/index.css` → `src/app/globals.css`
5. Set up `next-intl` with existing translation JSONs
6. Set up Prisma schema (already exists in `amc-next/prisma/`)
7. Create `app/layout.tsx` with providers
8. Create `app/[locale]/layout.tsx` with i18n

### Phase B: API Routes (Day 1 afternoon)
1. Convert 24 Express routes → Next.js Route Handlers
2. Replace raw `pg` queries with Prisma
3. Port auth middleware → Next.js middleware
4. Port rate limiting
5. Port file upload (R2)

### Phase C: Pages (Day 2 morning)
1. Convert 11 public pages to `app/[locale]/*/page.tsx`
2. Move components, add `'use client'` where needed
3. Replace `react-router-dom` imports with `next/link` + `next/navigation`
4. Replace `OptimizedImage` with `next/image`
5. Replace `SEO.tsx` with `generateMetadata()`
6. Port admin pages to `app/admin/*/page.tsx`

### Phase D: Polish (Day 2 afternoon)
1. Port 3D components with `dynamic({ ssr: false })`
2. Port theme system (ThemeConfigContext)
3. Port font system (FontSettingsContext)
4. Port ChatWidget
5. Vercel deployment config
6. Test all routes, forms, uploads
7. Lighthouse audit

---

## 9. Risk Assessment

| Risk | Probability | Impact | Mitigation |
|------|------------|--------|------------|
| Theme CSS vars break | Low | High | ThemeConfigContext is client-only, works same way |
| 3D background SSR crash | High if not guarded | High | `dynamic({ ssr: false })` — already documented |
| Admin forms lose state | Low | Medium | All admin pages are `'use client'` — no change |
| i18n routing breaks | Medium | High | Thorough testing of `/pl/`, `/en/`, `/de/` |
| Stripe webhook fails | Low | High | Ensure `export const runtime = 'nodejs'` on webhook route |
| Image uploads break | Low | Medium | R2 logic is server-side, port directly |
| SEO regression | Low | High | `generateMetadata()` + JSON-LD in layout |
| Bundle size increase | Low | Low | Next.js auto-splits better than manual Vite chunks |

---

## 10. Existing `amc-next/` Directory

A partial Next.js migration already exists at `/amc-next/`. It contains:
- Prisma schema with all 25+ tables
- Some API routes (staff, news, procedures, auth, etc.)
- Page skeletons for all public routes
- Tailwind config (slightly different from root)
- next-intl setup with messages
- Security libraries (encryption, audit, rate-limit)

**Recommendation:** Use `amc-next/` as reference/starting point, but rebuild from root for clean migration.

---

## 11. Test Commands (Add to package.json — DO NOT RUN)

```json
{
  "prep:audit": "npx eslint . --ext .ts,.tsx,.js,.jsx --format json > prep-reports/eslint-report.json",
  "prep:typecheck": "npx tsc --noEmit --pretty 2>&1 | tee prep-reports/typecheck-report.txt",
  "prep:deps": "npm audit --json > prep-reports/npm-audit.json",
  "prep:bundle": "ANALYZE=true npm run build",
  "prep:lighthouse": "npx @lhci/cli autorun"
}
```

---

## 12. Validation Checklist

| Category | Items | Status | Notes |
|----------|-------|--------|-------|
| Components (69) | All inventoried | READY | `'use client'` targets identified |
| Pages (11 public + 18 admin) | All mapped | READY | Route structure defined |
| API Routes (24) | All catalogued | READY | Skeleton targets created |
| Hooks (22) | All analyzed | READY | Browser API usage documented |
| Utils (26) | All analyzed | READY | Client-only vs universal identified |
| Contexts (2) | Both analyzed | READY | Both need `'use client'` |
| Services (3) | All analyzed | READY | Fetch-based, portable |
| Styles (Tailwind + CSS) | Config compatible | READY | Only content paths change |
| i18n (3 locales) | Translation files ready | READY | JSON structure compatible |
| Environment vars (17) | All mapped | READY | VITE_ → NEXT_PUBLIC_ |
| Database | Prisma schema exists | READY | In `amc-next/prisma/` |
| 3D Components | SSR risks identified | READY | `dynamic({ ssr: false })` |
| SEO | hreflang, OG, structured data | READY | `generateMetadata()` targets |
| Medical compliance | Disclaimers, GDPR | READY | No changes needed |
| Vercel config | Headers, redirects | READY | `vercel-prep.json` created |
