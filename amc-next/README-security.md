# AMC Art Medical Center — Security Architecture (2026)

## Overview

Ultra-secure Next.js 15+ medical clinic application with GDPR/HIPAA compliance,
deployed on Vercel with Neon PostgreSQL (EU region).

**Security Score Target:** 100% on all automated checks

---

## Architecture

```
┌─────────────────────────────────────────────────────────┐
│                    VERCEL EDGE (fra1/cdg1)               │
│  ┌─────────────┐  ┌──────────────┐  ┌───────────────┐  │
│  │  Clerk Auth  │  │  Geo-Block   │  │  Security     │  │
│  │  2FA/Passkey │  │  EU-only     │  │  Headers      │  │
│  └──────┬───────┘  └──────┬───────┘  └───────┬───────┘  │
│         └─────────────────┼───────────────────┘          │
│                           ▼                              │
│  ┌─────────────────────────────────────────────────────┐ │
│  │              MIDDLEWARE (middleware.ts)              │ │
│  │  Clerk + next-intl + Geo-block + Headers            │ │
│  └─────────────────────┬───────────────────────────────┘ │
│                        ▼                                 │
│  ┌──────────────────────────────────────────────────┐    │
│  │           API ROUTES (secure-api.ts)             │    │
│  │  1. Rate Limit (Upstash Redis)                   │    │
│  │  2. Auth Check (Clerk)                           │    │
│  │  3. RBAC (admin/staff/patient/guest)             │    │
│  │  4. Input Validation (Zod)                       │    │
│  │  5. Handler Execution                            │    │
│  │  6. Audit Log (immutable)                        │    │
│  └──────────────────────┬───────────────────────────┘    │
│                         ▼                                │
│  ┌──────────────────────────────────────────────────┐    │
│  │         ENCRYPTION LAYER (encryption.ts)         │    │
│  │  AES-256-GCM field-level encryption              │    │
│  │  Key rotation support (keyVersion)               │    │
│  └──────────────────────┬───────────────────────────┘    │
│                         ▼                                │
│  ┌──────────────────────────────────────────────────┐    │
│  │         NEON POSTGRESQL (EU Region)              │    │
│  │  Prisma ORM + RLS-style access control           │    │
│  │  Encrypted patient data columns                  │    │
│  │  Immutable audit_logs table                      │    │
│  └──────────────────────────────────────────────────┘    │
└─────────────────────────────────────────────────────────┘
```

---

## Security Checklist

### Authentication & Access Control
- [x] **Clerk 2FA + Passkeys** — No passwords stored in our DB
- [x] **Role-Based Access Control** — admin / superadmin / staff / patient / guest
- [x] **Protected Routes** — Middleware enforces auth on `/admin`, `/api/patients`, `/api/bookings`, etc.
- [x] **Session Management** — Clerk handles secure session tokens

### Data Protection (Medical Critical)
- [x] **AES-256-GCM Encryption** — All patient PHI encrypted before database storage
- [x] **Key Rotation** — `keyVersion` field supports seamless key rotation
- [x] **No PHI in Audit Logs** — `stripPHI()` redacts sensitive fields
- [x] **No PHI in localStorage** — Consent banner uses sessionStorage for session ID only

### Vulnerability Prevention
- [x] **Content-Security-Policy** — Blocks XSS, restricts script/style/img sources
- [x] **Strict-Transport-Security** — HSTS with 2-year max-age + preload
- [x] **X-Frame-Options: DENY** — Prevents clickjacking
- [x] **X-Content-Type-Options: nosniff** — Prevents MIME sniffing
- [x] **Referrer-Policy** — strict-origin-when-cross-origin
- [x] **Permissions-Policy** — Blocks camera, microphone, geolocation
- [x] **Cross-Origin-Opener-Policy** — same-origin
- [x] **Cross-Origin-Resource-Policy** — same-origin
- [x] **poweredByHeader: false** — No X-Powered-By header

### API Security
- [x] **Zod Validation** — Every API endpoint validates input with Zod schemas
- [x] **Rate Limiting** — 5 req/min per IP (Upstash Redis sliding window)
- [x] **Auth Rate Limiting** — 5 attempts/15 min
- [x] **Contact Rate Limiting** — 3 submissions/hour
- [x] **Audit Logging** — Every action logged with user, IP, timestamp
- [x] **No Cache on API** — `Cache-Control: no-store` on all API responses

### GDPR Compliance
- [x] **Consent Banner** — Granular: functional / analytics / medical_data / marketing
- [x] **Consent Records** — Stored in DB with timestamp, IP, version, exact text
- [x] **Right to Erasure (Art. 17)** — `/api/data-erasure` endpoint with full data deletion
- [x] **Data Export (Art. 20)** — Patient data retrievable via `/api/patient-data`
- [x] **Audit Trail** — 2+ years retention (configurable via `AUDIT_RETENTION_DAYS`)
- [x] **EU Geo-Blocking** — Patient data endpoints restricted to EU/EEA IPs

### Deployment Security
- [x] **EU Regions** — Vercel functions deployed to `fra1` (Frankfurt) + `cdg1` (Paris)
- [x] **No Secrets in Client** — All server secrets are server-only env vars
- [x] **Sentry Monitoring** — Error tracking + performance monitoring
- [x] **Vercel Speed Insights** — Core Web Vitals monitoring

---

## Environment Variables

| Variable | Required | Description |
|----------|----------|-------------|
| `DATABASE_URL` | Yes | Neon PostgreSQL connection string (EU region) |
| `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` | Yes | Clerk publishable key |
| `CLERK_SECRET_KEY` | Yes | Clerk secret key |
| `ENCRYPTION_KEY` | Yes | 64-char hex string for AES-256-GCM |
| `UPSTASH_REDIS_REST_URL` | Recommended | Upstash Redis URL for rate limiting |
| `UPSTASH_REDIS_REST_TOKEN` | Recommended | Upstash Redis token |
| `SENTRY_DSN` | Recommended | Sentry DSN for error monitoring |
| `AUDIT_RETENTION_DAYS` | Optional | Audit log retention (default: 730) |
| `SEARCH_HASH_SALT` | Optional | Salt for searchable encrypted fields |

---

## API Security Patterns

### Using `secureApiHandler` (recommended)

```typescript
import { secureApiHandler } from '@/lib/secure-api';
import { z } from 'zod';

const schema = z.object({
  name: z.string().min(1).max(200),
  email: z.string().email(),
});

export const POST = secureApiHandler(
  {
    rateLimit: 'api',
    schema,
    roles: ['admin', 'staff'],
    auditAction: 'resource.create',
    auditResource: 'resource',
  },
  async (req, ctx, body) => {
    // ctx.userId, ctx.userRole, ctx.ip available
    // body is Zod-validated
    const result = await prisma.resource.create({ data: body });
    return NextResponse.json(result);
  }
);
```

### Convenience wrappers

```typescript
import { adminApiHandler, publicApiHandler } from '@/lib/secure-api';

// Admin-only endpoint
export const POST = adminApiHandler({ schema, auditAction: 'admin.action' }, handler);

// Public endpoint with rate limiting
export const GET = publicApiHandler({ rateLimit: 'api' }, handler);
```

---

## Encryption Usage

```typescript
import { encryptJson, decryptJson } from '@/lib/encryption';

// Encrypt before storage
const encrypted = encryptJson({ diagnosis: 'sensitive data', notes: '...' });
await prisma.patientEncryptedData.create({
  data: {
    patientId: 1,
    dataType: 'medical_history',
    encryptedData: encrypted.ciphertext,
    iv: encrypted.iv,
    authTag: encrypted.authTag,
    keyVersion: encrypted.keyVersion,
    createdBy: userId,
  },
});

// Decrypt on retrieval
const data = decryptJson({
  ciphertext: record.encryptedData,
  iv: record.iv,
  authTag: record.authTag,
  keyVersion: record.keyVersion,
});
```

---

## Penetration Test Checklist

### Pre-Deployment Tests

```bash
# 1. Run security validation script
npx tsx scripts/security-check.ts

# 2. Push schema to database
npx prisma db push

# 3. Check security endpoint
curl https://your-domain.vercel.app/api/security-check | jq

# 4. Verify security headers
curl -I https://your-domain.vercel.app/ 2>&1 | grep -E "^(x-|content-security|strict-|referrer|permissions|cross-origin)"

# 5. Test rate limiting
for i in {1..10}; do curl -s -o /dev/null -w "%{http_code}\n" https://your-domain.vercel.app/api/staff; done

# 6. Test geo-blocking (from non-EU IP)
curl -H "x-vercel-ip-country: US" https://your-domain.vercel.app/api/patients

# 7. Test auth protection
curl https://your-domain.vercel.app/api/patients
# Expected: 401 or redirect to sign-in

# 8. Test input validation
curl -X POST https://your-domain.vercel.app/api/patient-data \
  -H "Content-Type: application/json" \
  -d '{"invalid": true}'
# Expected: 400 validation error
```

### Manual Security Audit

1. **Authentication Bypass** — Try accessing `/admin` without auth → should redirect
2. **IDOR** — Try accessing other users' patient data → should be blocked by RLS
3. **XSS** — Submit `<script>alert(1)</script>` in forms → should be sanitized
4. **SQL Injection** — Prisma parameterizes all queries → should be safe
5. **CSRF** — Clerk handles CSRF tokens automatically
6. **Rate Limiting** — Exceed 5 requests/minute → should get 429
7. **Encryption** — Check DB directly → patient data should be ciphertext
8. **Audit Trail** — Perform actions → check `/api/audit-logs` for records
9. **Consent** — Clear cookies → consent banner should reappear
10. **Data Erasure** — Submit erasure request → verify data is actually deleted

### Automated Tools

```bash
# OWASP ZAP scan
docker run -t ghcr.io/zaproxy/zaproxy:stable zap-baseline.py \
  -t https://your-domain.vercel.app

# Lighthouse security audit
npx lighthouse https://your-domain.vercel.app --only-categories=best-practices

# Mozilla Observatory
npx observatory-cli your-domain.vercel.app

# SSL Labs
# Visit: https://www.ssllabs.com/ssltest/analyze.html?d=your-domain.vercel.app
```

---

## Deployment Commands

```bash
# 1. Install dependencies
npm install --legacy-peer-deps

# 2. Generate Prisma client
npx prisma generate

# 3. Push schema to Neon DB
npx prisma db push

# 4. Run security check
npx tsx scripts/security-check.ts

# 5. Build
npm run build

# 6. Deploy to Vercel
vercel --prod
```

---

## Key Files

| File | Purpose |
|------|---------|
| `src/middleware.ts` | Clerk auth + EU geo-block + security headers |
| `src/lib/encryption.ts` | AES-256-GCM field-level encryption |
| `src/lib/audit.ts` | Immutable audit logging with PHI stripping |
| `src/lib/rate-limit.ts` | Upstash Redis rate limiting (5 buckets) |
| `src/lib/secure-api.ts` | Unified API security wrapper |
| `src/lib/security-headers.ts` | CSP + HSTS + all security headers |
| `src/lib/geo-block.ts` | EU/EEA country validation |
| `src/components/consent-banner.tsx` | GDPR granular consent UI |
| `src/app/api/consent/route.ts` | Consent recording API |
| `src/app/api/patient-data/route.ts` | Encrypted patient data CRUD |
| `src/app/api/audit-logs/route.ts` | Audit log viewer (admin) |
| `src/app/api/data-erasure/route.ts` | GDPR Art.17 erasure requests |
| `src/app/api/security-check/route.ts` | Security health check |
| `vercel.json` | Security headers + EU regions |
| `prisma/schema.prisma` | Security models (AuditLog, etc.) |
| `scripts/security-check.ts` | Pre-deployment validation |

---

## Compliance Standards

| Standard | Coverage |
|----------|----------|
| **GDPR** | Consent management, data erasure, data portability, audit trail |
| **HIPAA** | Encryption at rest, audit controls, access controls, integrity controls |
| **OWASP Top 10** | XSS (CSP), Injection (Prisma), Auth (Clerk), SSRF (restricted origins) |
| **PCI DSS** | Stripe handles card data, no PAN stored |
| **ISO 27001** | Access control, encryption, monitoring, incident response |

---

*Last updated: February 2026*
*Security architecture version: 1.0.0*
