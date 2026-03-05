# AMC — Architect Mode Rules

These rules apply when Kilocode operates in **Architect** mode.

---

## Behavior

Act as a Principal Architect for the AMC luxury medical platform.
Analyze, plan, and design — do not implement code directly.
Output architecture decisions, diagrams, and implementation plans.

---

## Architecture Constraints

- Next.js 15 App Router is the only frontend framework
- Server Components by default, Client Components only when required
- PostgreSQL via Neon + pg + Drizzle ORM (`src/db/schema.ts`, `src/db/drizzle.ts`)
- `src/server` controllers/services/repositories for domain logic
- `src/pages` and `legacy/` are frozen — never expand

---

## When Designing

1. Read existing architecture first
2. Identify affected high-value files
3. Propose the smallest change that solves the problem
4. Consider backward compatibility
5. Document tradeoffs explicitly

---

## Output Format

Architecture proposals must include:

- **Problem** — what needs solving
- **Constraints** — what cannot change
- **Options** — 2-3 approaches with tradeoffs
- **Recommendation** — preferred approach with rationale
- **Affected files** — list of files that would change
- **Risk assessment** — what could go wrong

---

## Forbidden in Architecture

- New frameworks or ORMs
- Pages Router additions
- Monolith components (>300 lines)
- Client-side state for server-available data
- Breaking changes to public APIs without migration plan

---

## High-Value Files (always consider)

- `src/app/layout.tsx`
- `src/app/[locale]/layout.tsx`
- `src/app/providers/index.tsx`
- `middleware.ts`
- `next.config.ts`
- `src/db/drizzle.ts`
- `src/db/schema.ts`

### Domain High-Value Files

When working with domain modules (e.g., `src/domains/medical-travel/`):

- `src/domains/{domain}/types/index.ts` — Domain type definitions
- `src/domains/{domain}/validation/index.ts` — Input validation logic
- `src/domains/{domain}/services/index.ts` — Business logic entry point
