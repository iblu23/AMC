# AMC Platform — Tenancy Architecture

## Model

**Shared PostgreSQL database with row-level isolation.**

All tenants share the same Neon PostgreSQL database. Tenant isolation is enforced at the application layer via `tenant_id` columns on every business table. Optional PostgreSQL Row-Level Security (RLS) can be enabled for defense-in-depth.

## Tenant Resolution

`resolveTenant(request)` checks in order:

1. Subdomain: `{tenant}.platform.com`
2. Custom domain CNAME mapping (`tenant_domains` table)
3. Header override: `x-tenant-id` or `x-tenant-slug`
4. JWT claim (`tenantId` in admin session)
5. Default tenant: `amc-default`

## Tenant Context

Every request runs inside `AsyncLocalStorage<TenantContext>`. Services and repositories read the current tenant via `getTenantContext()` instead of accepting `tenantId` as a parameter.

```typescript
// src/server/context/tenantContext.ts
export interface TenantContext {
  tenantId: string;
  slug: string;
  config: TenantConfig;
  resolvedAt: Date;
}
```

## Configuration Hierarchy

Highest priority wins:

1. Database `tenants.config` JSONB
2. Tenant overlay file (`tenant.config.json` + `tenant-assets/{slug}/`)
3. Environment variables
4. Mesh runtime config (`config/runtime.json`)
5. Platform defaults (`packages/platform-config/src/index.ts`)

## Tenant Meta Tables

- `tenants` — master tenant record
- `tenant_domains` — custom domain / subdomain mapping
- `tenant_subscriptions` — plan and billing status
- `tenant_usage` — usage metering for quotas

## Tenant Isolation Rules

- Every business query must include `eq(table.tenantId, getTenantContext().tenantId)`.
- Composite unique indexes replace single-column unique indexes: `(tenant_id, slug)`.
- Storage keys are prefixed with `{tenant_id}/`.
- Cache keys are prefixed with `tenant:{tenant_id}:`.
- Every structured log entry includes `tenantId` and `tenantSlug`.
- Admin JWT payload includes `tenantId`; superadmins use a cross-tenant role.

## Migration Strategy

1. Add `tenant_id` columns as nullable.
2. Insert default AMC tenant.
3. Backfill existing rows with `amc-default`.
4. Enforce `NOT NULL` and composite unique indexes.
5. Optionally add RLS policies.

See `SAAS_ARCHITECTURE_ANALYSIS.md` section 5 for the full table list.
