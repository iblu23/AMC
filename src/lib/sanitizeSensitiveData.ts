const REDACTED = '[REDACTED]';

const SENSITIVE_KEY_PATTERN =
    /(password|pass|token|secret|authorization|cookie|api[_-]?key|private[_-]?key|client[_-]?secret|signing[_-]?key|database_url|db_(user|password|host|name)|jwt|smtp_(pass|user)|dsn|access[_-]?key|email|e-mail|phone|mobile|ip|ip_address|passport|ssn|pesel|iban|credit[_-]?card|card[_-]?number|medical[_-]?record|mrn|patient|requester[_-]?name|patient[_-]?name|user[_-]?name|full[_-]?name|first[_-]?name|last[_-]?name)/i;

const BEARER_TOKEN_PATTERN = /\bBearer\s+[A-Za-z0-9\-._~+/]+=*\b/gi;
const JWT_PATTERN = /\beyJ[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\b/g;
const CONNECTION_STRING_PATTERN =
    /\b(?:postgres(?:ql)?|mysql|mongodb(?:\+srv)?|redis|amqp|kafka):\/\/[^\s'"`]+/gi;
const QUERY_SECRET_PATTERN = /([?&](?:token|key|secret|signature|sig|password|auth)=)[^&\s]+/gi;
const ENV_ASSIGNMENT_PATTERN = /\b([A-Z][A-Z0-9_]{1,})=([^\s,;]+)/g;
const SECRET_VALUE_PATTERN =
    /\b(?:sk|pk)_(?:live|test)_[A-Za-z0-9]+\b|\bphc_[A-Za-z0-9]+\b|\brk_[A-Za-z0-9]+\b/gi;
const EMAIL_PATTERN = /\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/gi;
const PHONE_PATTERN = /\b(?:\+?\d[\d\s().-]{7,}\d)\b/g;
const IPV4_PATTERN = /\b(?:(?:25[0-5]|2[0-4]\d|1?\d?\d)\.){3}(?:25[0-5]|2[0-4]\d|1?\d?\d)\b/g;
const IPV6_PATTERN = /\b(?:(?:[A-F0-9]{1,4}:){2,7}[A-F0-9]{1,4}|::1)\b/gi;
const SSN_PATTERN = /\b\d{3}-\d{2}-\d{4}\b/g;
const PESEL_PATTERN = /\b\d{11}\b/g;
const PASSPORT_PATTERN = /\b[A-Z]{1,2}\d{6,8}\b/g;
const IBAN_PATTERN = /\b[A-Z]{2}\d{2}[A-Z0-9]{10,30}\b/g;
const CARD_PATTERN = /\b(?:\d[ -]*?){13,19}\b/g;

type SeenStore = WeakSet<object> | Set<object>;

function createSeenStore(): SeenStore {
    if (typeof WeakSet === 'function') {
        return new WeakSet<object>();
    }

    return new Set<object>();
}

function sanitizeSensitiveString(value: string): string {
    return value
        .replace(BEARER_TOKEN_PATTERN, 'Bearer [REDACTED]')
        .replace(JWT_PATTERN, REDACTED)
        .replace(CONNECTION_STRING_PATTERN, REDACTED)
        .replace(QUERY_SECRET_PATTERN, '$1[REDACTED]')
        .replace(SECRET_VALUE_PATTERN, REDACTED)
        .replace(EMAIL_PATTERN, REDACTED)
        .replace(PHONE_PATTERN, REDACTED)
        .replace(IPV4_PATTERN, REDACTED)
        .replace(IPV6_PATTERN, REDACTED)
        .replace(SSN_PATTERN, REDACTED)
        .replace(PESEL_PATTERN, REDACTED)
        .replace(PASSPORT_PATTERN, REDACTED)
        .replace(IBAN_PATTERN, REDACTED)
        .replace(CARD_PATTERN, REDACTED)
        .replace(ENV_ASSIGNMENT_PATTERN, (match, key: string) =>
            SENSITIVE_KEY_PATTERN.test(key) ? `${key}=${REDACTED}` : match
        );
}

function sanitizeSensitiveValue(value: unknown, seen: SeenStore = createSeenStore()): unknown {
    if (typeof value === 'string') {
        return sanitizeSensitiveString(value);
    }

    if (
        value === null ||
        typeof value === 'number' ||
        typeof value === 'boolean' ||
        typeof value === 'undefined'
    ) {
        return value;
    }

    if (value instanceof Error) {
        return {
            name: value.name,
            message: sanitizeSensitiveString(value.message),
            stack: value.stack ? sanitizeSensitiveString(value.stack) : null,
        };
    }

    if (Array.isArray(value)) {
        if (seen.has(value)) {
            return '[Circular]';
        }

        seen.add(value);
        return value.map((item) => sanitizeSensitiveValue(item, seen));
    }

    if (value && typeof value === 'object') {
        if (seen.has(value)) {
            return '[Circular]';
        }

        seen.add(value);
        const sanitized: Record<string, unknown> = {};
        for (const [key, nestedValue] of Object.entries(value)) {
            sanitized[key] = SENSITIVE_KEY_PATTERN.test(key)
                ? REDACTED
                : sanitizeSensitiveValue(nestedValue, seen);
        }
        return sanitized;
    }

    return sanitizeSensitiveString(String(value));
}

export { REDACTED, SENSITIVE_KEY_PATTERN, sanitizeSensitiveString, sanitizeSensitiveValue };
