import { log } from '@/lib/logger';

const HCAPTCHA_VERIFY_URL = 'https://api.hcaptcha.com/siteverify';
const HCAPTCHA_SECRET_KEY = process.env.HCAPTCHA_SECRET_KEY ?? '';
const HCAPTCHA_SITE_KEY = process.env.NEXT_PUBLIC_HCAPTCHA_SITE_KEY ?? '';
const VERIFY_TIMEOUT_MS = 5_000;

/**
 * Test sitekeys that must never be accepted in production.
 * @see https://docs.hcaptcha.com/#test-key-set-publisher-account
 */
const TEST_SITE_KEYS = new Set([
    '10000000-ffff-ffff-ffff-000000000001',
    '20000000-ffff-ffff-ffff-000000000002',
    '30000000-ffff-ffff-ffff-000000000003',
]);

const TEST_SECRET_KEYS = new Set(['0x0000000000000000000000000000000000000000']);

type HCaptchaVerifyResponse = {
    success: boolean;
    'error-codes'?: string[];
    challenge_ts?: string;
    hostname?: string;
    credit?: boolean;
};

export type CaptchaVerificationResult =
    | { verified: true }
    | { verified: false; reason: string; code: string };

/**
 * Verify an hCaptcha token server-side.
 *
 * Returns `{ verified: true }` on success, or `{ verified: false, reason, code }` on failure.
 * Errors are caught and logged — the function never throws.
 */
export async function verifyCaptchaToken(
    token: string,
    remoteIp?: string | null
): Promise<CaptchaVerificationResult> {
    // Guard: reject missing or empty tokens
    if (!token || token.trim().length === 0) {
        return { verified: false, reason: 'Captcha token is required', code: 'captcha_missing' };
    }

    // Guard: reject when secret key is not configured
    if (!HCAPTCHA_SECRET_KEY) {
        log.error('HCAPTCHA_SECRET_KEY is not configured', {
            component: 'captcha',
        });
        return {
            verified: false,
            reason: 'Captcha verification is not configured',
            code: 'captcha_not_configured',
        };
    }

    // Guard: reject test keys in production
    if (process.env.NODE_ENV === 'production') {
        if (TEST_SECRET_KEYS.has(HCAPTCHA_SECRET_KEY)) {
            log.error('HCAPTCHA_SECRET_KEY is set to a test key in production', {
                component: 'captcha',
            });
            return {
                verified: false,
                reason: 'Captcha is misconfigured',
                code: 'captcha_not_configured',
            };
        }

        if (TEST_SITE_KEYS.has(HCAPTCHA_SITE_KEY)) {
            log.error('NEXT_PUBLIC_HCAPTCHA_SITE_KEY is set to a test key in production', {
                component: 'captcha',
            });
            return {
                verified: false,
                reason: 'Captcha is misconfigured',
                code: 'captcha_not_configured',
            };
        }
    }

    try {
        const body = new URLSearchParams({
            secret: HCAPTCHA_SECRET_KEY,
            response: token,
            ...(HCAPTCHA_SITE_KEY ? { sitekey: HCAPTCHA_SITE_KEY } : {}),
            ...(remoteIp ? { remoteip: remoteIp } : {}),
        });

        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), VERIFY_TIMEOUT_MS);

        const response = await fetch(HCAPTCHA_VERIFY_URL, {
            method: 'POST',
            headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
            body: body.toString(),
            signal: controller.signal,
        });

        clearTimeout(timeoutId);

        if (!response.ok) {
            log.error('hCaptcha API returned non-OK status', {
                component: 'captcha',
                status: response.status,
            });
            return {
                verified: false,
                reason: 'Captcha verification service error',
                code: 'captcha_service_error',
            };
        }

        const result = (await response.json()) as HCaptchaVerifyResponse;

        if (!result.success) {
            const errorCodes = result['error-codes'] ?? [];
            log.warn('hCaptcha verification failed', {
                component: 'captcha',
                errorCodes,
            });

            // Map specific hCaptcha error codes to user-friendly messages
            if (errorCodes.includes('invalid-or-already-seen-response')) {
                return {
                    verified: false,
                    reason: 'Captcha has expired. Please complete it again.',
                    code: 'captcha_expired',
                };
            }

            return {
                verified: false,
                reason: 'Captcha verification failed. Please try again.',
                code: 'captcha_invalid',
            };
        }

        return { verified: true };
    } catch (error) {
        const isAbort = error instanceof Error && error.name === 'AbortError';
        log.error('hCaptcha verification error', {
            component: 'captcha',
            error: isAbort ? 'timeout' : error,
        });

        return {
            verified: false,
            reason: isAbort
                ? 'Captcha verification timed out. Please try again.'
                : 'Captcha verification failed. Please try again.',
            code: isAbort ? 'captcha_timeout' : 'captcha_service_error',
        };
    }
}
