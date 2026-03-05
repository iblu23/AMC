import { describe, expect, it } from 'vitest';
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

describe('WAF IP Blocking', () => {
    it('does not block the specific IP 77.236.0.60', () => {
        process.env.WAF_MODE = 'enforce';

        const request = createRequest('https://example.com/api/test', {
            headers: {
                'x-forwarded-for': '77.236.0.60',
                'user-agent': 'Mozilla/5.0',
            },
        });

        const result = evaluateWafRequest(request, {
            requestId: 'test-allow-ip',
            geoCountry: 'PL',
        });

        expect(result.action).toBe('allow');
        expect(result.statusCode).toBe(200);
        expect(result.matches.some((m) => m.category === 'geo-block')).toBe(false);
        expect(result.matches.some((m) => m.value === 'blocked-ip-list')).toBe(false);
    });

    it('allows other IPs by default', () => {
        process.env.WAF_MODE = 'enforce';

        const request = createRequest('https://example.com/api/test', {
            headers: {
                'x-forwarded-for': '1.1.1.1',
                'user-agent': 'Mozilla/5.0',
            },
        });

        const result = evaluateWafRequest(request, {
            requestId: 'test-allow-ip',
            geoCountry: 'PL',
        });

        // It might be blocked for other reasons (geo-blocking), but not due to blocked-ip-list
        const ipBlockMatch = result.matches.find((m) => m.value === 'blocked-ip-list');
        expect(ipBlockMatch).toBeUndefined();
    });
});
