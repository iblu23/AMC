# AMC Codebase Migration Audit Report

**Generated:** 2026-02-22  
**Mode:** AUDIT  
**Status:** HISTORICAL AUDIT (RESOLVED)

---

## Resolution Addendum (2026-02-22)

This report is now historical. The migration items tracked here have been completed and validated.

- Legacy DB wrappers removed: `src/lib/db.ts`, `src/server/db/query.ts`, `scripts/db.js`
- Runtime repositories now import DB access from `src/db/drizzle.ts`
- Drizzle schema was aligned with live query usage and validation checks passed
- Rules/docs were synced to current Drizzle-based architecture

Current status for this report: **resolved findings, retained for audit history only**.

---

## Executive Summary

This audit identifies **critical architectural conflicts** between the project rules and actual implementation. The most significant finding is the presence of Drizzle ORM, which directly violates the project's explicit "SQL only, no ORM" policy.

### Critical Findings Count

| Severity | Count |
| -------- | ----- |
| Critical | 2     |
| High     | 3     |
| Medium   | 4     |
| Low      | 3     |

---

## Critical Issues

### 1. Drizzle ORM Installation and Usage (POLICY VIOLATION)

**Severity:** CRITICAL  
**Status:** IN PROGRESS (partial migration)

The project has Drizzle ORM installed and partially implemented, which directly contradicts the project rules:

> ❌ NEVER use Prisma  
> ❌ NEVER add ORM  
> Database: PostgreSQL via Neon + pg, SQL only

**Affected Files:**

| File                                                 | Description                                                    |
| ---------------------------------------------------- | -------------------------------------------------------------- |
| [`src/db/drizzle.ts`](src/db/drizzle.ts:1)           | Main Drizzle connection setup with `drizzle-orm/node-postgres` |
| [`src/db/schema.ts`](src/db/schema.ts:1)             | Drizzle schema definitions (22,537 chars)                      |
| [`src/db/helpers.ts`](src/db/helpers.ts:1)           | Drizzle query helpers using ORM methods                        |
| [`src/server/db/query.ts`](src/server/db/query.ts:1) | Re-exports query from Drizzle setup                            |
| [`src/lib/db.ts`](src/lib/db.ts:1)                   | Uses pool from Drizzle setup                                   |

**Package.json Evidence:**

```json
"drizzle-orm": "^0.45.1",
"drizzle-kit": "^0.31.9"
```

**Migration Checklist Found:** [`.drizzle-migration-checklist.md`](.drizzle-migration-checklist.md:1) shows 85 routes planned for Drizzle migration (0 completed).

**Resolution Required:**

1. **Decision needed:** Either update project rules to allow Drizzle ORM, OR
2. **Rollback required:** Remove Drizzle and revert to raw `pg` SQL queries
3. Update `server/config/database.js` reference in rules (file does not exist)

---

### 2. Missing Server Directory Structure (RULES OUTDATED)

**Severity:** CRITICAL  
**Status:** ARCHITECTURE MISMATCH

Project rules reference `server/config/database.js` as the "single source of truth" for database schema, but:

- The `server/` directory **does not exist**
- Database configuration is in `src/db/drizzle.ts`

**Affected Rules:**

```
Database:
• PostgreSQL via Neon + pg
• SQL only
• Schema + migrations: server/config/database.js
```

**Resolution Required:**

1. Update rules to reflect actual architecture (`src/db/`)
2. Create missing `server/` structure if needed for Express routes
3. Document current database migration strategy

---

## High Priority Issues

### 3. Excessive `any` Type Usage (71 instances)

**Severity:** HIGH  
**Status:** TYPE SAFETY DEGRADED

Found 71 instances of `any` type usage across the codebase, violating the "never use `any`" rule.

**Files with Most Usage:**

| File                                                                         | Instances | Context                     |
| ---------------------------------------------------------------------------- | --------- | --------------------------- |
| [`src/instrumentation.node.ts`](src/instrumentation.node.ts:1)               | 35+       | Tracing/debugging utilities |
| [`src/db/helpers.ts`](src/db/helpers.ts:204)                                 | 8         | Drizzle table operations    |
| [`src/utils/performanceMonitoring.ts`](src/utils/performanceMonitoring.ts:1) | 8         | Performance metrics         |
| [`src/utils/devTools.ts`](src/utils/devTools.ts:1)                           | 6         | Development tools           |
| [`src/utils/formValidation.ts`](src/utils/formValidation.ts:1)               | 3         | DOMPurify lazy loading      |

**Example from [`src/db/helpers.ts:204-211`](src/db/helpers.ts:204):**

```typescript
export async function bulkInsert<T extends keyof typeof schema>(
    table: (typeof schema)[T],
    values: any[] // ← Should be typed
): Promise<void> {
    await db.insert(table as any).values(values); // ← Unsafe cast
}
```

**Resolution Required:**

1. Replace `any` with proper generic types
2. Use TypeScript utility types for unknown structures
3. Add ESLint rule to flag `any` usage

---

### 4. Legacy Vite App Remnants

**Severity:** HIGH  
**Status:** DEPRECATED - DOCUMENTED

The `legacy/` directory contains a complete Vite-based React application that has been fully migrated to Next.js App Router.

**Files:**
| File | Size | Description |
|------|------|-------------|
| [`legacy/App.tsx`](legacy/App.tsx:1) | 13,068 chars | Main Vite app with React Router |
| [`legacy/main.tsx`](legacy/main.tsx:1) | 3,075 chars | Vite entry point |
| [`legacy/App.test.tsx`](legacy/App.test.tsx:1) | 414 chars | Legacy tests |
| [`legacy/vite-env.d.ts`](legacy/vite-env.d.ts:1) | 1,566 chars | Vite type declarations |
| [`legacy/README.md`](legacy/README.md:1) | NEW | Deprecation notice & migration map |

**Migration Status:**

| Legacy Route     | Next.js Location                                                                                               | Status              |
| ---------------- | -------------------------------------------------------------------------------------------------------------- | ------------------- |
| `/`              | [`src/app/[locale]/(marketing)/page.tsx`](<src/app/[locale]/(marketing)/page.tsx>)                             | ✅ Migrated         |
| `/nasze-centrum` | [`src/app/[locale]/(marketing)/nasze-centrum/page.tsx`](<src/app/[locale]/(marketing)/nasze-centrum/page.tsx>) | ✅ Migrated         |
| `/zespol`        | [`src/app/[locale]/(marketing)/zespol/page.tsx`](<src/app/[locale]/(marketing)/zespol/page.tsx>)               | ✅ Migrated         |
| `/zabiegi`       | [`src/app/[locale]/(marketing)/zabiegi/page.tsx`](<src/app/[locale]/(marketing)/zabiegi/page.tsx>)             | ✅ Migrated         |
| `/dla-pacjentow` | [`src/app/[locale]/(marketing)/dla-pacjentow/page.tsx`](<src/app/[locale]/(marketing)/dla-pacjentow/page.tsx>) | ✅ Migrated         |
| `/cennik`        | [`src/app/[locale]/(marketing)/cennik/page.tsx`](<src/app/[locale]/(marketing)/cennik/page.tsx>)               | ✅ Migrated         |
| `/aktualnosci`   | [`src/app/[locale]/(marketing)/aktualnosci/page.tsx`](<src/app/[locale]/(marketing)/aktualnosci/page.tsx>)     | ✅ Migrated         |
| `/galeria`       | [`src/app/[locale]/(marketing)/galeria/page.tsx`](<src/app/[locale]/(marketing)/galeria/page.tsx>)             | ✅ Migrated         |
| `/kontakt`       | [`src/app/[locale]/(marketing)/kontakt/page.tsx`](<src/app/[locale]/(marketing)/kontakt/page.tsx>)             | ✅ Migrated         |
| `/rezerwacja`    | [`src/app/[locale]/(marketing)/rezerwacja/page.tsx`](<src/app/[locale]/(marketing)/rezerwacja/page.tsx>)       | ✅ Migrated         |
| `/konsultacja`   | [`src/app/[locale]/(marketing)/konsultacja/page.tsx`](<src/app/[locale]/(marketing)/konsultacja/page.tsx>)     | ✅ Migrated         |
| `/admin/login`   | [`src/app/[locale]/admin/login/page.tsx`](src/app/[locale]/admin/login/page.tsx)                               | ✅ Migrated         |
| `/admin`         | [`src/app/[locale]/admin/page.tsx`](src/app/[locale]/admin/page.tsx)                                           | ✅ Migrated         |
| `/api-demo`      | Not migrated                                                                                                   | ⚠️ Development only |

**Import Check:** ✅ Verified - No imports from `legacy/` in main codebase (0 results)

**Resolution:**

1. ✅ Documented which features are migrated (see [`legacy/README.md`](legacy/README.md:1))
2. ✅ Added deprecation notice with removal timeline
3. ✅ Verified no imports from `legacy/` in main codebase

---

### 5. Client Component Overuse

**Severity:** HIGH  
**Status:** PERFORMANCE CONCERN

Found 26 `'use client'` directives. While some are necessary (3D, animations), many pages are fully client-side that could benefit from SSR.

**Client Components:**

| File                                                                                               | Justification                                 |
| -------------------------------------------------------------------------------------------------- | --------------------------------------------- |
| [`src/components/3d/PremiumBackground.tsx`](src/components/3d/PremiumBackground.tsx:1)             | ✅ Valid (WebGL/Three.js)                     |
| [`src/components/Gallery3D.tsx`](src/components/Gallery3D.tsx:1)                                   | ✅ Valid (3D)                                 |
| [`src/components/ContactForm.tsx`](src/components/ContactForm.tsx:1)                               | ✅ Valid (form state)                         |
| [`src/app/[locale]/(marketing)/page.tsx`](<src/app/[locale]/(marketing)/page.tsx:1>)               | ⚠️ Review (could be SSR)                      |
| [`src/app/[locale]/(marketing)/cennik/page.tsx`](<src/app/[locale]/(marketing)/cennik/page.tsx:1>) | ⚠️ Review (price list could be SSR)           |
| [`src/app/[locale]/(marketing)/zespol/page.tsx`](<src/app/[locale]/(marketing)/zespol/page.tsx:1>) | ⚠️ Review (team page could be SSR)            |
| [`src/app/[locale]/(marketing)/layout.tsx`](<src/app/[locale]/(marketing)/layout.tsx:1>)           | ⚠️ Review (layout should be Server Component) |

**Resolution Required:**

1. Audit each `'use client'` for necessity
2. Convert static pages to Server Components
3. Use Server Actions for form submissions where possible

---

## Medium Priority Issues

### 6. Console.log Statements in Production Code

**Severity:** MEDIUM  
**Status:** DEBUGGING ARTIFACTS

Found 32 console statements that should use the structured logger.

**Files with Console Usage:**

- [`src/services/api.ts:81`](src/services/api.ts:81) - `console.error`
- [`src/hooks/useGallery.ts:47`](src/hooks/useGallery.ts:47) - `console.error`
- [`src/utils/performanceOptimizer.ts:128`](src/utils/performanceOptimizer.ts:128) - `console.log` (dev only)
- [`src/utils/serviceWorkerRegistration.ts:21-35`](src/utils/serviceWorkerRegistration.ts:21) - `console.log/error`

**Resolution Required:**

1. Replace with `log.error()`, `log.warn()` from `@/lib/logger`
2. Keep dev-only console statements behind `process.env.NODE_ENV === 'development'`

---

### 7. Mixed Database Access Patterns

**Severity:** MEDIUM  
**Status:** INCONSISTENT ARCHITECTURE

Two database access patterns coexist:

1. **Raw SQL via pg pool:**

    ```typescript
    // src/lib/db.ts
    export async function query<T>(text: string, params?: unknown[]);
    ```

2. **Drizzle ORM:**
    ```typescript
    // src/db/helpers.ts
    await db.select().from(table).where(eq(...))
    ```

**Repositories using raw SQL:**

- [`src/server/repositories/patient.repository.ts`](src/server/repositories/patient.repository.ts:1)
- [`src/server/repositories/staff.repository.ts`](src/server/repositories/staff.repository.ts:1)
- [`src/server/repositories/booking.repository.ts`](src/server/repositories/booking.repository.ts:1)
- [`src/server/repositories/user.repository.ts`](src/server/repositories/user.repository.ts:1)

**Resolution Required:**

1. Standardize on ONE database access pattern
2. If keeping Drizzle, migrate all repositories
3. If removing Drizzle, convert helpers to raw SQL

---

### 8. Duplicate Database Utility Files

**Severity:** MEDIUM  
**Status:** REDUNDANT CODE

Two files export similar database utilities:

| File                                         | Exports                           |
| -------------------------------------------- | --------------------------------- |
| [`src/lib/db.ts`](src/lib/db.ts:1)           | `query()`, `success()`, `error()` |
| [`src/db/drizzle.ts`](src/db/drizzle.ts:106) | `query()`, `success()`, `error()` |

**Resolution Required:**

1. Consolidate to single source
2. Update all imports to use one path

---

### 9. Outdated Documentation References

**Severity:** MEDIUM  
**Status:** DOCUMENTATION DRIFT

AI documentation acknowledges Drizzle but rules forbid it:

From [`ai-docs/architecture.md:10`](ai-docs/architecture.md:10):

> PostgreSQL access through shared DB utilities (`pg`) and Drizzle (`src/db/*`)

This contradicts `.kilocode/rules/amc.md` which says "SQL only, no ORM".

**Resolution Required:**

1. Sync documentation with actual architecture decisions
2. Update rules to match implementation OR revert implementation

---

## Low Priority Issues

### 10. No TODO/FIXME Comments Found

**Severity:** LOW  
**Status:** CLEAN

No TODO/FIXME/HACK comments found in source files. This is positive.

---

### 11. No Pages Router Code Found

**Severity:** LOW  
**Status:** MIGRATED

The `src/pages` directory does not exist, confirming full migration to App Router.

---

### 12. No Deprecated Import Patterns

**Severity:** LOW  
**Status:** CLEAN

No `getServerSideProps`, `getStaticProps`, or `getInitialProps` patterns found.

---

## Migration Tasks Summary

### Immediate Actions Required

| Task                                   | Priority | Effort   |
| -------------------------------------- | -------- | -------- |
| Decide: Keep or remove Drizzle ORM     | Critical | Decision |
| Update project rules to match reality  | Critical | Low      |
| Remove or document `legacy/` directory | High     | Low      |
| Type the 71 `any` usages               | High     | Medium   |
| Audit client components for SSR        | High     | Medium   |

### If Keeping Drizzle ORM

1. Update `.kilocode/rules/amc.md` to allow Drizzle
2. Complete migration of all 85 routes in checklist
3. Migrate remaining raw SQL repositories
4. Remove `src/lib/db.ts` duplicate utilities

### If Removing Drizzle ORM

1. Remove `drizzle-orm` and `drizzle-kit` from package.json
2. Delete `src/db/schema.ts`, `src/db/helpers.ts`, `src/db/drizzle.ts`
3. Restore raw SQL pattern in all repositories
4. Update `ai-docs/architecture.md`

---

## Files Requiring Immediate Attention

```
src/db/drizzle.ts          # Drizzle setup (policy violation)
src/db/schema.ts           # Drizzle schema (policy violation)
src/db/helpers.ts          # Uses Drizzle ORM methods
src/server/db/query.ts     # Re-exports from Drizzle
src/lib/db.ts              # Duplicate utilities
legacy/App.tsx             # Deprecated Vite app
.kilocode/rules/amc.md     # Outdated rules
ai-docs/architecture.md    # Conflicting documentation
.drizzle-migration-checklist.md  # Incomplete migration plan
```

---

## Recommendations

1. **Immediate:** Convene to decide on Drizzle ORM policy
2. **Short-term:** Clean up `any` types and console statements
3. **Medium-term:** Audit and convert client components to SSR
4. **Long-term:** Remove or fully document `legacy/` directory

---

**Audit Complete.** Awaiting decision on Critical Issue #1 before proceeding with remediation.
