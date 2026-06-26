# AMC Platform — Security Guidelines

## Threat Model

Assume hostile input. The platform handles sensitive medical and personal data under GDPR and HIPAA. Tenant isolation is critical.

## Input Validation

- Validate every request with Zod DTOs.
- Reject unexpected fields; use `strict()` where appropriate.
- Sanitize user-generated content before rendering (DOMPurify for HTML).
- Never trust client-provided `tenantId`.

## Authentication & Authorization

- JWT payload includes `userId`, `email`, `role`, `tenantId`, `permissions`.
- Admin users belong to one tenant; superadmins use cross-tenant role.
- Every repository query is scoped to `getTenantContext().tenantId`.
- RBAC checks happen in middleware and service layer.

## Data Protection

- Encrypt sensitive data at rest (Neon + application-level encryption for PHI).
- Use HTTPS everywhere; enforce HSTS via middleware.
- Store secrets in environment variables, never in source.
- Redact PII in logs via `lib/sanitizeSensitiveData.ts`.

## Tenant Isolation

- Shared database with `tenant_id` columns.
- R2 keys prefixed with `{tenant_id}/`.
- Cache keys prefixed with `tenant:{tenant_id}:`.
- Optional PostgreSQL RLS for defense-in-depth.
- Audit cross-tenant access attempts.

## Compliance

- GDPR: right to erasure, data export, consent tracking.
- HIPAA: dedicated tier, encrypted storage, access logs.
- WCAG 2.1 AAA: accessibility enforcement on patient-facing surfaces.
- ISO 27001: structured logging, audit trails.

## Secrets & Headers

- CSP, HSTS, X-Frame-Options, and other security headers are mandatory.
- CSP third-party sources are configured per tenant.
- Do not weaken middleware for local development.

## Incident Response

- Security events are logged with `tenantId`, `userId`, `requestId`, and `ip`.
- Alert on anomalous access patterns and rate-limit violations.
- Hotfix procedure in `docs/standards/COMMIT_CONVENTIONS.md`.

## Security Review

All changes touching auth, middleware, repositories, or configuration must be reviewed for tenant isolation and PII handling.
