# Legacy Vite Application - DEPRECATED

**Status:** DEPRECATED - Do not modify or expand  
**Created:** Pre-2026  
**Superseded by:** Next.js 15 App Router (`src/app/`)

---

## Migration Status

This directory contains the original Vite-based React application that has been migrated to Next.js 15 App Router. All routes and features have been ported to the new architecture.

### Route Migration Map

| Legacy Route (Vite) | Next.js App Router                                                                                                | Status        |
| ------------------- | ----------------------------------------------------------------------------------------------------------------- | ------------- |
| `/` (Home)          | [`src/app/[locale]/(marketing)/page.tsx`](<../src/app/[locale]/(marketing)/page.tsx>)                             | ✅ Migrated   |
| `/nasze-centrum`    | [`src/app/[locale]/(marketing)/nasze-centrum/page.tsx`](<../src/app/[locale]/(marketing)/nasze-centrum/page.tsx>) | ✅ Migrated   |
| `/zespol`           | [`src/app/[locale]/(marketing)/zespol/page.tsx`](<../src/app/[locale]/(marketing)/zespol/page.tsx>)               | ✅ Migrated   |
| `/zabiegi`          | [`src/app/[locale]/(marketing)/zabiegi/page.tsx`](<../src/app/[locale]/(marketing)/zabiegi/page.tsx>)             | ✅ Migrated   |
| `/dla-pacjentow`    | [`src/app/[locale]/(marketing)/dla-pacjentow/page.tsx`](<../src/app/[locale]/(marketing)/dla-pacjentow/page.tsx>) | ✅ Migrated   |
| `/cennik`           | [`src/app/[locale]/(marketing)/cennik/page.tsx`](<../src/app/[locale]/(marketing)/cennik/page.tsx>)               | ✅ Migrated   |
| `/aktualnosci`      | [`src/app/[locale]/(marketing)/aktualnosci/page.tsx`](<../src/app/[locale]/(marketing)/aktualnosci/page.tsx>)     | ✅ Migrated   |
| `/galeria`          | [`src/app/[locale]/(marketing)/galeria/page.tsx`](<../src/app/[locale]/(marketing)/galeria/page.tsx>)             | ✅ Migrated   |
| `/kontakt`          | [`src/app/[locale]/(marketing)/kontakt/page.tsx`](<../src/app/[locale]/(marketing)/kontakt/page.tsx>)             | ✅ Migrated   |
| `/rezerwacja`       | [`src/app/[locale]/(marketing)/rezerwacja/page.tsx`](<../src/app/[locale]/(marketing)/rezerwacja/page.tsx>)       | ✅ Migrated   |
| `/konsultacja`      | [`src/app/[locale]/(marketing)/konsultacja/page.tsx`](<../src/app/[locale]/(marketing)/konsultacja/page.tsx>)     | ✅ Migrated   |
| `/konsultacje`      | [`src/app/[locale]/(marketing)/konsultacje/page.tsx`](<../src/app/[locale]/(marketing)/konsultacje/page.tsx>)     | ✅ Migrated   |
| `/admin/login`      | [`src/app/[locale]/admin/login/page.tsx`](../src/app/[locale]/admin/login/page.tsx)                               | ✅ Migrated   |
| `/admin`            | [`src/app/[locale]/admin/page.tsx`](../src/app/[locale]/admin/page.tsx)                                           | ✅ Migrated   |
| `/api-demo`         | Not migrated (development only)                                                                                   | ⚠️ Deprecated |

### Component Migration

| Legacy Component    | Next.js Location                                                                        | Status      |
| ------------------- | --------------------------------------------------------------------------------------- | ----------- |
| `PremiumBackground` | [`src/components/3d/PremiumBackground.tsx`](../src/components/3d/PremiumBackground.tsx) | ✅ Migrated |
| `ErrorBoundary`     | [`src/components/ErrorBoundary.tsx`](../src/components/ErrorBoundary.tsx)               | ✅ Migrated |
| `ChatWidget`        | [`src/components/ChatWidget.tsx`](../src/components/ChatWidget.tsx)                     | ✅ Migrated |
| `Footer`            | [`src/components/Footer.tsx`](../src/components/Footer.tsx)                             | ✅ Migrated |
| `Partners`          | [`src/components/Partners.tsx`](../src/components/Partners.tsx)                         | ✅ Migrated |
| `LandingHeader`     | [`src/components/LandingHeader.tsx`](../src/components/LandingHeader.tsx)               | ✅ Migrated |

### Features Migrated

- ✅ **Routing**: React Router → Next.js App Router with i18n (`next-intl`)
- ✅ **3D Background**: Three.js with R3F preserved
- ✅ **Page Transitions**: Framer Motion preserved
- ✅ **Authentication**: JWT-based auth with middleware
- ✅ **Admin Dashboard**: Full admin panel with CRUD operations
- ✅ **Booking System**: Consultation and booking flows
- ✅ **Gallery**: 3D gallery with sections
- ✅ **Contact Forms**: With hCaptcha validation
- ✅ **Analytics**: Vercel Analytics + Speed Insights

---

## What's Different in Next.js Version

1. **Server Components**: Most pages now use SSR by default
2. **i18n**: Multi-language support via `next-intl` (pl, en, de)
3. **API Routes**: Express-style handlers → Next.js Route Handlers
4. **Database**: Raw SQL via `pg` (with partial Drizzle ORM migration in progress)
5. **Middleware**: Request ID propagation and locale detection

---

## Deprecation Notice

**This directory is frozen.** Do not:

- ❌ Add new components or pages
- ❌ Modify existing code
- ❌ Import from `legacy/` in the main codebase
- ❌ Use as reference for new features

**This code is retained for:**

- Historical reference
- Feature comparison during QA
- Rollback contingency (last resort)

---

## Removal Plan

This directory can be safely removed after:

1. ✅ All routes verified working in Next.js
2. ✅ All components confirmed migrated
3. ✅ No imports from `legacy/` in main codebase (verified: 0 imports)
4. ⏳ QA sign-off on all features
5. ⏳ 30-day grace period in production

**Recommended removal date:** After 2026-03-22

---

_Last updated: 2026-02-22_
