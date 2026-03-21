import { beforeEach, describe, expect, it, vi } from 'vitest';
import { NextRequest } from 'next/server';

const queryMock = vi.fn();
const invalidateDashboardContentMock = vi.fn();
const loggerErrorMock = vi.fn();

vi.mock('@/db/drizzle', () => ({
    query: queryMock,
    error: (message: string, status = 400) =>
        Response.json({ success: false, error: message }, { status }),
}));

vi.mock('@/lib/cache/invalidation', () => ({
    invalidateDashboardContent: invalidateDashboardContentMock,
}));

vi.mock('@/lib/logger', () => ({
    log: {
        error: loggerErrorMock,
    },
}));

describe('/api/visits route', () => {
    beforeEach(() => {
        vi.resetModules();
        vi.clearAllMocks();
        queryMock.mockResolvedValue({ rows: [] });
    });

    it('skips admin traffic without touching analytics tables', async () => {
        const { POST } = await import('./route');
        const request = new NextRequest('http://localhost/api/visits', {
            method: 'POST',
            body: JSON.stringify({ path: '/pl/admin/dashboard' }),
            headers: { 'Content-Type': 'application/json' },
        });

        const response = await POST(request);
        const json = await response.json();

        expect(response.status).toBe(200);
        expect(json).toEqual({ success: true, data: { tracked: false } });
        expect(queryMock).not.toHaveBeenCalled();
    });

    it('writes analytics events without attempting runtime DDL', async () => {
        const { POST } = await import('./route');
        const request = new NextRequest('http://localhost/api/visits', {
            method: 'POST',
            body: JSON.stringify({
                path: '/kontakt',
                fullPath: '/kontakt?utm_source=newsletter',
                queryString: '?utm_source=newsletter',
                pageTitle: 'Kontakt',
                eventType: 'page_view',
                visitorId: 'visitor-1',
                sessionId: 'session-1',
                landingPath: '/kontakt',
                referrerDomain: 'google.com',
                source: 'organic',
                utmSource: 'newsletter',
                utmMedium: 'email',
                utmCampaign: 'spring-launch',
            }),
            headers: {
                'Content-Type': 'application/json',
                'x-request-id': 'req-visits-1',
                'x-vercel-ip-country': 'PL',
                'x-vercel-ip-city': 'Szczecin',
            },
        });

        const response = await POST(request);
        const json = await response.json();
        const sqlStatements = queryMock.mock.calls
            .map(([statement]) => (typeof statement === 'string' ? statement : ''))
            .filter(Boolean);

        expect(response.status).toBe(200);
        expect(json).toEqual({ success: true, data: { tracked: true } });
        expect(queryMock).toHaveBeenCalledTimes(2);
        expect(sqlStatements[0]).toContain('INSERT INTO site_visits');
        expect(sqlStatements[1]).toContain('INSERT INTO site_visit_events');
        expect(sqlStatements.join('\n')).not.toMatch(
            /\b(?:CREATE|ALTER|DROP)\s+(?:TABLE|INDEX|TYPE|SCHEMA)\b/i
        );
        expect(invalidateDashboardContentMock).toHaveBeenCalledTimes(1);
    });
});