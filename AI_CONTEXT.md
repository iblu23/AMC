# AI_CONTEXT.md — AMC-VISION v4.1

## Dual-App Architecture
- **Vite+Express SPA** (`/`) — current production, deployed on Vercel
- **Next.js 15** (`/amc-next/`) — migration target (partially complete)
- **Shared**: Neon PostgreSQL DB, Cloudflare R2 storage

## Stack (Vite App — Production)
React 18 + Vite + Express serverless on Vercel. TanStack Query, Framer Motion, i18next (PL/EN/DE), Three.js (PremiumBackground). Theme: read-only ThemeConfigContext (150+ CSS vars, HSL, `useLayoutEffect`). Visual styles: Zustand (`visualStylesStore`). 29 lazy routes via `lazyWithChunkRetry`.

## Stack (Next.js — `amc-next/`)
Next.js 15 + App Router + Prisma (26 models) + next-intl + Clerk auth. 11 locale pages (async Server Components, ISR 600s–86400s). R2 storage via `src/lib/r2.ts`. Security: AES-256-GCM, Upstash rate-limit, GDPR consent.

## Storage — Cloudflare R2
All image uploads go to R2 via AWS SigV4 (curl-based in Express, crypto.subtle in Next.js).
- Vite backend: `server/middleware/upload.js` → `persistFile()` / `removeFile()`
- Next.js: `amc-next/src/lib/r2.ts` → `r2Upload()` / `r2Delete()`
- Env: `R2_ACCOUNT_ID`, `R2_BUCKET`, `R2_PUBLIC_URL`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`, `STORAGE_DRIVER=r2`
- **NEVER use Vercel Blob** — fully migrated to R2

## Critical Rules (S5 = system-breaking)
1. **No `any`** — use `unknown` + type guards
2. **No Redux/MobX/Recoil** — Zustand + Context only
3. **No secrets in frontend** — `JWT_SECRET`, `DATABASE_URL`, `R2_SECRET_ACCESS_KEY` server-only
4. **WCAG 2.1 AA** — mandatory contrast compliance
5. **HSL color math only** — helpers in `src/utils/themeContrast.ts`
6. **Don't mutate theme** after init — ThemeConfigContext is read-only
7. **Server Components first** (Next.js) — extract interactivity to `'use client'` islands
8. **Prisma direct** in Server Components — no API fetch for page data
9. **Wrap DB queries in try/catch** — build must succeed without DB

## Key Files (Vite App)
- `src/contexts/ThemeConfigContext.tsx` — theme provider, CSS var injection
- `src/stores/visualStylesStore.ts` — Zustand layout/typography/animation
- `src/types/theme.ts` — ThemeConfig interface
- `src/utils/themeContrast.ts` — HSL↔Hex/RGB helpers
- `src/data/themePresets.ts` — preset definitions, `getDefaultTheme()`
- `server/middleware/upload.js` — R2 upload (SigV4 + curl)
- `server/config/database.js` — DDL + seeding (idempotent)
- `server/middleware/auth.js` — JWT auth
- `vercel.json` — rewrites, headers, function config

## Key Files (Next.js — `amc-next/`)
- `src/lib/prisma.ts` — singleton PrismaClient
- `src/lib/r2.ts` — R2 upload/delete
- `src/lib/encryption.ts` — AES-256-GCM
- `src/lib/secure-api.ts` — unified API security
- `src/lib/seo.ts` — `buildPageMetadata()` with hreflang
- `prisma/schema.prisma` — 26 models

## Deployment
- Vercel (auto-deploy on push to `main`)
- Neon PostgreSQL (shared by both apps)
- R2 bucket: `amc-uploads`, public URL: `https://pub-565505291ace4bbfb86082c8367bf66c.r2.dev`
- Build: `npm run build` (Vite) or `npx prisma generate && npx next build` (Next.js)

## Verification Checklist
- `vite build` passes (Vite app)
- `npx prisma generate && npx next build` passes (Next.js)
- No `: any` or `as any`
- WCAG AA contrast maintained
- DB queries wrapped in try/catch

**Last Updated**: February 18, 2026 | v4.1
