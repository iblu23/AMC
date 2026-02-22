# AMC-VISION

Production Next.js 15 platform for Art Medical Center (luxury medical website + admin + API).

## Tech Stack

- Next.js 15 (App Router), TypeScript (strict), React 19
- TailwindCSS, Framer Motion, Three.js (`@react-three/fiber`, `drei`)
- PostgreSQL (Neon) with `pg` and Drizzle ORM (incremental adoption)
- next-intl (`pl`, `en`, `de`)
- React Query + Zustand
- Vitest (unit), Playwright (E2E)

## Architecture Overview

- `src/app`: locale pages, layouts, and API route handlers
- `src/components`: marketing, admin, shared UI, effects, 3D
- `src/lib` + `src/db` + `lib`: DB clients, schema, logging, and runtime wrappers
- `src/server`: domain controllers/services/repositories used by route handlers
- `middleware.ts`: locale handling + request-id propagation

## Getting Started

1. Install dependencies:
    - `npm install`
2. Create env file:
    - `cp .env.example .env.local`
3. Start dev server:
    - `npm run dev`
4. Open:
    - `http://localhost:3000`

## Environment Variables

See `.env.example` for complete list. Common required keys:

- `DATABASE_URL`
- `NEXT_PUBLIC_SITE_URL`
- `HCAPTCHA_SECRET_KEY` / public captcha key
- R2 keys when using cloud media storage (`R2_*`)
- Payment and mail provider keys when enabled

## Scripts

- `npm run dev` — start Next dev server
- `npm run build` — production build
- `npm run start` — run production server
- `npm run typecheck` — TypeScript checks
- `npm run lint` — ESLint checks
- `npm run test` — Vitest
- `npm run test:coverage` — Vitest coverage
- `npm run build:analyze` — build with analyzer flag

## Performance Notes

- Marketing shell uses dynamic loading for non-critical widgets.
- 3D background is loaded client-side with fallback.
- Images support modern formats (`avif`, `webp`) in Next config.
- Upload pipeline stores media in Cloudflare R2 (no local disk writes).
- Uploaded images are resized and transcoded (JPEG/WebP/AVIF) with immutable caching.
- Static assets under `/_next/static` are cached immutably.
- Keep heavy client components isolated and lazy where possible.

## Project Structure

- `src/app/[locale]/(marketing)` — public pages
- `src/app/[locale]/(admin)` — admin pages
- `src/app/api` — route handlers
- `src/components/admin` — admin managers
- `src/components/3d` — 3D visuals
- `ai-docs` — concise architecture/context docs for AI agents

## Optimization Tips

- Prefer Server Components by default.
- Keep API handlers small and domain-focused.
- Reuse existing utilities before adding abstractions.
- Profile large client components before refactoring.
