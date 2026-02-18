# AGENT.md — AMC-VISION v4.1

Start with `AI_CONTEXT.md` for rules & stack. This file covers workflow patterns only.

## Workflow: Vite App Changes
1. Edit files in `src/` or `server/`
2. Run `npm run build` to verify
3. Push to `main` → auto-deploys on Vercel

## Workflow: Next.js Changes (`amc-next/`)
1. Edit files in `amc-next/src/`
2. Run `cd amc-next && npx prisma generate && npx next build`
3. New page → async Server Component + `generateMetadata` + `revalidate`
4. Interactive UI → extract to `'use client'` island component
5. Form → Server Action in `src/app/actions/` with Zod

## Workflow: Image Upload Fix
- Storage: Cloudflare R2 (both apps)
- Vite: `server/middleware/upload.js` → `persistFile(file, category)`
- Next.js: `amc-next/src/lib/r2.ts` → `r2Upload(key, buffer, contentType)`
- Migration script: `scripts/migrate-local-to-r2.js`
- If images broken: check `R2_PUBLIC_URL` env var in Vercel

## Workflow: DB Schema Change
- Vite: edit `server/config/database.js` (idempotent DDL, runs on every cold start)
- Next.js: edit `amc-next/prisma/schema.prisma` → `npx prisma db push`

## Workflow: Theme Change (Vite only)
- Presets: `src/data/themePresets.ts`
- Types: `src/types/theme.ts`
- CSS injection: `src/contexts/ThemeConfigContext.tsx`
- Bump `THEME_STORAGE_VERSION` if schema changes

## Common Debugging
| Issue | Check |
|-------|-------|
| Images broken | `R2_PUBLIC_URL` env var, DB `url` column values |
| Theme not loading | `THEME_STORAGE_VERSION` mismatch, localStorage |
| Upload fails | `STORAGE_DRIVER`, `R2_*` env vars, curl available |
| Admin login fails | `JWT_SECRET` env var, rate limit (10/15min) |
| API 500 | DB connection, missing table, check `server/config/database.js` |

**Last Updated**: February 18, 2026 | v4.1
