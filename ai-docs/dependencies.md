## Dependencies

### Core Runtime

- `next` (App Router v15), `react` (v19), `react-dom`, `typescript`
- `next-intl` for i18n and locale routing
- `@tanstack/react-query` and `zustand` for data/state sync

### UI / Interaction

- `tailwindcss`, `framer-motion`, `lucide-react`
- 3D stack: `three`, `@react-three/fiber`, `@react-three/drei`
- image tooling: `sharp`

### Backend / Infra

- PostgreSQL: `pg` + `@neondatabase/serverless`
- Data access/query builder: `drizzle-orm` + `drizzle-kit`
- Auth/validation: `jsonwebtoken`, `bcryptjs`, `zod`, `ajv`
- Payments & email: `stripe`, `@stripe/stripe-js`, `@stripe/react-stripe-js`, `nodemailer`
- Cloud & storage: `@aws-sdk/client-s3`, `@aws-sdk/lib-storage`

### Observability / Telemetry

- `@sentry/react`, `@vercel/analytics`, `@vercel/speed-insights`
- OpenTelemetry instrumentation present (`@opentelemetry/*` packages)

### Dev & Tooling

- Testing: `vitest`, `@playwright/test`, `@testing-library/*`
- Storybook + Vite & build tools: `storybook`, `vite`, `rollup-plugin-visualizer`
- Lint/format: `eslint`, `prettier`, `@typescript-eslint/*`

### Notes / Watchlist

- Heavy runtime deps: 3D stack, OpenTelemetry, AWS SDK — keep lazy-loading and code-splitting in mind.
- Dev tooling includes Storybook and Playwright which increase CI surface; scope jobs to changed files where possible.
