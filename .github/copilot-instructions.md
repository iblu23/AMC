# AMC-VISION Copilot Instructions (Next.js 15 Migration Branch)

These instructions are aligned to branch `feature/nextjs15-2026-architecture` and should be treated as the source of truth for coding tasks.

## Current Stack (verified from repo)
- Frontend: Next.js 15.5 App Router + TypeScript 5.9 + TailwindCSS 3.4
- React runtime currently pinned to React 18.3.1 / React DOM 18.3.1
- i18n: `next-intl` routing (`pl`, `en`, `de`) with locale files in `src/i18n/locales/`
- State/data: React Query + Zustand + Context providers
- 3D: Three.js with `@react-three/fiber` 8.x + `@react-three/drei`
- API/backend: dual architecture
  - Next route handlers in `src/app/api/**/route.ts`
  - Express API server in `server/` (run via `npm run dev:server`)

## Architecture Rules
- Treat Next App Router (`src/app`) as primary UI architecture.
- Keep Express routes/controllers (`server/routes`, `server/controllers`) for APIs still served by Node server.
- Do not reintroduce or expand legacy Vite code unless explicitly requested.
- Prefer incremental migration-safe changes over large rewrites.

## Runtime & Providers
- App-level providers live in `src/app/providers/index.tsx`.
- `react-helmet-async` must be used under `HelmetProvider`.
- Global theme config is in `src/contexts/ThemeConfigContext.tsx`.
- Locale middleware and request header propagation are handled in `middleware.ts`.

## i18n Requirements
- Supported locales are exactly: `pl`, `en`, `de`.
- Use `next-intl` patterns from `src/app/i18n/request.ts` and `src/app/i18n/routing.ts`.
- Keep translation strings ICU-compatible.
- Avoid raw HTML tags in translation messages unless rendered through proper rich-text translation APIs.

## API & Error Handling
- For Next API handlers, follow existing wrappers/patterns in `lib/withErrorHandling.ts` and `lib/logger.ts`.
- Preserve request ID propagation (`x-request-id`) when touching middleware or APIs.
- Keep no-store behavior for dynamic/PII-sensitive responses.

## Theme & UI Constraints
- Theme preset source: `src/data/themePresets.ts`.
- If changing theme schema behavior, bump `THEME_STORAGE_VERSION` in `ThemeConfigContext`.
- For opacity tokens, keep Safari-safe RGB variable usage (`rgba(var(--token-rgb), alpha)`).
- Gallery fallback behavior in `src/hooks/useGallerySections.ts` must remain 3-step and capped for performance-sensitive views.

## Development Commands
- Install: `npm install`
- Frontend dev: `npm run dev`
- Express dev API: `npm run dev:server`
- Combined: `npm run dev:all`
- Typecheck: `npm run typecheck`
- Lint: `npm run lint`
- Unit tests: `npm run test`
- Production build: `npm run build`

## Lint/Test Scope Guidance
- Do not lint generated output folders (`.next`, build artifacts, test outputs).
- Prefer targeted lint/test runs for changed files first, then broader validation.

## File & Naming Conventions
- Components: PascalCase files in `src/components/**`.
- Hooks: `use*` naming in `src/hooks/**`.
- Next API routes: folder-based route handlers in `src/app/api/**/route.ts`.
- Express routes: kebab-case or existing project naming in `server/routes/**`.

## Security & Compliance Priorities
- Preserve existing security headers and middleware behavior in `next.config.ts` + `middleware.ts`.
- Keep sensitive-data logging redaction behavior in `lib/logger.ts`.
- Respect GDPR-sensitive flows and avoid exposing PII in logs, errors, or client responses.

## Known Migration Gotchas
- `next.config.ts` should use current Next 15 keys (e.g., `serverExternalPackages`, not deprecated experimental key names).
- Mixed `react-i18next` and `next-intl` usage exists; preserve the alias strategy in `next.config.ts` unless fully migrating callsites.
- Generated files can flood lint output; always scope commands to first-party source paths when auditing issues.

## High-Value Reference Files
- `src/app/layout.tsx`
- `src/app/[locale]/layout.tsx`
- `src/app/providers/index.tsx`
- `src/app/i18n/request.ts`
- `src/app/i18n/routing.ts`
- `middleware.ts`
- `next.config.ts`
- `src/contexts/ThemeConfigContext.tsx`
- `src/hooks/useGallerySections.ts`
- `lib/logger.ts`
- `lib/withErrorHandling.ts`
- `server/index.js`