# AMC Platform — API Architecture

## Response Envelope

All API responses use the platform envelope:

```json
{
  "success": true,
  "data": { ... },
  "pagination": { ... },
  "error": null
}
```

Error responses:

```json
{
  "success": false,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "...",
    "requestId": "..."
  }
}
```

## Versioning

Public API routes are versioned under `/api/v1/`. Existing `/api/` routes remain as compatibility shims during the migration window.

```
Current: /api/staff
Target:  /api/v1/staff
```

## Route Conventions

- App Router handlers: `src/app/api/v1/**/route.ts`
- Route handlers only delegate to services; no direct DB access.
- All handlers are wrapped with `withTenantContext` then `withErrorHandling`.

## DTOs

Input validation uses Zod DTOs in `src/server/dto/`:

```typescript
// src/server/dto/staff.dto.ts
export const createStaffSchema = z.object({
  name: z.string().min(1).max(200),
  title: z.string().min(1).max(200),
  specialization: z.string().optional(),
});
export type CreateStaffDto = z.infer<typeof createStaffSchema>;
```

`tenantId` is injected by context, never accepted from the client.

## Pagination

List endpoints return:

```typescript
{
  page: number;
  pageSize: number;
  totalCount: number;
  totalPages: number;
  hasMore: boolean;
}
```

## Rate Limiting

Rate limits are per-tenant and plan-aware:

| Plan | Requests/minute | Burst |
|------|-----------------|-------|
| essential | 60 | 10 |
| professional | 300 | 30 |
| enterprise | 1200 | 100 |

## Tenant Context

Every API route resolves the tenant before business logic:

```typescript
export const GET = withTenantContext(async (req) => {
  const staff = await staffService.list();
  return successResponse(staff);
});
```

## OpenAPI

An OpenAPI 3.1 spec is generated from DTOs and published to `public/openapi.json`. CI validates that every public route has a DTO.
