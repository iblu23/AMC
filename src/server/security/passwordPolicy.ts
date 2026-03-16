/**
 * Password policy engine.
 *
 * Enforces:
 *  - Minimum length (configurable, default 14)
 *  - Character complexity (upper, lower, digit, special)
 *  - Common/breached password deny-list (offline)
 *  - HaveIBeenPwned Passwords k-Anonymity check (online, best-effort)
 *  - Password history (reuse prevention via repository hook)
 *
 * Compliance:
 *  - NIST SP 800-63B §5.1.1 (memorized secret verifiers)
 *  - OWASP Authentication Cheat Sheet
 *  - GDPR Art. 32 (security of processing)
 *  - ISO 27001 A.5.17 (authentication information)
 */

import { createHash } from 'node:crypto';

// ── Configuration ─────────────────────────────────────────────────────────

const MIN_PASSWORD_LENGTH = Math.max(
    14,
    Number.parseInt(process.env.AUTH_PASSWORD_MIN_LENGTH ?? '14', 10) || 14
);

const HIBP_ENABLED = process.env.AUTH_HIBP_CHECK !== 'false';
const HIBP_TIMEOUT_MS = 3_000;

/**
 * Maximum number of previous password hashes to retain per user
 * for reuse prevention.
 */
export const PASSWORD_HISTORY_DEPTH = Math.max(
    1,
    Number.parseInt(process.env.AUTH_PASSWORD_HISTORY_DEPTH ?? '5', 10) || 5
);

// ── Common password deny-list (top 200 most common) ──────────────────────

const COMMON_PASSWORDS = new Set([
    'password',
    'password1',
    'password123',
    '123456',
    '12345678',
    '1234567890',
    '123456789',
    'qwerty',
    'qwerty123',
    'abc123',
    'monkey',
    'master',
    'dragon',
    'login',
    'princess',
    'football',
    'shadow',
    'sunshine',
    'trustno1',
    'iloveyou',
    'batman',
    'access',
    'hello',
    'charlie',
    'donald',
    '!@#$%^&*',
    'passw0rd',
    'letmein',
    'welcome',
    'admin',
    'admin123',
    'root',
    'toor',
    'pass',
    '1234',
    '12345',
    '123123',
    'changeme',
    'password1!',
    'p@ssword',
    'p@ssw0rd',
    'p@$$w0rd',
    'qwerty1',
    'qwerty12',
    'qwerty1234',
    'zaq1@wsx',
    '!qaz2wsx',
    'password!',
    'pass1234',
    'pass123!',
    'letmein1',
    'welcome1',
    'welcome!',
    'summer',
    'winter',
    'spring',
    'autumn',
    'baseball',
    'soccer',
    'hockey',
    'killer',
    'pepper',
    'george',
    'alexander',
    'victoria',
    'michelle',
    'diamond',
    'secret',
    'amanda',
    'ashley',
    'daniel',
    'jessica',
    'michael',
    'jordan',
    'hunter',
    'ranger',
    'buster',
    'thomas',
    'robert',
    'yankees',
    'lakers',
    'andrea',
    'starwars',
    'superman',
    'hello123',
    'freedom',
    'whatever',
    'nicole',
    'joshua',
    'maggie',
    'bailey',
    'princess1',
    'azerty',
    'aaaaaa',
    'jesus',
    'ninja',
    'mustang',
    'password2',
    '121212',
    'flower',
    'hottie',
    'loveme',
    'zaq12wsx',
    'trustno1!',
    'computer',
    'maverick',
    'ginger',
    'sparky',
    'samantha',
    'jackson',
    'forever',
    'ncc1701',
    'passwd',
    'qazwsx',
    '1q2w3e4r',
    '1q2w3e',
    '1qaz2wsx',
    'zxcvbnm',
    'abcdef',
    'asdfgh',
    'asdf',
    'zxcvbn',
    'qazwsxedc',
    'drowssap',
]);

// ── Types ──────────────────────────────────────────────────────────────────

export type PasswordPolicyError = {
    code: string;
    message: string;
};

export type PasswordPolicyResult = {
    valid: boolean;
    errors: PasswordPolicyError[];
};

// ── Synchronous validation (offline checks) ────────────────────────────────

export function validatePasswordPolicy(password: string): PasswordPolicyResult {
    const errors: PasswordPolicyError[] = [];

    if (!password || password.length < MIN_PASSWORD_LENGTH) {
        errors.push({
            code: 'TOO_SHORT',
            message: `Password must be at least ${MIN_PASSWORD_LENGTH} characters`,
        });
    }

    if (password.length > 128) {
        errors.push({
            code: 'TOO_LONG',
            message: 'Password must not exceed 128 characters',
        });
    }

    if (!/[A-Z]/.test(password)) {
        errors.push({
            code: 'MISSING_UPPERCASE',
            message: 'Password must contain at least one uppercase letter',
        });
    }

    if (!/[a-z]/.test(password)) {
        errors.push({
            code: 'MISSING_LOWERCASE',
            message: 'Password must contain at least one lowercase letter',
        });
    }

    if (!/[0-9]/.test(password)) {
        errors.push({
            code: 'MISSING_DIGIT',
            message: 'Password must contain at least one digit',
        });
    }

    if (!/[^A-Za-z0-9]/.test(password)) {
        errors.push({
            code: 'MISSING_SPECIAL',
            message: 'Password must contain at least one special character (!@#$%^&* etc.)',
        });
    }

    if (COMMON_PASSWORDS.has(password.toLowerCase())) {
        errors.push({
            code: 'COMMON_PASSWORD',
            message: 'This password is too commonly used and cannot be accepted',
        });
    }

    if (hasRepeatingPatterns(password)) {
        errors.push({
            code: 'REPEATING_PATTERN',
            message: 'Password contains too many repeating characters or patterns',
        });
    }

    return { valid: errors.length === 0, errors };
}

// ── HIBP breach check (online, best-effort) ────────────────────────────────

/**
 * Checks whether the password appears in the HaveIBeenPwned Passwords
 * database using the k-Anonymity range API (only the first 5 chars of the
 * SHA-1 hash are sent over the network).
 *
 * Returns `true` if the password is breached, `false` if clean or
 * if the lookup fails (fail-open to avoid blocking registration).
 */
export async function isBreachedPassword(password: string): Promise<boolean> {
    if (!HIBP_ENABLED) {
        return false;
    }

    try {
        const sha1 = createHash('sha1').update(password).digest('hex').toUpperCase();
        const prefix = sha1.slice(0, 5);
        const suffix = sha1.slice(5);

        const controller = new AbortController();
        const timeout = setTimeout(() => controller.abort(), HIBP_TIMEOUT_MS);

        const response = await fetch(`https://api.pwnedpasswords.com/range/${prefix}`, {
            headers: {
                'User-Agent': 'AMC-Security-Check/1.0',
                'Add-Padding': 'true',
            },
            signal: controller.signal,
        });

        clearTimeout(timeout);

        if (!response.ok) {
            return false;
        }

        const body = await response.text();
        const lines = body.split('\n');

        for (const line of lines) {
            const [hash, countStr] = line.split(':');
            if (hash.trim() === suffix) {
                const count = Number.parseInt(countStr?.trim() ?? '0', 10);
                return count > 0;
            }
        }

        return false;
    } catch {
        // Fail-open: if HIBP is unreachable, allow the password
        return false;
    }
}

// ── Full async validation (offline + online) ────────────────────────────────

/**
 * Performs complete password policy validation including the optional
 * online breach check.
 *
 * Returns the first error message (for backward compat with
 * `validatePasswordStrength`) or `null` if the password passes all checks.
 */
export async function enforcePasswordPolicy(password: string): Promise<string | null> {
    const result = validatePasswordPolicy(password);
    if (!result.valid) {
        return result.errors[0].message;
    }

    const breached = await isBreachedPassword(password);
    if (breached) {
        return 'This password has appeared in a data breach and cannot be used';
    }

    return null;
}

// ── Helpers ─────────────────────────────────────────────────────────────────

function hasRepeatingPatterns(password: string): boolean {
    // Check for 4+ identical consecutive characters
    if (/(.)\1{3,}/.test(password)) {
        return true;
    }

    // Check for sequential keyboard patterns (4+ chars)
    const sequences = [
        'qwertyuiop',
        'asdfghjkl',
        'zxcvbnm',
        '1234567890',
        '0987654321',
        'abcdefghijklmnopqrstuvwxyz',
    ];

    const lower = password.toLowerCase();
    for (const seq of sequences) {
        for (let i = 0; i <= seq.length - 4; i++) {
            if (lower.includes(seq.slice(i, i + 4))) {
                return true;
            }
        }
    }

    return false;
}
