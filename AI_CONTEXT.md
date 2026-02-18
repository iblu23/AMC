# AI Context File — AMC-VISION

**Purpose**: This file provides AI assistants with project-specific rules, patterns, and architectural constraints to maintain consistency and prevent breaking changes.

**Last Audited**: February 18, 2026 — all file references verified against actual codebase.

---

## 🏗 Architecture Overview

AMC-VISION operates as **two co-located applications** sharing a Neon PostgreSQL database:

1. **Vite + Express SPA** (`/` root) — Legacy production app
2. **Next.js 15 App Router** (`/amc-next/`) — Primary production app, fully optimized

### Next.js App (`amc-next/`) — Primary

| Layer | Technology | Notes |
|-------|-----------|-------|
| Framework | Next.js 15 + App Router | Stable (no canary) |
| ORM | Prisma (26 models) | Direct DB access in Server Components |
| i18n | next-intl (PL/EN/DE) | Middleware-based locale detection |
| Auth | Clerk + JWT (admin) | Conditional ClerkProvider |
| Storage | Cloudflare R2 | AWS Sig V4 via `src/lib/r2.ts` |
| Fonts | `next/font/local` (Inter) | `--font-inter` CSS variable |
| Analytics | Vercel Analytics + SpeedInsights | In locale layout |
| Security | AES-256-GCM encryption, Upstash rate limiting, GDPR consent | Full stack |

### Rendering Strategy

| Route | Mode | Revalidation | Data Source |
|-------|------|-------------|-------------|
| `/` (home) | SSG + ISR | 3600s | translations only |
| `/zabiegi` | ISR | 1800s | `prisma.procedure` |
| `/zespol` | ISR | 3600s | `prisma.staff` |
| `/aktualnosci` | ISR | 600s | `prisma.news` + staff (author) |
| `/galeria` | ISR | 1800s | `prisma.gallerySection` + photos |
| `/cennik` | ISR | 1800s | `prisma.procedure` |
| `/kontakt` | SSG | 86400s | static + ContactForm island |
| `/nasze-centrum` | SSG | 86400s | translations only |
| `/dla-pacjentow` | SSG | 86400s | translations only |
| `/rezerwacja` | Dynamic | `force-dynamic` | `prisma.service` → BookingFormClient |
| `/konsultacja` | Dynamic | `force-dynamic` | ConsultationForm island |

### Code Splitting Strategy

| Component | Loading | Reason |
|-----------|---------|--------|
| `LandingHeader` | Static import | Above-fold, critical path |
| `Footer` | `dynamic()` | Below-fold |
| `Partners` | `dynamic()` | Below-fold |
| `ChatWidget` | `dynamic({ ssr: false })` | Client-only, non-critical |
| `PremiumBackground` | `dynamic({ ssr: false })` | Client-only, decorative |
| `ConsentBanner` | `dynamic({ ssr: false })` | Client-only, deferred |
| `TestimonialCarousel` | `dynamic({ ssr: false })` | Below-fold, client carousel |
| Admin managers (10) | `React.lazy()` | Tab-based, on-demand |

### Route Loading States
- `src/app/[locale]/loading.tsx` — Spinner for locale pages
- `src/app/admin/loading.tsx` — Spinner for admin panel

---

## 🚨 CRITICAL RULES (NEVER VIOLATE)

### 1. Server Components First (S5)
- ✅ All locale pages are **async Server Components** with `generateMetadata`
- ✅ Data fetched via Prisma directly (no API round-trip)
- ✅ Client interactivity isolated to **client island** components
- ❌ DO NOT add `'use client'` to page files — extract interactive parts to separate components
- **Pattern**: Server Component renders data → passes props to client island

### 2. Theme System Integrity (S5)
- ✅ Theme loaded from localStorage on mount, CSS vars injected via `useLayoutEffect`
- ✅ Color math uses HSL helpers in `src/utils/themeContrast.ts`
- ❌ DO NOT mutate theme state after initialization
- **File**: `src/contexts/ThemeConfigContext.tsx` (Vite app)

### 3. Architecture Lock (S5)
- ✅ Zustand for visual styles (`src/stores/visualStylesStore.ts`)
- ✅ React Context for theme/fonts (Vite app)
- ❌ FORBIDDEN: Redux, MobX, Recoil, Jotai

### 4. Storage: Cloudflare R2 (S5)
- ✅ R2 client in `amc-next/src/lib/r2.ts` (AWS Sig V4 via `crypto.subtle`)
- ✅ Upload routes: images, gallery photos, profile media, section backgrounds
- ❌ DO NOT use Vercel Blob — migrated to R2
- **Env vars**: `R2_ACCOUNT_ID`, `R2_BUCKET`, `R2_PUBLIC_URL`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`

### 5. Type Safety (S4)
- ❌ FORBIDDEN: `: any`, `as any`
- ✅ Use `unknown` and type guards
- ✅ Shared types in `src/types/theme.ts`

### 6. Security (S5)
- ❌ FORBIDDEN in frontend: `JWT_SECRET`, `DATABASE_URL`, `R2_SECRET_ACCESS_KEY`, `OPENAI_API_KEY`
- ✅ Server Actions with Zod validation (`src/app/actions/contact.ts`)
- ✅ Clerk auth + RBAC via `src/lib/secure-api.ts`
- ✅ AES-256-GCM field encryption via `src/lib/encryption.ts`
- ✅ Upstash rate limiting via `src/lib/rate-limit.ts`
- ✅ GDPR consent banner + data erasure API

### 7. Accessibility (S5)
- ✅ WCAG 2.1 AA compliance mandatory
- ✅ All form inputs have labels
- ✅ Semantic HTML (`<main>`, `<article>`, `<nav>`, `<time>`)

---

## 📋 Coding Conventions

### Next.js Page Pattern (Server Component)
```typescript
import { getTranslations, setRequestLocale } from 'next-intl/server';
import type { Metadata } from 'next';
import { prisma } from '@/lib/prisma';

export const revalidate = 3600; // ISR interval

interface Props { params: Promise<{ locale: string }>; }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
    const { locale } = await params;
    const t = await getTranslations({ locale });
    return {
        title: t('page.title'),
        alternates: { canonical: `/${locale}/path`, languages: { pl: '/pl/path', en: '/en/path', de: '/de/path' } },
    };
}

export default async function PageName({ params }: Props) {
    const { locale } = await params;
    setRequestLocale(locale);
    const data = await prisma.model.findMany({ where: { isActive: 1 } });
    return <main>...</main>;
}
```

### Client Island Pattern
```typescript
'use client';
import { startTransition, useState } from 'react';

export function InteractiveFilter({ items }: { items: Item[] }) {
    const [filter, setFilter] = useState<string | null>(null);
    // ... interactive logic
}
```

### Server Action Pattern
```typescript
'use server';
import { z } from 'zod';

const Schema = z.object({ name: z.string().min(2), email: z.string().email() });

export async function submitForm(_prev: Result | null, formData: FormData): Promise<Result> {
    const parsed = Schema.safeParse(Object.fromEntries(formData));
    if (!parsed.success) return { success: false, error: '...' };
    // ... process
    return { success: true };
}
```

### Import Order
```typescript
// 1. React / Next.js
import { Suspense } from 'react';
import { getTranslations } from 'next-intl/server';

// 2. Third-party
import { prisma } from '@/lib/prisma';

// 3. Internal components
import { ClientIsland } from '@/components/feature/ClientIsland';

// 4. Types
import type { Metadata } from 'next';
```

---

## 🗂 Next.js Module Map (`amc-next/`)

### Infrastructure
| Module | Responsibility |
|--------|---------------|
| `src/app/sitemap.ts` | Dynamic sitemap (33 static + DB-driven news/procedures, hreflang) |
| `src/app/robots.ts` | Disallow /admin/ + /api/, link to sitemap.xml |
| `src/components/StructuredData.tsx` | JSON-LD MedicalClinic schema |
| `src/app/actions/contact.ts` | Server Actions: submitContact + submitConsultation (Zod) |
| `src/lib/prisma.ts` | Singleton PrismaClient |
| `src/lib/r2.ts` | R2 upload/delete (AWS Sig V4) |
| `src/lib/encryption.ts` | AES-256-GCM field encryption |
| `src/lib/audit.ts` | Immutable audit logging |
| `src/lib/rate-limit.ts` | Upstash Redis rate limiting (6 buckets) |
| `src/lib/secure-api.ts` | Unified API security wrapper |
| `src/lib/security-headers.ts` | Full CSP + HSTS headers |

### Client Island Components
| Component | Location | Purpose |
|-----------|----------|---------|
| `ProcedureCategoryFilter` | `src/components/procedures/CategoryFilter.tsx` | Interactive filter with `startTransition` |
| `NewsPagination` | `src/components/news/NewsPagination.tsx` | URL-based pagination |
| `ContactForm` | `src/components/contact/ContactForm.tsx` | `useActionState` + Server Action |
| `ConsultationForm` | `src/components/contact/ConsultationForm.tsx` | `useActionState` + Server Action |
| `BookingFormClient` | `src/components/booking/BookingFormClient.tsx` | Service selector + booking form |

### Shell Components (in `LocaleShell.tsx`)
| Component | Import | SSR |
|-----------|--------|-----|
| `LandingHeader` | Static | Yes |
| `Footer` | `dynamic()` | Yes (deferred) |
| `Partners` | `dynamic()` | Yes (deferred) |
| `ChatWidget` | `dynamic({ ssr: false })` | No |
| `PremiumBackground` | `dynamic({ ssr: false })` | No |

### Admin (10 lazy managers in `AdminShell.tsx`)
- DashboardOverview, StaffManager, ProceduresManager, NewsManager
- BookingsManager, PatientsManager, GalleryManager, TestimonialsManager
- ChatbotManager, SettingsManager

### API Routes (30 route files, 18 endpoint groups)
- **Auth**: login, register, me
- **Content**: staff, news, procedures (+ [id] + steps), services, specialties
- **Bookings**: CRUD + available-slots
- **Payments**: Stripe
- **Patients**: CRUD
- **Gallery**: gallery-sections + [sectionKey]/photos
- **Media**: images/upload, profiles-media, section-backgrounds
- **Settings**: site settings + theme-presets CRUD + active
- **AI**: fill-form, fill-form-multilingual, form-schemas
- **Chatbot**: message, status, config
- **Security**: consent, patient-data, audit-logs, data-erasure, security-check
- **Dashboard**: stats
- **Translations**: CRUD
- **Contact**: form submission

---

## 🔄 Data Flow Patterns

### Server Component Data Flow
```
Browser requests page
    ↓
Next.js middleware (locale detection + security headers)
    ↓
Server Component renders
    ├─→ getTranslations({ locale }) — i18n strings
    ├─→ prisma.model.findMany() — DB data (no API round-trip)
    └─→ generateMetadata() — SEO meta tags
    ↓
HTML streamed to browser (data already in markup)
    ↓
Client islands hydrate (only interactive parts)
```

### Server Action Flow (Contact/Consultation Forms)
```
User submits form
    ↓
useActionState dispatches FormData to Server Action
    ↓
Server Action validates with Zod
    ├─→ Invalid → return { success: false, error }
    └─→ Valid → POST to internal API → return { success: true }
    ↓
Client re-renders with result (no full page reload)
```

### R2 Upload Flow
```
Admin uploads file (FormData)
    ↓
API route receives multipart
    ↓
r2Upload(key, buffer, contentType)
    ├─→ AWS Sig V4 signed PUT to R2
    └─→ Return public URL (R2_PUBLIC_URL/key)
    ↓
Save URL to PostgreSQL via Prisma
```

---

## 🚀 Performance Budget (Next.js)

| Metric | Target | Current |
|--------|--------|---------|
| First Load JS (shared) | < 110 KB | ~102 KB |
| Per-page JS | < 5 KB | 0.2–1.8 KB |
| ISR revalidation | 600s–86400s | ✅ |
| Image format | AVIF > WebP | ✅ (next.config.ts) |
| Image cache | 1 year | ✅ (minimumCacheTTL: 31536000) |
| Static cache | Immutable | ✅ (/_next/static headers) |
| New dependency | < 40 KB gzip | Requires approval |

### `next.config.ts` Optimizations
- `formats: ['image/avif', 'image/webp']`
- `minimumCacheTTL: 31536000` (1 year)
- `optimizePackageImports: ['lucide-react', 'framer-motion', '@tanstack/react-query']`
- `compress: true`, `productionBrowserSourceMaps: false`
- Static/image cache headers (immutable, stale-while-revalidate)

---

## ⚠️ Common Pitfalls (AVOID)

### 1. Adding 'use client' to Pages
```typescript
// ❌ WRONG — makes entire page client-rendered
'use client';
export default function Page() { ... }

// ✅ CORRECT — Server Component + client island
export default async function Page() {
    const data = await prisma.model.findMany();
    return <ClientIsland data={data} />;
}
```

### 2. Fetching Data via API in Server Components
```typescript
// ❌ WRONG — unnecessary network hop
const res = await fetch('/api/procedures');

// ✅ CORRECT — direct Prisma access
const procedures = await prisma.procedure.findMany({ where: { isActive: 1 } });
```

### 3. Missing try/catch on DB Queries
```typescript
// ❌ WRONG — build fails if DB unavailable
const data = await prisma.news.findMany();

// ✅ CORRECT — graceful fallback
let data = [];
try { data = await prisma.news.findMany(); } catch { /* DB unavailable during build */ }
```

### 4. Using `any` Type
```typescript
// ❌ FORBIDDEN
const data: any = await fetch('/api/data');

// ✅ CORRECT
interface ApiResponse { items: Item[] }
const data: ApiResponse = await res.json();
```

### 5. Exposing Secrets
```typescript
// ❌ FORBIDDEN in client components
process.env.DATABASE_URL
process.env.R2_SECRET_ACCESS_KEY

// ✅ Only in Server Components, API routes, Server Actions
```

---

## 🧪 Testing & Verification

### Before Committing
- [ ] `npx prisma generate && npx next build` passes
- [ ] No `any` type introduced
- [ ] WCAG AA contrast maintained
- [ ] `generateMetadata` present on all pages
- [ ] DB queries wrapped in try/catch
- [ ] Client islands have `'use client'` directive

### Build Verification
```bash
cd amc-next
npx prisma generate
npx next build
```

---

## 📚 Additional Reading

- `ARCHITECTURE.md` — System architecture, data flow, performance
- `PROJECT_MAP.md` — Detailed dependency graph and navigation guide
- `AGENT.md` — Agent capabilities and task patterns
- `DEPLOYMENT.md` — Production deployment guide

---

**Last Updated**: February 18, 2026
**AI Optimization Level**: Maximum
**Ruleset Version**: 4.0.0
