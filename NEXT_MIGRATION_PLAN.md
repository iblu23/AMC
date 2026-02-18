# Next.js 15+ Migration Plan — AMC Art Medical Center

## Current Stack
- **Frontend**: Vite + React 18 + react-router-dom + Tailwind + Zustand
- **Backend**: Express.js (serverless on Vercel via `api/index.js`)
- **Database**: Neon PostgreSQL (raw `pg` queries)
- **Storage**: Vercel Blob
- **i18n**: react-i18next + JSON files + DB content_translations table
- **Deployment**: Vercel (Vite build + Express serverless function)

## Target Stack
- **Framework**: Next.js 15+ (App Router)
- **Frontend**: React 19 + next-intl + Tailwind + shadcn/ui
- **Backend**: Next.js Route Handlers (`/app/api/*/route.ts`)
- **Database**: Vercel Postgres (Prisma ORM)
- **Storage**: Vercel Blob (unchanged)
- **i18n**: next-intl with middleware locale detection
- **Deployment**: Vercel (auto-detected Next.js)

---

## Phase 1: Initialize Next.js Project (alongside existing)

```bash
# Create new Next.js project in a subdirectory
npx create-next-app@latest amc-next --typescript --tailwind --app --src-dir
cd amc-next
npm install next-intl @vercel/postgres @vercel/blob prisma @prisma/client
npm install lucide-react framer-motion zustand
npx shadcn@latest init
```

### Key Config Files
- `next.config.ts` — i18n locales, image domains, env vars
- `middleware.ts` — next-intl locale detection
- `prisma/schema.prisma` — DB schema (migrate from raw SQL)

---

## Phase 2: Prisma Schema (from existing raw SQL)

Map existing `database.js` CREATE TABLE statements to Prisma schema:

```prisma
model Staff {
  id                  Int      @id @default(autoincrement())
  name                String
  title               String
  specialization      String?
  bio                 String?
  email               String?
  phone               String?
  imageUrl            String?  @map("image_url")
  orderIndex          Int      @default(0) @map("order_index")
  isActive            Int      @default(1) @map("is_active")
  consultationStatus  String   @default("available") @map("consultation_status")
  // ... etc
  translations        ContentTranslation[]
  media               ProfilesMedia[]
}

model ContentTranslation {
  id          Int    @id @default(autoincrement())
  entityType  String @map("entity_type")
  entityId    Int    @map("entity_id")
  fieldName   String @map("field_name")
  lang        String // pl, en, de
  value       String
  autoTranslated Int @default(0) @map("auto_translated")
  @@unique([entityType, entityId, fieldName, lang])
}

model ProfilesMedia {
  id          Int    @id @default(autoincrement())
  entityType  String @map("entity_type")
  entityId    Int    @map("entity_id")
  mediaType   String @map("media_type") // 'profile' | 'desc'
  url         String
  altText     String? @map("alt_text")
  orderIndex  Int    @default(0) @map("order_index")
}
```

---

## Phase 3: Migrate Express Routes → Next.js Route Handlers

### Mapping Table

| Express Route | Next.js Route Handler |
|---|---|
| `server/controllers/staffController.js` | `app/api/staff/route.ts` |
| `server/controllers/proceduresController.js` | `app/api/procedures/route.ts` |
| `server/controllers/newsController.js` | `app/api/news/route.ts` |
| `server/controllers/servicesController.js` | `app/api/services/route.ts` |
| `server/controllers/authController.js` | `app/api/auth/route.ts` |
| `server/controllers/bookingsController.js` | `app/api/bookings/route.ts` |
| `server/controllers/chatbotController.js` | `app/api/chatbot/route.ts` |
| `server/controllers/translationsController.js` | `app/api/translations/route.ts` |
| `server/controllers/aiFormController.js` | `app/api/ai/fill-form/route.ts` |
| `server/controllers/profilesMediaController.js` | `app/api/profiles-media/route.ts` |

### Pattern for each route handler:

```typescript
// app/api/staff/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function GET(request: NextRequest) {
  const lang = request.nextUrl.searchParams.get('lang') || 'pl';
  const staff = await prisma.staff.findMany({ where: { isActive: 1 } });
  // Apply translations...
  return NextResponse.json({ success: true, data: staff });
}
```

---

## Phase 4: Set Up next-intl

### `middleware.ts`
```typescript
import createMiddleware from 'next-intl/middleware';
export default createMiddleware({
  locales: ['pl', 'en', 'de'],
  defaultLocale: 'pl',
  localeDetection: true,
});
export const config = { matcher: ['/((?!api|_next|.*\\..*).*)'] };
```

### `messages/pl.json`, `messages/en.json`, `messages/de.json`
Copy from existing `src/i18n/locales/*.json` files.

### `app/[locale]/layout.tsx`
```typescript
import { NextIntlClientProvider } from 'next-intl';
import { getMessages } from 'next-intl/server';

export default async function LocaleLayout({ children, params }) {
  const messages = await getMessages();
  return (
    <NextIntlClientProvider messages={messages}>
      {children}
    </NextIntlClientProvider>
  );
}
```

---

## Phase 5: Migrate React Components

### Components that copy directly (minimal changes):
Most existing `src/components/*.tsx` files can be copied with these changes:
1. Replace `useTranslation()` → `useTranslations()` (next-intl)
2. Replace `react-router-dom` `<Link>` → Next.js `<Link>`
3. Replace `useNavigate()` → `useRouter()` from `next/navigation`
4. Replace `useParams()` → `useParams()` from `next/navigation`
5. Remove `react-helmet-async` → use Next.js `metadata` API

### Components needing significant changes:
- `App.tsx` (router) → `app/[locale]/layout.tsx` + page files
- `SEO.tsx` → Next.js `generateMetadata()` per page
- Theme system (OKLCH) → keep as-is, move to `app/globals.css`

---

## Phase 6: Page Migration

| Current Route (react-router) | Next.js Page |
|---|---|
| `/` | `app/[locale]/page.tsx` |
| `/zespol` | `app/[locale]/zespol/page.tsx` |
| `/zabiegi` | `app/[locale]/zabiegi/page.tsx` |
| `/aktualnosci` | `app/[locale]/aktualnosci/page.tsx` |
| `/cennik` | `app/[locale]/cennik/page.tsx` |
| `/rezerwacja` | `app/[locale]/rezerwacja/page.tsx` |
| `/kontakt` | `app/[locale]/kontakt/page.tsx` |
| `/admin/*` | `app/admin/[...path]/page.tsx` (no locale prefix) |

---

## Phase 7: Vercel Deployment

### `next.config.ts`
```typescript
import createNextIntlPlugin from 'next-intl/plugin';
const withNextIntl = createNextIntlPlugin();

export default withNextIntl({
  images: {
    remotePatterns: [
      { protocol: 'https', hostname: '*.public.blob.vercel-storage.com' },
    ],
  },
});
```

### Environment Variables (Vercel Dashboard)
- `POSTGRES_URL` — Vercel Postgres connection string
- `GEMINI_API_KEY` — Google Gemini API key
- `BLOB_READ_WRITE_TOKEN` — Vercel Blob token
- `JWT_SECRET` — Auth JWT secret
- `STRIPE_SECRET_KEY` — Stripe payments

### Deploy
```bash
git push origin main  # Vercel auto-builds
```

---

## Migration Order (Recommended)

1. **Set up Next.js project** with Prisma + next-intl
2. **Migrate database** — run `prisma db pull` against existing Neon DB
3. **Port API routes** one by one (staff → procedures → news → etc.)
4. **Port pages** one by one (home → staff → procedures → etc.)
5. **Port admin dashboard** (largest effort — many components)
6. **Port theme system** (OKLCH resolver, CSS variables)
7. **Test all locales** (PL/EN/DE)
8. **Switch Vercel project** from Vite to Next.js
9. **Remove old Vite/Express code**

---

## Risk Assessment

| Risk | Mitigation |
|---|---|
| Theme system (OKLCH) breaks | Keep CSS variables approach, test thoroughly |
| 3D components (Three.js) | Use `dynamic(() => import(...), { ssr: false })` |
| Admin dashboard complexity | Migrate last, keep as client-only pages |
| Database migration | Use `prisma db pull` to introspect existing schema |
| SEO regression | Compare Lighthouse scores before/after |

---

## Estimated Effort
- **Phase 1-2**: 1 day (setup + Prisma)
- **Phase 3**: 2-3 days (API routes)
- **Phase 4**: 0.5 day (next-intl)
- **Phase 5-6**: 3-5 days (components + pages)
- **Phase 7**: 0.5 day (deployment)
- **Total**: ~7-10 days for a complete migration
