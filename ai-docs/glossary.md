# Glossary

- **App Router**: Next.js file-system routing under `src/app`.
- **Route Handler**: API endpoint implemented as `route.ts` in App Router.
- **RSC**: React Server Components (default in App Router).
- **Client Component**: Component with `'use client'` for browser interactivity.
- **Locale Prefix (`always`)**: all locales are URL-prefixed (`/pl`, `/en`, `/de`).
- **Request ID**: `x-request-id` header for trace/log correlation.
- **Envelope Response**: JSON shape `{ success, data?, error? }`.
