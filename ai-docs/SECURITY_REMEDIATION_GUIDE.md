# Security Remediation Guide

**Date:** 2026-03-05  
**Classification:** CRITICAL  
**ETA:** 48 Hours

---

## Overview

This guide provides step-by-step instructions for fixing the 7 Critical and 5 High severity vulnerabilities identified in the [Security Audit Report](../SECURITY_AUDIT_REPORT_2026-03-05.md).

---

## Critical Fixes (Must Complete First)

### Fix 1: News API Authentication

**Affected Files:**

- `src/app/api/news/route.ts`
- `src/app/api/news/[slug]/route.ts`
- `src/server/controllers/news.ts`

**Steps:**

1. Create `src/app/api/news/auth.ts` if not exists:

```typescript
import { NextRequest } from 'next/server';
import { verifyTokenFromRequest } from '@/server/utils/auth';
import { jsonResponse } from '@/lib/response';

export async function requireNewsManage(request: NextRequest) {
    const user = await verifyTokenFromRequest(request);

    if (!user) {
        return {
            allowed: false,
            response: jsonResponse({ success: false, error: 'Unauthorized' }, 401),
        };
    }

    // Check if user has news management permission
    if (!user.permissions?.includes('news:manage')) {
        return {
            allowed: false,
            response: jsonResponse({ success: false, error: 'Forbidden' }, 403),
        };
    }

    return { allowed: true, user };
}
```

2. Update `src/app/api/news/route.ts`:

```typescript
import { requireNewsManage } from './auth';

export async function POST(request: NextRequest) {
    const auth = await requireNewsManage(request);
    if (!auth.allowed) return auth.response;
    return createNews(request);
}
```

3. Update `src/app/api/news/[slug]/route.ts`:

```typescript
import { requireNewsManage } from '../auth';

export async function PUT(request: NextRequest, { params }: { params: Promise<{ slug: string }> }) {
    const auth = await requireNewsManage(request);
    if (!auth.allowed) return auth.response;
    const { slug } = await params;
    return updateNews(request, slug);
}

export async function DELETE(
    request: NextRequest,
    { params }: { params: Promise<{ slug: string }> }
) {
    const auth = await requireNewsManage(request);
    if (!auth.allowed) return auth.response;
    const { slug } = await params;
    return removeNews(slug);
}
```

4. Update controller functions in `src/server/controllers/news.ts`:

```typescript
export async function createNews(request: NextRequest) {
    const auth = await requireNewsManage(request);
    if (!auth.allowed) return auth.response;

    try {
        const payload = await parseCreatePayload(request);
        const result = await createNewsInService(payload, auth.user);
        // ...
    }
}
```

**Verification:**

```bash
curl -X POST http://localhost:3000/api/news \
  -H "Content-Type: application/json" \
  -d '{"title":"Test"}'
# Should return 401 Unauthorized
```

---

### Fix 2: Services API Authentication

**Affected Files:**

- `src/app/api/services/route.ts`
- `src/app/api/services/[slug]/route.ts`
- `src/server/controllers/services.ts`

**Steps:**

1. Create `src/app/api/services/auth.ts`:

```typescript
import { NextRequest } from 'next/server';
import { verifyTokenFromRequest } from '@/server/utils/auth';
import { jsonResponse } from '@/lib/response';

export async function requireServicesManage(request: NextRequest) {
    const user = await verifyTokenFromRequest(request);

    if (!user) {
        return {
            allowed: false,
            response: jsonResponse({ success: false, error: 'Unauthorized' }, 401),
        };
    }

    if (!user.permissions?.includes('services:manage')) {
        return {
            allowed: false,
            response: jsonResponse({ success: false, error: 'Forbidden' }, 403),
        };
    }

    return { allowed: true, user };
}
```

2. Update `src/app/api/services/route.ts`:

```typescript
import { requireServicesManage } from './auth';

export async function POST(request: NextRequest) {
    const auth = await requireServicesManage(request);
    if (!auth.allowed) return auth.response;
    return createService(request);
}
```

3. Update `src/app/api/services/[slug]/route.ts`:

```typescript
import { requireServicesManage } from '../auth';

export async function PUT(request: NextRequest, { params }: { params: Promise<{ slug: string }> }) {
    const auth = await requireServicesManage(request);
    if (!auth.allowed) return auth.response;
    const { slug } = await params;
    return updateService(request, slug);
}

export async function DELETE(
    request: NextRequest,
    { params }: { params: Promise<{ slug: string }> }
) {
    const auth = await requireServicesManage(request);
    if (!auth.allowed) return auth.response;
    const { slug } = await params;
    return removeService(request, slug);
}
```

---

### Fix 3: Procedure Update Authentication

**Affected Files:**

- `src/server/controllers/procedures.ts`

**Steps:**

1. Update `updateProcedure` function:

```typescript
import { requireServicesManage } from '@/app/api/services/auth';

export async function updateProcedure(request: NextRequest, slugOrId: string) {
    const auth = await requireServicesManage(request);
    if (!auth.allowed) return auth.response;

    try {
        const payload = await parseUpdatePayload(request);
        const result = await updateProcedureInService(slugOrId, payload, auth.user);
        return jsonResponse({ success: true, data: result });
    } catch (error) {
        // ... error handling
    }
}
```

---

### Fix 4: JWT Secret Production Check

**Affected Files:**

- All `auth.ts` files in API routes

**Steps:**

1. Update each `auth.ts` file with this pattern:

```typescript
const JWT_SECRET = process.env.JWT_SECRET;
const IS_PRODUCTION = process.env.NODE_ENV === 'production';

// CRITICAL: Fail fast if JWT_SECRET not set in production
if (IS_PRODUCTION && !JWT_SECRET) {
    throw new Error('JWT_SECRET environment variable is required in production');
}

const EFFECTIVE_JWT_SECRET = JWT_SECRET || 'dev-only-insecure-fallback-do-not-use-in-production';
```

2. Files to update:

- `src/app/api/patient-content/auth.ts`
- `src/app/api/procedure-categories/auth.ts`
- `src/app/api/procedures/auth.ts`
- `src/app/api/news/auth.ts` (new file)
- `src/app/api/services/auth.ts` (new file)
- Any other `auth.ts` files in `src/app/api/**/`

---

### Fix 5: Testimonials Rate Limiting

**Affected Files:**

- `src/app/api/testimonials/route.ts`

**Steps:**

1. Update the GET handler:

```typescript
import { checkRateLimit, getClientIp } from '@/server/utils/rateLimit';
import { error } from '@/lib/response';

export async function GET(request: NextRequest) {
    // Rate limiting
    const clientIp = getClientIp(request);
    const rateLimit = checkRateLimit({
        key: `testimonials:${clientIp}`,
        limit: 100,
        windowMs: 60_000, // 1 minute
    });

    if (!rateLimit.allowed) {
        return error('Rate limit exceeded', 429);
    }

    try {
        const { searchParams } = request.nextUrl;
        const limit = Math.min(parseInt(searchParams.get('limit') || '30'), 100);
        // ... rest of function
    }
}
```

---

## High Severity Fixes (Complete After Critical)

### Fix H1: Error Stack Trace Exposure

**Affected Files:**

- `lib/withErrorHandling.ts`

**Steps:**

1. Ensure stack traces are only logged, never returned:

```typescript
export function withErrorHandling(handler: APIHandler) {
    return async (request: NextRequest) => {
        const requestId = request.headers.get('x-request-id') || generateRequestId();

        try {
            return await handler(request);
        } catch (err) {
            const error = err instanceof Error ? err : new Error(String(err));

            // Log full error details internally
            log.error('API handler crash', {
                route: request.url,
                requestId,
                stack: error.stack,
                error: error.message,
                method: request.method,
            });

            // Return safe error to client
            const message = IS_PRODUCTION ? 'Internal server error' : error.message;

            return NextResponse.json(
                { success: false, error: message, requestId },
                {
                    status: 500,
                    headers: { 'x-request-id': requestId },
                }
            );
        }
    };
}
```

---

### Fix H2: Privacy Endpoint Internal Config Exposure

**Affected Files:**

- `src/app/api/privacy/requests/route.ts`

**Steps:**

1. Add authentication and reduce exposed data:

```typescript
import { requireAdmin } from '@/app/api/admin/auth';

export const GET = withErrorHandling(async (request: NextRequest) => {
    const auth = await requireAdmin(request);
    if (!auth.allowed) return auth.response;

    // Return only necessary public information
    return NextResponse.json({
        success: true,
        data: {
            dataSubjectRights: ['access', 'rectification', 'erasure', 'portability', 'objection'],
            requestSlaDays: 30,
            contactEmail: 'privacy@artmedicalcenter.com',
            // REMOVE: Internal compliance details, certification status, etc.
        },
    });
});
```

---

### Fix H3: Dashboard Authentication Standardization

**Affected Files:**

- `src/app/api/dashboard/analytics/route.ts`
- `src/app/api/dashboard/revenue/route.ts`
- `src/app/api/dashboard/stats/route.ts`

**Steps:**

1. Create `src/app/api/dashboard/auth.ts`:

```typescript
import { requireAdmin } from '@/app/api/admin/auth';
export { requireAdmin as requireDashboardAccess };
```

2. Update each dashboard endpoint:

```typescript
import { requireDashboardAccess } from '../auth';

export async function GET(request: NextRequest) {
    const auth = await requireDashboardAccess(request);
    if (!auth.allowed) return auth.response;
    // ... existing logic
}
```

---

### Fix H4: Content-Locations Parameter Injection

**Affected Files:**

- `src/app/api/content-locations/route.ts`

**Steps:**

1. Add input validation:

```typescript
import { z } from 'zod';

const searchSchema = z.object({
    query: z.string().max(100).optional(),
    location: z
        .string()
        .regex(/^[a-z0-9-]+$/)
        .max(50)
        .optional(),
    limit: z.coerce.number().min(1).max(100).default(20),
});

export async function GET(request: NextRequest) {
    const { searchParams } = request.nextUrl;

    const validation = searchSchema.safeParse({
        query: searchParams.get('query'),
        location: searchParams.get('location'),
        limit: searchParams.get('limit'),
    });

    if (!validation.success) {
        return error('Invalid search parameters', 400);
    }

    const { query, location, limit } = validation.data;
    // ... use validated params
}
```

---

## Testing Your Fixes

### 1. Authentication Tests

```bash
# Test without auth (should fail)
curl -X POST http://localhost:3000/api/news \
  -H "Content-Type: application/json" \
  -d '{"title":"Test"}'
# Expected: {"success":false,"error":"Unauthorized"}

# Test with invalid auth (should fail)
curl -X POST http://localhost:3000/api/news \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer invalid_token" \
  -d '{"title":"Test"}'
# Expected: {"success":false,"error":"Unauthorized"}

# Test with valid auth (should succeed)
curl -X POST http://localhost:3000/api/news \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer VALID_TOKEN" \
  -d '{"title":"Test"}'
# Expected: {"success":true,"data":{...}}
```

### 2. Rate Limiting Tests

```bash
# Send 101 requests rapidly
for i in {1..101}; do
  curl http://localhost:3000/api/testimonials?limit=10
done

# Expected: Last request returns 429 Too Many Requests
```

### 3. JWT Secret Tests

```bash
# Start server without JWT_SECRET in production mode
JWT_SECRET= npm run start:production

# Expected: Server fails to start with clear error message
```

---

## Verification Checklist

- [ ] All 7 Critical vulnerabilities fixed
- [ ] All 5 High severity issues fixed
- [ ] Authentication tests pass
- [ ] Rate limiting tests pass
- [ ] JWT secret validation works
- [ ] Build succeeds (`npm run build`)
- [ ] TypeScript check passes (`npm run typecheck`)
- [ ] Lint passes (`npm run lint`)

---

## Post-Remediation Actions

1. **Deploy to Staging**
    - Deploy fixes to staging environment
    - Run full test suite
    - Verify no regressions

2. **Security Scan**
    - Run automated security scan
    - Manual penetration testing
    - Review logs for any suspicious activity

3. **Deploy to Production**
    - Deploy during low-traffic window
    - Monitor error rates
    - Monitor authentication failure rates

4. **Documentation Update**
    - Update CHANGELOG.md
    - Update security runbook
    - Schedule next security audit (30 days)

---

## Emergency Contacts

If you encounter issues during remediation:

- **Security Issues:** Review [Security Audit Report](../SECURITY_AUDIT_REPORT_2026-03-05.md)
- **Architecture Questions:** See [Architecture Reference](ARCHITECTURE_REFERENCE.md)
- **API Patterns:** Refer to [API Map](api-map.md)

---

**Status:** Ready for implementation  
**Priority:** P0 - Critical  
**Estimated Time:** 4-6 hours
