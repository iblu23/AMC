## Dependencies

### Core Runtime

| Package                 | Version | Purpose                         |
| ----------------------- | ------- | ------------------------------- |
| `next`                  | 16.2.1  | React framework with App Router |
| `react`                 | 19.2.4  | UI library                      |
| `react-dom`             | 19.2.4  | DOM renderer                    |
| `typescript`            | 5.9.3   | Type system (strict mode)       |
| `next-intl`             | 4.8.3   | i18n and locale routing         |
| `@tanstack/react-query` | 5.90.20 | Server state synchronization    |
| `zustand`               | 5.0.11  | Client state management         |
| `@sentry/nextjs`        | 10.46.0 | Error tracking and monitoring   |

### Next.js Configuration

**App Router Architecture:**

- Route groups: `(marketing)`, `(admin)`
- Parallel routes: `@modal` slot for modals
- Dynamic imports with SSR control
- Server Components by default

**Key next.config.ts Settings:**

```typescript
{
    poweredByHeader: false,
    reactStrictMode: true,
    productionBrowserSourceMaps: false,
    typescript: { ignoreBuildErrors: true },
    compiler: {
        removeConsole: { exclude: ['error', 'warn'] }
    },
    modularizeImports: {
        'lucide-react': {
            transform: 'lucide-react/dist/esm/icons/{{kebabCase member}}'
        }
    }
}
```

### UI / Interaction

- `tailwindcss` v3.4.19, `framer-motion` v12.29.2, `lucide-react` v1.7.0
- 3D stack: `three` v0.183.2, `@react-three/fiber` v9.5.0, `@react-three/drei` v10.7.7, `@react-three/postprocessing` v3.0.4
- Animation: `gsap` v3.14.2 + `@gsap/react` v2.1.2, `@react-spring/three` v10.0.3
- Spline: `@splinetool/react-spline` v4.1.0
- Image tooling: `sharp` v0.34.5
- Drag and drop: `@dnd-kit/core` v6.3.1, `@dnd-kit/sortable` v10.0.0, `@dnd-kit/utilities` v3.2.2
- List virtualization: `@tanstack/react-virtual` v3.13.22 — windowed rendering for large lists/tables
- Color utilities: `colord` v2.9.3, `oklch` v0.0.2
- Sanitization: `dompurify` v3.3.2
- Captcha: `@hcaptcha/react-hcaptcha` v2.0.2
- Utilities: `clsx` v2.1.1, `maath` v0.10.8

### Backend / Infra

- PostgreSQL: `pg` v8.18.0 + `@neondatabase/serverless` v1.0.2
- Data access/query builder: `drizzle-orm` v0.45.1 + `drizzle-kit` v0.31.9
- Auth/validation: `jsonwebtoken` v9.0.2, `bcryptjs` v3.0.3, `@node-rs/argon2` v2.0.2, `zod` v4.3.6, `ajv` v8.18.0
- WebAuthn: `@simplewebauthn/browser` v13.2.2, `@simplewebauthn/server` v13.2.3
- Email: `nodemailer` v8.0.1
- Cloud & storage: `@aws-sdk/client-s3` v3.992.0, `@aws-sdk/lib-storage` v3.992.0
- Rate limiting: `@upstash/ratelimit` v2.0.8, `@upstash/redis` v1.37.0
- HTTP: `axios` v1.13.6
- PDF: `pdf-lib` v1.17.1
- QR codes: `qrcode` v1.5.4
- Bot detection: `botid` v1.5.11
- WebSocket: `ws` v8.19.0

### Observability / Telemetry

- `@sentry/nextjs` v10.46.0 (error tracking, performance monitoring, session replay)
- `@vercel/analytics` v2.0.1, `@vercel/speed-insights` v2.0.0
- OpenTelemetry instrumentation present (`@opentelemetry/*` packages)
- `posthog-js` v1.356.1, `mixpanel-browser` v2.75.0 (analytics providers)

### Dev & Tooling

- Testing: `vitest` v4.0.18, `@playwright/test` v1.58.2, `@testing-library/react` v16.3.2, `@testing-library/jest-dom` v6.9.1
- Storybook: `storybook` v10.2.10, `@storybook/react` v10.2.3, `@storybook/react-vite` v10.2.3
- Lint/format: `eslint` v9.39.2, `prettier` v3.4.2, `@typescript-eslint/*` v8.54.0
- Build: `vite` v8.0.2, `terser` v5.46.0, `lightningcss` v1.31.1
- Bundle analysis: `@next/bundle-analyzer` v16.1.6, `rollup-plugin-visualizer` v7.0.1

### Additional Runtime Dependencies

- Form handling: `react-hook-form` v7.71.2 + `@hookform/resolvers` v5.2.2
- Internationalization: `i18next` v25.8.0 + `react-i18next` v16.5.4 + `i18next-browser-languagedetector` v8.2.0
- Terminal UI: `@xterm/xterm` v6.0.0 + addons
- SSH operations: `node-ssh` v13.2.1 + `ssh2` v1.17.0
- Analytics: `posthog-js` v1.356.1, `mixpanel-browser` v2.75.0
- Express (legacy routes): `express` v5.2.1
- WebSocket: `ws` v8.19.0

### Notes / Watchlist

- Heavy runtime deps: 3D stack, OpenTelemetry, AWS SDK, Sentry - keep lazy-loading and code-splitting in mind.
- Dev tooling includes Storybook and Playwright which increase CI surface; scope jobs to changed files where possible.
- React 19 is the current runtime version; ensure all UI libraries are compatible.
- `@react-three/fiber` is at v9.5.0 (stable). `three` at v0.183.2.
- Express is used only for legacy raw SQL routes - prefer Next.js route handlers for new APIs.
- Sharp v0.34.5 requires Node.js 18+ for AVIF/HEIF support.
- Sentry (`@sentry/nextjs` v10.46.0) is installed and configured for error tracking, performance monitoring.
- Stripe has been removed from dependencies.
- Argon2 (`@node-rs/argon2`) added for password hashing alongside bcrypt.
- GSAP added for advanced animations alongside Framer Motion.
- 66 runtime dependencies + 57 dev dependencies (123 total).
- 186 API route files in `src/app/api/`.
