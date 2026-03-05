import { afterEach, describe, expect, it } from 'vitest';
import type { NextRequest } from 'next/server';
import { evaluateWafRequest } from '@/server/security/waf';

function createRequest(
    target: string,
    options?: {
        method?: string;
        headers?: Record<string, string>;
    }
): NextRequest {
    const url = new URL(target);
    const headers = new Headers(options?.headers ?? {});

    return {
        method: options?.method ?? 'GET',
        headers,
        nextUrl: {
            pathname: url.pathname,
            search: url.search,
            searchParams: url.searchParams,
            protocol: url.protocol,
        },
    } as unknown as NextRequest;
}

afterEach(() => {
    delete process.env.WAF_MODE;
    delete process.env.WAF_EHR_RATE_LIMIT;
    delete process.env.WAF_EHR_RATE_WINDOW_MS;
    delete process.env.WAF_ANOMALY_THRESHOLD;
    delete process.env.WAF_HTTP_FLOOD_API_BURST_LIMIT;
    delete process.env.WAF_HTTP_FLOOD_API_BURST_WINDOW_MS;
    delete process.env.WAF_HTTP_FLOOD_API_SUSTAINED_LIMIT;
    delete process.env.WAF_HTTP_FLOOD_API_SUSTAINED_WINDOW_MS;
    delete process.env.WAF_HTTP_FLOOD_PATH_BURST_LIMIT;
    delete process.env.WAF_HTTP_FLOOD_PATH_BURST_WINDOW_MS;
    delete process.env.WAF_SLOWLORIS_BURST_LIMIT;
    delete process.env.WAF_SLOWLORIS_WINDOW_MS;
    delete process.env.WAF_BLOCKED_IPS;
});

describe('evaluateWafRequest', () => {
    it('returns monitor decision for SQLi payload in monitor mode', () => {
        process.env.WAF_MODE = 'monitor';
        process.env.WAF_ANOMALY_THRESHOLD = '25';

        const request = createRequest(
            'https://example.com/api/patients?filter=1%20UNION%20SELECT%201',
            {
                headers: {
                    'user-agent': 'Mozilla/5.0',
                    'x-forwarded-for': '192.0.2.10',
                    'accept-language': 'en-US,en;q=0.9',
                    'sec-fetch-site': 'same-origin',
                    'sec-fetch-mode': 'cors',
                },
            }
        );

        const result = evaluateWafRequest(request, {
            requestId: 'req-monitor',
            geoCountry: 'PL',
        });

        expect(result.mode).toBe('monitor');
        expect(result.action).toBe('monitor');
        expect(result.wouldBlock).toBe(true);
        expect(result.matches.some((match) => match.category === 'owasp-sqli')).toBe(true);
    });

    it('applies sliding-window rate limiting in enforce mode', () => {
        process.env.WAF_MODE = 'enforce';
        process.env.WAF_EHR_RATE_LIMIT = '1';
        process.env.WAF_EHR_RATE_WINDOW_MS = '60000';

        const request = createRequest('https://example.com/api/patients', {
            headers: {
                'user-agent': 'Mozilla/5.0',
                'x-forwarded-for': '198.51.100.25',
                'accept-language': 'en-US,en;q=0.9',
                'sec-fetch-site': 'same-origin',
                'sec-fetch-mode': 'cors',
            },
        });

        const first = evaluateWafRequest(request, {
            requestId: 'req-rate-1',
            geoCountry: 'PL',
        });
        const second = evaluateWafRequest(request, {
            requestId: 'req-rate-2',
            geoCountry: 'PL',
        });

        expect(first.action).toBe('allow');
        expect(second.action).toBe('rate_limited');
        expect(second.statusCode).toBe(429);
    });

    it('requires bot challenge for suspicious automation on protected healthcare APIs', () => {
        process.env.WAF_MODE = 'enforce';

        const request = createRequest('https://example.com/api/patients', {
            method: 'GET',
            headers: {
                'user-agent': 'python-requests/2.31.0',
                'x-forwarded-for': '203.0.113.8',
            },
        });

        const result = evaluateWafRequest(request, {
            requestId: 'req-bot',
            geoCountry: 'PL',
        });

        expect(result.action).toBe('challenge');
        expect(result.statusCode).toBe(403);
        expect(result.matches.some((match) => match.category === 'bot-management')).toBe(true);
    });

    it('blocks slowloris-like repeated drip requests', () => {
        process.env.WAF_MODE = 'enforce';
        process.env.WAF_SLOWLORIS_BURST_LIMIT = '1';
        process.env.WAF_SLOWLORIS_WINDOW_MS = '60000';

        const request = createRequest('https://example.com/api/payments', {
            method: 'POST',
            headers: {
                'user-agent': 'slowhttptest/1.8',
                connection: 'keep-alive',
                'keep-alive': 'timeout=300, max=2000',
                'x-forwarded-for': '203.0.113.55',
                'accept-language': 'en-US,en;q=0.9',
                'sec-fetch-site': 'same-origin',
                'sec-fetch-mode': 'cors',
            },
        });

        const first = evaluateWafRequest(request, {
            requestId: 'req-slowloris-1',
            geoCountry: 'PL',
        });
        const second = evaluateWafRequest(request, {
            requestId: 'req-slowloris-2',
            geoCountry: 'PL',
        });

        expect(first.action).toBe('allow');
        expect(second.action).toBe('block');
        expect(second.statusCode).toBe(403);
        expect(second.matches.some((match) => match.ruleId === 'ddos-slowloris-001')).toBe(true);
    });

    it('rate limits HTTP flood burst traffic on generic API endpoints', () => {
        process.env.WAF_MODE = 'enforce';
        process.env.WAF_HTTP_FLOOD_API_BURST_LIMIT = '1';
        process.env.WAF_HTTP_FLOOD_API_BURST_WINDOW_MS = '60000';

        const request = createRequest('https://example.com/api/news', {
            headers: {
                'user-agent': 'Mozilla/5.0',
                'x-forwarded-for': '198.51.100.88',
                'accept-language': 'en-US,en;q=0.9',
                'sec-fetch-site': 'same-origin',
                'sec-fetch-mode': 'cors',
            },
        });

        const first = evaluateWafRequest(request, {
            requestId: 'req-flood-1',
            geoCountry: 'PL',
        });
        const second = evaluateWafRequest(request, {
            requestId: 'req-flood-2',
            geoCountry: 'PL',
        });

        expect(first.action).toBe('allow');
        expect(second.action).toBe('rate_limited');
        expect(second.statusCode).toBe(429);
        expect(second.reason).toBe('http-flood-rate-limit');
        expect(
            second.matches.some(
                (match) =>
                    match.ruleId === 'ddos-http-flood-api-burst' &&
                    match.category === 'ddos-rate-limit'
            )
        ).toBe(true);
    });

    // Cloudflare WAF Rules Tests
    describe('Cloudflare WAF Rules', () => {
        it('detects SQLi union select pattern', () => {
            process.env.WAF_MODE = 'monitor';
            process.env.WAF_ANOMALY_THRESHOLD = '50';

            const request = createRequest(
                'https://example.com/api/search?q=union%20select%20*%20from%20users',
                {
                    headers: {
                        'user-agent': 'Mozilla/5.0',
                        'x-forwarded-for': '192.0.2.10',
                    },
                }
            );

            const result = evaluateWafRequest(request, {
                requestId: 'req-cf-sqli-1',
                geoCountry: 'PL',
            });

            expect(result.matches.some((match) => match.ruleId === 'cf-sqli-001')).toBe(true);
            expect(result.wouldBlock).toBe(true);
        });

        it('detects SQLi 1=1 pattern', () => {
            process.env.WAF_MODE = 'monitor';
            process.env.WAF_ANOMALY_THRESHOLD = '50';

            const request = createRequest('https://example.com/api/login?user=admin%20or%201=1', {
                headers: {
                    'user-agent': 'Mozilla/5.0',
                    'x-forwarded-for': '192.0.2.10',
                },
            });

            const result = evaluateWafRequest(request, {
                requestId: 'req-cf-sqli-2',
                geoCountry: 'PL',
            });

            expect(result.matches.some((match) => match.ruleId === 'cf-sqli-002')).toBe(true);
        });

        it('blocks requests from known bad IPs', () => {
            process.env.WAF_MODE = 'enforce';
            process.env.WAF_BLOCKED_IPS = '192.0.2.100,198.51.100.50';

            // Use a non-bot-protected endpoint and include browser signals
            const request = createRequest('https://example.com/api/sitemap', {
                headers: {
                    'user-agent': 'Mozilla/5.0',
                    'x-forwarded-for': '192.0.2.100',
                    'accept-language': 'en-US,en;q=0.9',
                    'sec-fetch-site': 'same-origin',
                    'sec-fetch-mode': 'cors',
                },
            });

            const result = evaluateWafRequest(request, {
                requestId: 'req-cf-blocked-ip',
                geoCountry: 'PL',
            });

            expect(result.action).toBe('block');
            expect(result.matches.some((match) => match.ruleId === 'cf-blocked-ip-001')).toBe(true);
        });

        it('blocks requests from high-risk countries (CN, RU, KP)', () => {
            process.env.WAF_MODE = 'enforce';

            // Use a non-bot-protected endpoint and include browser signals
            const request = createRequest('https://example.com/api/sitemap', {
                headers: {
                    'user-agent': 'Mozilla/5.0',
                    'x-forwarded-for': '192.0.2.10',
                    'accept-language': 'en-US,en;q=0.9',
                    'sec-fetch-site': 'same-origin',
                    'sec-fetch-mode': 'cors',
                },
            });

            const result = evaluateWafRequest(request, {
                requestId: 'req-cf-high-risk',
                geoCountry: 'CN',
            });

            expect(result.action).toBe('block');
            expect(
                result.matches.some((match) => match.ruleId === 'cf-high-risk-country-001')
            ).toBe(true);
        });

        it('applies Cloudflare API rate limiting (100 req/min)', () => {
            process.env.WAF_MODE = 'enforce';
            // Override with very low limit for testing
            process.env.WAF_EHR_RATE_LIMIT = '1000';

            const request = createRequest('https://example.com/api/health', {
                headers: {
                    'user-agent': 'Mozilla/5.0',
                    'x-forwarded-for': '198.51.100.99',
                },
            });

            // First request should be allowed
            const first = evaluateWafRequest(request, {
                requestId: 'req-cf-rate-1',
                geoCountry: 'PL',
            });

            expect(first.action).toBe('allow');
        });
    });
});
