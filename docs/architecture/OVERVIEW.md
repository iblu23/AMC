# AMC Platform — Architecture Overview

**Scope:** Master codebase architecture for multi-tenant medical SaaS platform.  
**Status:** Phase 1 — Foundation  
**Related:** `SAAS_ARCHITECTURE_ANALYSIS.md`, `AMC_EXECUTIVE_SUMMARY.md`

## Layers

```
┌─────────────────────────────────────────────────────────────┐
│ EDGE LAYER (Vercel Edge / Middleware)                       │
│  Tenant resolution → WAF → CSP → Auth → Rate limiting       │
├─────────────────────────────────────────────────────────────┤
│ APP LAYER (Next.js 15 App Router)                           │
│  Marketing pages │ Admin dashboard │ API routes (v1)        │
├─────────────────────────────────────────────────────────────┤
│ SERVICE LAYER                                               │
│  Tenant config │ Booking │ Patient │ Content/SEO │ Plugin  │
│  Event bus (sync)                                           │
├─────────────────────────────────────────────────────────────┤
│ DATA LAYER                                                  │
│  Drizzle ORM + tenant_id │ R2 (scoped) │ Cache (scoped)    │
│  PostgreSQL (Neon) — shared database, row-level isolation   │
└─────────────────────────────────────────────────────────────┘
```

## Principles

1. **Server Components by default.** Client Components only when interactivity is required.
2. **Configuration over coding.** Clinic-specific values live in `tenant.config.json` and the database, not in source code.
3. **Strict TypeScript.** No `any` without explicit justification.
4. **Tenant context propagation.** Every request resolves tenant before business logic.
5. **Security-first.** Input validation, output sanitization, PII redaction, least privilege.
6. **Backward-compatible.** No production-breaking changes during Phase 1.

## Directory Responsibilities

| Directory | Purpose |
|-----------|---------|
| `src/app/` | Next.js App Router pages and API routes |
| `src/config/` | Tenant config loader, defaults, schemas |
| `src/db/` | Drizzle schema and migrations |
| `src/server/` | Services, repositories, DTOs, context, events |
| `src/components/` | Shared React components |
| `src/design-system/` | Tokens, primitives, components |
| `src/plugins/` | Plugin registry and slot loader |
| `packages/plugin-sdk/` | Plugin manifest types and slot keys |
| `packages/platform-config/` | `TenantConfig` Zod schemas and types |
| `plugins/` | Optional plugin implementations |
| `tenant-assets/` | Per-tenant public asset overlays |
| `docs/` | Architecture, standards, runbooks, audits |
| `scripts/` | TypeScript automation and migration scripts |

## Next Phase

Phase 2 extracts AMC-specific values from source into `tenant.config.json` and the database. See `TENANCY.md` for the tenant model and `PLUGINS.md` for the plugin architecture.
