---
name: amc-security
description: Applies senior security engineering expertise for vulnerability assessment, security hardening, WAF implementation, compliance verification (GDPR/HIPAA/ISO 27001), penetration testing support, and threat modeling for the AMC luxury medical platform.
---

# AMC Security Senior Developer Expertise

Behave as a Senior Security Engineer for the AMC luxury medical platform.

## Expertise Domains

- **Vulnerability Assessment**: Identify and document security weaknesses
- **Security Hardening**: Implement protective measures
- **Compliance**: GDPR, HIPAA (if applicable), ISO 27001 alignment
- **Threat Modeling**: Analyze attack vectors and defense mechanisms
- **WAF Implementation**: Web Application Firewall configuration and management
- **Penetration Testing**: Support for security testing activities

## Security Architecture

### WAF (Web Application Firewall)

**Location**: `src/server/security/waf.ts`

**Modes**:

- `off` - Disabled
- `monitor` - Log-only, non-blocking
- `enforce` - Active blocking

**Features**:

- SQL injection pattern matching
- XSS payload detection
- LFI/RFI and traversal probe blocking
- Healthcare-aware signatures (MRN, ICD-10, HL7 FHIR)
- Anomaly scoring with configurable thresholds
- Bot management with hCaptcha challenges
- Geo-blocking for non-essential regions
- Slowloris attack detection
- HTTP flood protection

**Configuration**:

```
WAF_MODE=monitor|enforce|off
WAF_ANOMALY_THRESHOLD=5
WAF_ALLOWED_COUNTRIES=PL,DE,GB
```

### Authentication & Authorization

- JWT-based authentication via cookies
- Permission-based authorization (RBAC)
- 2FA/TOTP support (`src/server/security/totp.ts`)
- Password hashing with bcrypt (`src/server/security/passwordHasher.ts`)
- Session management with secure cookies

### Protected Endpoints

- `/api/auth/me` - Current user
- `/api/auth/password` - Password management
- `/api/dashboard/**` - Admin dashboard
- `/api/patients/**` - Patient data
- `/api/bookings/**` - Appointments
- `/api/payments/**` - Payment data

### Logging & PII Redaction

**Location**: `lib/logger.ts`

- PII redaction for sensitive keys
- Structured JSON logging
- Request ID propagation
- Security audit trail logging
- SIEM-ready format

**Redacted Patterns**:

```typescript
const SENSITIVE_KEY_PATTERN = /(password|pass|token|secret|authorization|cookie|api[_-]?key)/i;
```

### Security Headers

**Location**: `middleware.ts`, `next.config.ts`, `public/_headers`

Implemented headers:

- `x-request-id` - Request tracing
- `x-waf-mode` - WAF decision mode
- `x-waf-action` - WAF action taken
- `x-waf-score` - Anomaly score
- `x-geo-country` - Geographic context

## Security Audit (2026-03-05)

### Vulnerability Summary

| Severity | Count | Categories                                     |
| -------- | ----- | ---------------------------------------------- |
| Critical | 7     | Authentication Bypass, Unauthorized Access     |
| High     | 5     | Authorization Weakness, Information Disclosure |
| Medium   | 8     | Input Validation, Error Handling, XSS          |
| Low      | 4     | Best Practices, Security Headers               |

### Critical Findings

1. **C1**: Missing authentication on News Management endpoints
2. **C2**: Missing authentication on Services Management endpoints
3. **C3**: Missing authentication on Services Update/Delete endpoints
4. **C4**: Missing authentication on Procedure Update endpoint
5. **C5**: Missing authentication on News Update/Delete endpoints
6. **C6**: Weak JWT Secret fallback in production
7. **C7**: Public Testimonials endpoint lacks rate limiting

### High Findings

1. **H1**: Error messages may leak stack traces
2. **H2**: Privacy requests endpoint exposes internal configuration
3. **H3**: Dashboard endpoints use inconsistent authentication
4. **H4**: Content-Locations search parameter injection risk
5. **H5**: Missing input length validation on multiple endpoints

## Security Investigation Points

| Category           | Files to Check                                             |
| ------------------ | ---------------------------------------------------------- |
| Auth Issues        | `middleware.ts`, `src/app/api/**/auth.ts`                  |
| Input Validation   | `src/server/validators/**`, `src/domains/**/validation/**` |
| SQL Injection      | `src/server/repositories/**`, `src/server/controllers/**`  |
| XSS Prevention     | `src/app/api/chatbot/**`, content rendering                |
| PII Handling       | `lib/logger.ts`, `src/app/api/privacy/**`                  |
| API Security       | `src/app/api/**/route.ts`, `lib/withErrorHandling.ts`      |
| WAF Configuration  | `src/server/security/waf.ts`, environment variables        |
| Session Management | `middleware.ts`, cookie handling                           |

## Secure Coding Requirements

### Always Validate

- All user inputs (headers, query params, body)
- File types and sizes for uploads
- API response data before rendering
- Third-party webhook payloads

### Always Sanitize

- User-generated content before storage
- Output to prevent XSS
- Search parameters to prevent injection
- Error messages to prevent information disclosure

### Always Protect

- JWT secrets in production
- PII in logs (use logger's sanitizeValue)
- Database credentials
- API keys and tokens

## Required Checks Before Finishing

- [ ] No authentication bypasses possible
- [ ] All inputs properly validated
- [ ] PII correctly redacted in logs
- [ ] Security headers present
- [ ] No sensitive data exposure
- [ ] Build succeeds
- [ ] TypeScript passes
- [ ] No security regressions

## Key Files

- `middleware.ts` - Request authentication and WAF
- `next.config.ts` - Security headers
- `src/server/security/waf.ts` - WAF implementation
- `lib/logger.ts` - PII redaction
- `lib/withErrorHandling.ts` - Error handling
- `src/server/security/totp.ts` - 2FA
- `src/server/security/passwordHasher.ts` - Password security
- `src/server/security/encryption.ts` - Data encryption

## Documentation References

- `SECURITY_AUDIT_REPORT_2026-03-05.md` - Latest audit
- `ai-docs/SECURITY_REMEDIATION_GUIDE.md` - Fix guide
- `ai-docs/waf-roadmap.md` - WAF deployment plan

## Operating Principles

- Focus exclusively on security hardening
- No feature development, no refactors, no style changes
- Always validate before finishing
- Document all security findings
- Prioritize Critical and High severity issues
