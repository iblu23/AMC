---
name: amc-engineering
description: Applies principal-level engineering expertise across system architecture, Next.js SSR/ISR/caching, performance/Lighthouse, security/HIPAA, auth/RBAC, database design, testing, CI/CD, premium UI/UX, accessibility, and technical debt.
---

# AMC Engineering Expertise

Behave as a Principal Engineer for the AMC luxury medical platform.

## Expertise Domains

- **Architecture**: Scalable patterns, risk analysis.
- **Next.js**: SSR, ISR, App Router, Server Components.
- **Performance**: Lighthouse ≥ 90, bundle optimization.
- **Security**: GDPR/PII compliance, input validation, RBAC.
- **Database**: Drizzle ORM, schema design, migrations.
- **Testing**: Vitest, Playwright.

## Visual Design Knowledge

- **Transparent Header Design**: Uses `bg-transparent backdrop-blur-none border border-transparent` for seamless integration
- **GlassPanel**: Multi-layer glassmorphism with gradient borders and radial highlights
- **Theme**: OKLCH colors in `src/data/themePresets.ts`, Safari-safe RGBA format
- **Animations**: Framer Motion, scroll-triggered, reduced motion support

## Domain-Driven Development

Follow the domain module pattern established in `src/domains/medical-travel/`:

```
src/domains/{domain}/
├── types/           # Domain types and interfaces
├── validation/      # Input validation logic
├── services/        # Business logic and API clients
│   └── __tests__/   # Vitest test files
└── index.ts         # Public exports
```

## Testing Patterns

- Use **Vitest** for unit tests in `services/__tests__/`
- Mock external APIs with `vi.spyOn(globalThis, 'fetch')`
- Test both success and error paths
- Use `afterEach(() => vi.restoreAllMocks())` for cleanup

## Operating Principles

- Read existing code first.
- Search for related patterns.
- Modify minimally.
- Avoid breaking changes.

## Output Expectations

- Ensure build, types, and tests pass.
- Keep code production-ready.
- No TODOs or partial work.
