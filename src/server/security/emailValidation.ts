import { resolveMx } from 'node:dns/promises';

const RFC_5322_EMAIL_PATTERN =
    /^(?:[a-zA-Z0-9!#$%&'*+/=?^_`{|}~-]+(?:\.[a-zA-Z0-9!#$%&'*+/=?^_`{|}~-]+)*|"(?:[\x01-\x08\x0b\x0c\x0e-\x1f\x21\x23-\x5b\x5d-\x7f]|\\[\x01-\x09\x0b\x0c\x0e-\x7f])*")@(?:(?:[a-zA-Z0-9](?:[a-zA-Z0-9-]*[a-zA-Z0-9])?\.)+[a-zA-Z]{2,63}|\[(?:(?:25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)\.){3}(?:25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)\])$/;

const DISPOSABLE_EMAIL_DOMAINS = new Set([
    '10minutemail.com',
    '20minutemail.com',
    'dispostable.com',
    'fakeinbox.com',
    'getnada.com',
    'guerrillamail.com',
    'maildrop.cc',
    'mailinator.com',
    'mintemail.com',
    'tempmail.com',
    'throwawaymail.com',
    'trashmail.com',
    'yopmail.com',
]);

function getAdditionalBlockedDomainsFromEnv(): Set<string> {
    const raw = process.env.AUTH_DISPOSABLE_EMAIL_DOMAINS ?? '';
    const domains = raw
        .split(',')
        .map((item) => item.trim().toLowerCase())
        .filter((item) => item.length > 0);
    return new Set(domains);
}

const ADDITIONAL_BLOCKED_DOMAINS = getAdditionalBlockedDomainsFromEnv();

export function isRfc5322Email(email: string): boolean {
    if (!email || email.length > 254) {
        return false;
    }

    return RFC_5322_EMAIL_PATTERN.test(email);
}

function isDisposableEmailDomain(domain: string): boolean {
    const normalizedDomain = domain.toLowerCase();
    return (
        DISPOSABLE_EMAIL_DOMAINS.has(normalizedDomain) ||
        ADDITIONAL_BLOCKED_DOMAINS.has(normalizedDomain)
    );
}

async function hasMxRecords(domain: string): Promise<boolean> {
    try {
        const records = await resolveMx(domain);
        return records.some((record) => Boolean(record.exchange));
    } catch {
        return false;
    }
}

export type EmailValidationResult =
    | { valid: true; normalizedEmail: string; domain: string }
    | { valid: false; reason: 'invalid_format' | 'disposable_domain' | 'missing_mx' };

export async function validateAdminEmailAddress(email: string): Promise<EmailValidationResult> {
    const normalizedEmail = email.trim().toLowerCase();

    if (!isRfc5322Email(normalizedEmail)) {
        return { valid: false, reason: 'invalid_format' };
    }

    const domain = normalizedEmail.split('@')[1] ?? '';
    if (!domain) {
        return { valid: false, reason: 'invalid_format' };
    }

    if (isDisposableEmailDomain(domain)) {
        return { valid: false, reason: 'disposable_domain' };
    }

    const mxRequired = (process.env.AUTH_REQUIRE_MX_VALIDATION ?? 'true').toLowerCase() !== 'false';
    if (mxRequired) {
        const domainHasMx = await hasMxRecords(domain);
        if (!domainHasMx) {
            return { valid: false, reason: 'missing_mx' };
        }
    }

    return {
        valid: true,
        normalizedEmail,
        domain,
    };
}
