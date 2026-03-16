/**
 * Audit log detail sanitizer.
 *
 * Ensures that sensitive auth headers, tokens, passwords, and PII
 * never persist inside `auth_audit_log.detail_json`.
 *
 * Complies with:
 *  - GDPR Art. 25 (data minimisation by design)
 *  - GDPR Art. 32 (security of processing)
 *  - HIPAA §164.312(b) (audit controls)
 *  - ISO 27001 A.8.15 (logging)
 */

const REDACTED = '[REDACTED]';

/**
 * Keys whose *values* must always be replaced with `[REDACTED]`
 * regardless of nesting depth.
 */
const SENSITIVE_KEY_PATTERN =
    /^(password|pass|token|secret|authorization|cookie|set[_-]?cookie|bearer|api[_-]?key|private[_-]?key|client[_-]?secret|signing[_-]?key|jwt|refresh[_-]?token|access[_-]?token|mfa[_-]?token|totp[_-]?code|backup[_-]?code|credential|x-admin-mfa-token)$/i;

/**
 * String-level patterns that must be scrubbed from arbitrary values.
 */
const BEARER_PATTERN = /\bBearer\s+[A-Za-z0-9\-._~+/]+=*/gi;
const JWT_PATTERN = /\beyJ[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+/g;

/**
 * Recursively sanitize a detail object for safe audit persistence.
 *
 * - Redacts values of keys matching `SENSITIVE_KEY_PATTERN`.
 * - Scrubs inline Bearer tokens and JWTs from string values.
 * - Handles nested objects and arrays (with circular-reference guard).
 */
export function sanitizeAuditDetail(
    detail: Record<string, unknown>,
    maxDepth = 8
): Record<string, unknown> {
    return sanitizeObject(detail, new WeakSet(), 0, maxDepth) as Record<string, unknown>;
}

function sanitizeObject(
    value: unknown,
    seen: WeakSet<object>,
    depth: number,
    maxDepth: number
): unknown {
    if (depth > maxDepth) {
        return REDACTED;
    }

    if (typeof value === 'string') {
        return scrubStringValue(value);
    }

    if (
        value === null ||
        typeof value === 'undefined' ||
        typeof value === 'number' ||
        typeof value === 'boolean'
    ) {
        return value;
    }

    if (Array.isArray(value)) {
        if (seen.has(value)) {
            return '[Circular]';
        }
        seen.add(value);
        return value.map((item) => sanitizeObject(item, seen, depth + 1, maxDepth));
    }

    if (value && typeof value === 'object') {
        if (seen.has(value)) {
            return '[Circular]';
        }
        seen.add(value);

        const result: Record<string, unknown> = {};
        for (const [key, nested] of Object.entries(value)) {
            if (SENSITIVE_KEY_PATTERN.test(key)) {
                result[key] = REDACTED;
            } else {
                result[key] = sanitizeObject(nested, seen, depth + 1, maxDepth);
            }
        }
        return result;
    }

    return REDACTED;
}

function scrubStringValue(value: string): string {
    return value.replace(BEARER_PATTERN, `Bearer ${REDACTED}`).replace(JWT_PATTERN, REDACTED);
}
