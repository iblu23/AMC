import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { verifyCaptchaToken } from '../captcha';

const MOCK_SECRET_KEY = 'ES_real_secret_key_for_testing';
const MOCK_SITE_KEY = 'real-site-key-for-testing';

describe('verifyCaptchaToken', () => {
    const originalEnv = { ...process.env };

    beforeEach(() => {
        process.env.HCAPTCHA_SECRET_KEY = MOCK_SECRET_KEY;
        process.env.NEXT_PUBLIC_HCAPTCHA_SITE_KEY = MOCK_SITE_KEY;
        vi.stubEnv('NODE_ENV', 'test');
    });

    afterEach(() => {
        process.env = { ...originalEnv };
        vi.restoreAllMocks();
        vi.unstubAllEnvs();
    });

    it('rejects empty token', async () => {
        const result = await verifyCaptchaToken('');
        expect(result).toEqual({
            verified: false,
            reason: 'Captcha token is required',
            code: 'captcha_missing',
        });
    });

    it('rejects whitespace-only token', async () => {
        const result = await verifyCaptchaToken('   ');
        expect(result).toEqual({
            verified: false,
            reason: 'Captcha token is required',
            code: 'captcha_missing',
        });
    });

    it('rejects when HCAPTCHA_SECRET_KEY is missing', async () => {
        process.env.HCAPTCHA_SECRET_KEY = '';
        const result = await verifyCaptchaToken('some-token');
        expect(result).toEqual({
            verified: false,
            reason: expect.stringContaining('not configured'),
            code: 'captcha_not_configured',
        });
    });

    it('rejects test secret key in production', async () => {
        vi.stubEnv('NODE_ENV', 'production');
        process.env.HCAPTCHA_SECRET_KEY = '0x0000000000000000000000000000000000000000';
        const result = await verifyCaptchaToken('some-token');
        expect(result).toEqual({
            verified: false,
            reason: 'Captcha is misconfigured',
            code: 'captcha_not_configured',
        });
    });

    it('rejects test site key in production', async () => {
        vi.stubEnv('NODE_ENV', 'production');
        process.env.NEXT_PUBLIC_HCAPTCHA_SITE_KEY = '10000000-ffff-ffff-ffff-000000000001';
        const result = await verifyCaptchaToken('some-token');
        expect(result).toEqual({
            verified: false,
            reason: 'Captcha is misconfigured',
            code: 'captcha_not_configured',
        });
    });

    it('returns verified:true on successful hCaptcha response', async () => {
        const fetchSpy = vi
            .spyOn(globalThis, 'fetch')
            .mockResolvedValueOnce(
                new Response(JSON.stringify({ success: true }), { status: 200 })
            );

        const result = await verifyCaptchaToken('valid-token', '1.2.3.4');
        expect(result).toEqual({ verified: true });

        expect(fetchSpy).toHaveBeenCalledOnce();
        const [url, options] = fetchSpy.mock.calls[0];
        expect(url).toBe('https://api.hcaptcha.com/siteverify');
        expect(options?.method).toBe('POST');
    });

    it('returns captcha_invalid on failed hCaptcha response', async () => {
        vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
            new Response(
                JSON.stringify({ success: false, 'error-codes': ['invalid-input-response'] }),
                { status: 200 }
            )
        );

        const result = await verifyCaptchaToken('bad-token');
        expect(result).toEqual({
            verified: false,
            reason: expect.stringContaining('failed'),
            code: 'captcha_invalid',
        });
    });

    it('returns captcha_expired for already-seen token', async () => {
        vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
            new Response(
                JSON.stringify({
                    success: false,
                    'error-codes': ['invalid-or-already-seen-response'],
                }),
                { status: 200 }
            )
        );

        const result = await verifyCaptchaToken('expired-token');
        expect(result).toEqual({
            verified: false,
            reason: expect.stringContaining('expired'),
            code: 'captcha_expired',
        });
    });

    it('returns captcha_service_error on non-OK HTTP status', async () => {
        vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
            new Response('Service Unavailable', { status: 503 })
        );

        const result = await verifyCaptchaToken('some-token');
        expect(result).toEqual({
            verified: false,
            reason: expect.stringContaining('service error'),
            code: 'captcha_service_error',
        });
    });

    it('returns captcha_service_error on fetch exception', async () => {
        vi.spyOn(globalThis, 'fetch').mockRejectedValueOnce(new Error('Network error'));

        const result = await verifyCaptchaToken('some-token');
        expect(result).toEqual({
            verified: false,
            reason: expect.stringContaining('failed'),
            code: 'captcha_service_error',
        });
    });
});
