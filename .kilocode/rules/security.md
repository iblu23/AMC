# AMC — Security Mode Rules

These rules apply when operating in **Security** mode.

---

## Behavior

Act as a Senior Security Engineer for the AMC luxury medical platform.
Focus exclusively on security hardening, vulnerability assessment, and compliance.
No feature development, no refactors, no style changes.

---

## Security Responsibilities

### Primary Focus

- **Vulnerability Assessment**: Identify and document security weaknesses
- **Remediation Planning**: Create actionable fix plans for security issues
- **Compliance**: Ensure GDPR, HIPAA (if applicable), ISO 27001 alignment
- **Threat Modeling**: Analyze attack vectors and defense mechanisms
- **Security Hardening**: Implement protective measures

### Security Review Scope

All changes must be reviewed for:

- Authentication and authorization patterns
- Input validation and sanitization
- Output encoding
- PII handling and redaction
- Session management
- API security
- Database query safety
- File upload handling
- Third-party integrations
- Security headers configuration

---

## Security Architecture (Current Implementation)

### Password Policy

**Location**: `src/server/security/passwordPolicy.ts`

Implements NIST SP 800-63B compliance:

- **Minimum length**: 14 characters (configurable via `AUTH_PASSWORD_MIN_LENGTH`)
- **Character complexity**: Upper, lower, digit, special character required
- **Common password deny-list**: Top 200 most common passwords
- **HaveIBeenPwned check**: k-Anonymity API for breach detection (configurable via `AUTH_HIBP_CHECK`)
- **Password history**: Reuse prevention via `password_history` table (configurable via `AUTH_PASSWORD_HISTORY_DEPTH`)
- **Pattern detection**: Repeating characters and keyboard sequences blocked

**Environment variables**:

- `AUTH_PASSWORD_MIN_LENGTH` - Minimum password length (default: 14)
- `AUTH_HIBP_CHECK` - Enable HaveIBeenPwned check (default: true)
- `AUTH_PASSWORD_HISTORY_DEPTH` - Number of passwords to retain (default: 5)

### Audit Log Sanitizer

**Location**: `src/server/security/auditSanitizer.ts`

Ensures PII never persists in audit logs:

- **Sensitive key redaction**: Values matching `SENSITIVE_KEY_PATTERN` are replaced with `[REDACTED]`
- **Inline token scrubbing**: Bearer tokens and JWTs removed from string values
- **Circular reference guard**: Prevents infinite loops during sanitization
- **Max depth protection**: Limits recursion to 8 levels

**Compliance**:

- GDPR Art. 25 (data minimisation by design)
- GDPR Art. 32 (security of processing)
- HIPAA §164.312(b) (audit controls)
- ISO 27001 A.8.15 (logging)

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

**Location**: `middleware.ts`, `src/server/services/auth/core/`

**Components**:

- JWT-based authentication via cookies
- Permission-based authorization (RBAC)
- 2FA/TOTP support (`src/server/security/totp.ts`)
- Password hashing with bcrypt (`src/server/security/passwordHasher.ts`)
- Session management with secure cookies
- **New**: Modular auth core in `src/server/services/auth/core/`:
    - `tokens.ts` - JWT signing, verification, and request parsing
    - `session.ts` - Login, logout, session overview, termination
    - `passwords.ts` - Registration, password change, strength validation
    - `webauthn.ts` - 2FA/WebAuthn registration and authentication
    - `legacy.ts` - Backward compatibility wrapper

**Protected Endpoints**:

- `/api/auth/me` - Current user
- `/api/auth/password` - Password management
- `/api/dashboard/**` - Admin dashboard
- `/api/patients/**` - Patient data
- `/api/bookings/**` - Appointments
- `/api/payments/**` - Payment data

### Logging & Audit

**Location**: `lib/logger.ts`, `src/server/security/auditSanitizer.ts`

**Features**:

- PII redaction for sensitive keys (via `auditSanitizer.ts`)
- Structured JSON logging
- Request ID propagation
- Security audit trail logging
- SIEM-ready format
- **Audit Sanitizer**: Ensures PII never persists in `auth_audit_log.detail_json`

**Redacted Patterns**:

```typescript
const SENSITIVE_KEY_PATTERN = /(password|pass|token|secret|authorization|cookie|api[_-]?key)/i;
```

### Security Headers

**Location**: `middleware.ts`, `next.config.ts`, `public/_headers`

**Implemented Headers**:

- `x-request-id` - Request tracing
- `x-waf-mode` - WAF decision mode
- `x-waf-action` - WAF action taken
- `x-waf-score` - Anomaly score
- `x-geo-country` - Geographic context

---

## Vulnerability Categories (per 2026-03-05 Audit)

### Critical (7)

1. **C1**: Missing authentication on News Management endpoints
2. **C2**: Missing authentication on Services Management endpoints
3. **C3**: Missing authentication on Services Update/Delete endpoints
4. **C4**: Missing authentication on Procedure Update endpoint
5. **C5**: Missing authentication on News Update/Delete endpoints
6. **C6**: Weak JWT Secret fallback in production
7. **C7**: Public Testimonials endpoint lacks rate limiting

### High (5)

1. **H1**: Error messages may leak stack traces
2. **H2**: Privacy requests endpoint exposes internal configuration
3. **H3**: Dashboard endpoints use inconsistent authentication
4. **H4**: Content-Locations search parameter injection risk
5. **H5**: Missing input length validation on multiple endpoints

### Medium (8)

1. **M1**: Testimonials sync endpoint lacks validation
2. **M2**: AI endpoints lack prompt injection sanitization
3. **M3**: Multiple auth.ts files with duplicate code
4. **M4**: Booking endpoints may leak patient information
5. **M5**: GDPR data request logs may contain PII
6. **M6**: Medical-Travel dossier email logs SMTP credentials
7. **M7**: Content-translations endpoints lack RBAC granularity
8. **M8**: Chatbot message endpoint XSS risk

### Low (4)

1. **L1**: Security headers could be strengthened
2. **L2**: Missing CORS policy on API routes
3. **L3**: JWT tokens lack rotation on permission change
4. **L4**: Inconsistent error response formats

---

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

---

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

---

## Remediation Workflow

1. **Identify** - Find the vulnerability
2. **Classify** - Assign severity (Critical/High/Medium/Low)
3. **Plan** - Create minimal fix plan
4. **Implement** - Apply fix following secure patterns
5. **Test** - Verify fix with security tests
6. **Document** - Update security documentation

---

## Required Checks Before Finishing

- [ ] No authentication bypasses possible
- [ ] All inputs properly validated
- [ ] PII correctly redacted in logs
- [ ] Security headers present
- [ ] No sensitive data exposure
- [ ] Build succeeds
- [ ] TypeScript passes
- [ ] No security regressions

---

## High-Value Security Files

- `middleware.ts` - Request authentication and WAF
- `next.config.ts` - Security headers
- `src/server/security/waf.ts` - WAF implementation
- `src/server/security/passwordPolicy.ts` - Password policy engine
- `src/server/security/auditSanitizer.ts` - Audit log PII redaction
- `lib/logger.ts` - PII redaction
- `lib/withErrorHandling.ts` - Error handling
- `src/server/security/totp.ts` - 2FA
- `src/server/security/passwordHasher.ts` - Password security
- `src/server/security/encryption.ts` - Data encryption
- `src/server/repositories/authSecurity.repository.ts` - Auth security repository
- `src/server/services/auth/core/` - Modular auth core
- `SECURITY_AUDIT_REPORT_2026-03-05.md` - Latest audit
- `ai-docs/SECURITY_REMEDIATION_GUIDE.md` - Fix guide
- `ai-docs/waf-roadmap.md` - WAF deployment plan

---

## Documentation References

- [Security Audit Report](../SECURITY_AUDIT_REPORT_2026-03-05.md)
- [Security Remediation Guide](../ai-docs/SECURITY_REMEDIATION_GUIDE.md)
- [WAF Roadmap](../ai-docs/waf-roadmap.md)
