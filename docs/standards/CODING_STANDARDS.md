# AMC Platform — Coding Standards

## TypeScript

- **Strict mode enabled.** No `any` without a comment explaining why.
- Prefer `interface` for public shapes and `type` for unions/aliases.
- Use explicit return types on exported functions and service methods.
- Avoid implicit any; enable `noImplicitAny` and `strictNullChecks`.

## React / Next.js

- **Server Components by default.** Add `'use client'` only when necessary.
- Keep Client Components small and focused.
- Use `dynamic()` with `ssr: false` for heavy optional UI.
- Hooks must be named `use*` and live in `src/hooks/`.

## Styling

- Use TailwindCSS utility classes.
- Prefer design-system tokens over arbitrary values.
- Respect `prefers-reduced-motion`.
- Ensure WCAG AAA contrast on consultation and pricing surfaces.

## State

- Server state: `@tanstack/react-query`
- Client state: `zustand`
- Global context: `src/app/providers/`

## Components

- Props interface: `ComponentNameProps`
- Keep components under 250 lines; split larger ones into `/core`, `/intelligence`, `/infrastructure` subfolders.
- No inline styles unless absolutely necessary.
- No `console.log` in production code; use `lib/logger.ts`.

## API & Services

- Route handlers only delegate to services.
- Services are tenant-scoped via `getTenantContext()`.
- Repositories include `tenantId` in every query.
- DTOs validate inputs before service calls.
- Use `withTenantContext` + `withErrorHandling` on all routes.

## Security

- Validate all inputs with Zod.
- Sanitize outputs that render user content.
- Redact PII in logs.
- Never expose stack traces or secrets in API responses.
- Use least privilege for database queries.

## Testing

- Unit tests: Vitest
- E2E tests: Playwright
- Write tests for tenant boundary logic and data isolation.
- Maintain test coverage for services and repositories.

## Documentation

- Add JSDoc to exported functions, schemas, and complex types.
- Keep architecture docs in `docs/architecture/`.
- Keep standards docs in `docs/standards/`.
- Update runbooks when operational procedures change.

## Enforcement

CI runs:

```bash
npm run lint
npm run typecheck
npm run build
```

All must pass before merge.
