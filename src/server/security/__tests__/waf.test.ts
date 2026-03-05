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
});
