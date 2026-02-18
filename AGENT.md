# AMC-VISION Agent Configuration

**Last Audited**: February 18, 2026 — all file references verified against actual codebase.

## Workspace Overview

**Project**: AMC-VISION (Art Medical Center Website)
**Type**: Luxury medical aesthetics website with advanced theme system
**Primary Stack**: Next.js 15 + Prisma + TypeScript + Tailwind CSS + PostgreSQL (Neon)
**Legacy Stack**: React 18 + Vite + Express (root `/` — being phased out)
**Deployment**: Vercel + Neon (PostgreSQL) + Cloudflare R2 (storage)

## Agent Skills & Capabilities

### 🏗️ Next.js Architecture (Primary — `amc-next/`)
- **Server Components**: All 11 locale pages are async Server Components with `generateMetadata`
- **ISR**: Incremental Static Regeneration (600s–86400s per route)
- **Client Islands**: Interactive parts extracted to `'use client'` components (forms, filters, carousel)
- **Server Actions**: Contact/consultation forms use `useActionState` + Zod validation
- **Code Splitting**: `next/dynamic` for below-fold components; `React.lazy()` for admin managers
- **SEO**: Dynamic sitemap, robots.txt, JSON-LD structured data, hreflang alternates
- **Fonts**: `next/font/local` (Inter Light/Medium/Bold), `--font-inter` CSS variable
- **Analytics**: Vercel Analytics + SpeedInsights in locale layout
- **i18n**: next-intl middleware (PL/EN/DE), 630+ translation keys per locale

### 🔒 Security Stack
- **Auth**: Clerk (conditional) + JWT (admin panel)
- **Encryption**: AES-256-GCM field-level encryption (`src/lib/encryption.ts`)
- **Rate Limiting**: Upstash Redis, 6 buckets (`src/lib/rate-limit.ts`)
- **GDPR**: Consent banner + data erasure API + audit logging
- **API Security**: Unified wrapper with RBAC (`src/lib/secure-api.ts`)

### 🔧 Backend Integration
- **Database**: PostgreSQL (Neon) with Prisma ORM (26 models)
- **File Storage**: Cloudflare R2 via AWS Sig V4 (`src/lib/r2.ts`)
- **API**: 30 route files, 18 endpoint groups
- **AI**: OpenAI chatbot (RAG) + Gemini form-fill

### 🎨 Theme System (Vite Legacy)
- **Read-Only ThemeConfigContext**: 150+ CSS custom properties via `useLayoutEffect`
- **Visual Styles Engine**: Zustand store for layout, typography, animation
- **Preset System**: 16 built-in presets + backend CRUD

## Agent Rules & Guidelines

### 📋 Development Workflow
1. **Server Components first** — only add `'use client'` to extracted interactive islands
2. **Direct Prisma access** in Server Components — no API round-trips for page data
3. **Wrap DB queries in try/catch** — build must succeed without DB connection
4. **`generateMetadata`** on every page — with hreflang alternates
5. **Prefer minimal edits** — single-line changes when sufficient
6. **Follow existing patterns** — maintain consistency with established code style

### 🎯 Code Quality Standards
- **TypeScript First**: All new code must have proper type definitions
- **No `any`**: Use `unknown` + type guards — FORBIDDEN: `: any`, `as any`
- **Default Exports**: Required for dynamic-imported and lazy-loaded components
- **Named Exports**: For client island components and utilities

### 🔒 Security Requirements
- **Secrets**: Never expose `JWT_SECRET`, `DATABASE_URL`, `R2_SECRET_ACCESS_KEY`, `OPENAI_API_KEY` to client
- **Validation**: Server Actions use Zod schemas; API routes use `secureApiHandler`
- **Storage**: Cloudflare R2 only — no Vercel Blob

## Key File Locations (`amc-next/`)

### Infrastructure
```
src/app/sitemap.ts                     # Dynamic sitemap (33 static + DB-driven)
src/app/robots.ts                      # Disallow /admin/ + /api/
src/app/actions/contact.ts             # Server Actions (submitContact, submitConsultation)
src/components/StructuredData.tsx       # JSON-LD MedicalClinic schema
src/lib/prisma.ts                      # Singleton PrismaClient
src/lib/r2.ts                          # R2 upload/delete (AWS Sig V4)
src/lib/encryption.ts                  # AES-256-GCM field encryption
src/lib/audit.ts                       # Immutable audit logging
src/lib/rate-limit.ts                  # Upstash Redis rate limiting
src/lib/secure-api.ts                  # Unified API security wrapper
src/lib/security-headers.ts            # CSP + HSTS headers
```

### Layouts & Shell
```
src/app/layout.tsx                     # Root: Metadata + Viewport + AuthProvider
src/app/[locale]/layout.tsx            # Locale: next/font + Analytics + StructuredData
src/app/[locale]/loading.tsx           # Route loading spinner
src/app/admin/layout.tsx               # Admin: minimal HTML shell
src/app/admin/loading.tsx              # Admin loading spinner
src/components/LocaleShell.tsx         # Shell: Header(static) + Footer/Partners/Chat/BG(dynamic)
```

### Client Island Components
```
src/components/procedures/CategoryFilter.tsx   # Interactive filter (startTransition)
src/components/news/NewsPagination.tsx          # URL-based pagination
src/components/contact/ContactForm.tsx          # useActionState + Server Action
src/components/contact/ConsultationForm.tsx     # useActionState + Server Action
src/components/booking/BookingFormClient.tsx     # Service selector + booking form
```

### Code Splitting Map
```
Static imports (critical path):
  └── LandingHeader.tsx

dynamic() — below-fold, SSR deferred:
  ├── Footer.tsx
  └── Partners.tsx

dynamic({ ssr: false }) — client-only:
  ├── ChatWidget.tsx
  ├── PremiumBackground.tsx
  ├── ConsentBanner (via consent-banner-wrapper.tsx)
  └── TestimonialCarousel.tsx (on home page)

React.lazy() — admin tab-based:
  ├── DashboardOverview, StaffManager, ProceduresManager
  ├── NewsManager, BookingsManager, PatientsManager
  ├── GalleryManager, TestimonialsManager
  └── ChatbotManager, SettingsManager
```

### Pages (all async Server Components)
```
src/app/[locale]/page.tsx              # Home (ISR 3600s)
src/app/[locale]/zabiegi/page.tsx      # Procedures (ISR 1800s, prisma.procedure)
src/app/[locale]/zespol/page.tsx       # Staff (ISR 3600s, prisma.staff)
src/app/[locale]/aktualnosci/page.tsx  # News (ISR 600s, prisma.news)
src/app/[locale]/galeria/page.tsx      # Gallery (ISR 1800s, prisma.gallerySection)
src/app/[locale]/cennik/page.tsx       # Pricing (ISR 1800s, prisma.procedure)
src/app/[locale]/kontakt/page.tsx      # Contact (SSG 86400s + ContactForm island)
src/app/[locale]/nasze-centrum/page.tsx # Our Center (SSG 86400s)
src/app/[locale]/dla-pacjentow/page.tsx # For Patients (SSG 86400s)
src/app/[locale]/rezerwacja/page.tsx   # Booking (force-dynamic, BookingFormClient)
src/app/[locale]/konsultacja/page.tsx  # Consultation (force-dynamic, ConsultationForm)
```

## Common Agent Tasks

### 🏗️ Next.js Feature Development
- **New page** → Create `src/app/[locale]/route/page.tsx` as async Server Component with `generateMetadata`
- **Interactive feature** → Extract to `src/components/feature/ClientIsland.tsx` with `'use client'`
- **Form submission** → Server Action in `src/app/actions/` with Zod validation
- **New API endpoint** → Route handler in `src/app/api/route/route.ts`
- **Admin feature** → Manager in `src/components/admin/`, add lazy import + tab in `AdminShell.tsx`

### 🚀 Optimization Tasks
- **Code splitting** → `next/dynamic` for below-fold, `React.lazy()` for admin tabs
- **Image optimization** → `next/image` with AVIF/WebP, proper `sizes` attribute
- **Bundle analysis** → Check build output for per-page JS sizes
- **Cache tuning** → Adjust `revalidate` constants per route

### 🔄 Deployment
- Set env vars in Vercel: `DATABASE_URL`, `JWT_SECRET`, `R2_*`, `OPENAI_API_KEY`, `STRIPE_*`
- Run `npx prisma db push` for schema sync
- Build: `npx prisma generate && npx next build`

## Testing & Verification

```bash
cd amc-next
npx prisma generate          # Generate Prisma client
npx next build               # Verify build passes
npx playwright test           # E2E tests
```

## Environment Variables (`amc-next/.env.local`)

```bash
DATABASE_URL=postgresql://...
JWT_SECRET=...
R2_ACCOUNT_ID=...
R2_BUCKET=amc-uploads
R2_PUBLIC_URL=https://pub-....r2.dev
R2_ACCESS_KEY_ID=...
R2_SECRET_ACCESS_KEY=...
OPENAI_API_KEY=...
STRIPE_SECRET_KEY=...
NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY=...
CLERK_SECRET_KEY=...
UPSTASH_REDIS_REST_URL=...
UPSTASH_REDIS_REST_TOKEN=...
ENCRYPTION_KEY=...
```

---

**Last Updated**: February 18, 2026
**Version**: 4.0.0
**Agent**: Cascade
