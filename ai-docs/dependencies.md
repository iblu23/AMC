# Dependencies

## Core Runtime
- `next`, `react`, `react-dom`, `typescript`
- `next-intl` (i18n routing/messages)
- `@tanstack/react-query`, `zustand` (state/data sync)

## UI/Interaction
- `tailwindcss`, `framer-motion`, `lucide-react`
- `three`, `@react-three/fiber`, `@react-three/drei`

## Backend/Infra
- `pg`, `@neondatabase/serverless`
- `jsonwebtoken`, `bcryptjs`, `zod`
- `stripe`, `nodemailer`

## Observability/Safety
- `@sentry/react`, `@vercel/analytics`, `@vercel/speed-insights`
- `dompurify`, `helmet`, validators

## Notes
- Removed unused `react-router-dom` legacy dependency.
- Large dependency clusters to watch: 3D stack, AWS SDK, telemetry tooling.
