import { beforeEach, describe, expect, it, vi } from 'vitest';
import { NextRequest, NextResponse } from 'next/server';

const requireAdminRoleMock = vi.fn();
const checkRateLimitMock = vi.fn();
const getClientIpMock = vi.fn();
const queryMock = vi.fn();
const sendMailMock = vi.fn();
const loggerWarnMock = vi.fn();
const loggerErrorMock = vi.fn();

vi.mock('@/app/api/_lib/adminAuth', () => ({
    requireAdminRole: requireAdminRoleMock,
}));

vi.mock('@/server/utils/rateLimit', () => ({
    checkRateLimit: checkRateLimitMock,
    getClientIp: getClientIpMock,
}));

vi.mock('@/db/drizzle', () => ({
    query: queryMock,
}));

vi.mock('nodemailer', () => ({
    default: {
        createTransport: vi.fn(() => ({
            sendMail: sendMailMock,
        })),
    },
}));

vi.mock('@/lib/logger', () => ({
    log: {
        warn: loggerWarnMock,
        error: loggerErrorMock,
    },
}));

describe('medical travel dossier email route', () => {
    beforeEach(() => {
        vi.resetModules();
        vi.clearAllMocks();
        process.env.SMTP_HOST = 'smtp.example.com';
        process.env.SMTP_PORT = '587';
        process.env.SMTP_USER = 'mailer@example.com';
        process.env.SMTP_PASS = 'secret';
        process.env.SMTP_FROM = 'mailer@example.com';
        process.env.MEDICAL_TRAVEL_DOSSIER_EMAIL = 'ops@example.com';
        requireAdminRoleMock.mockResolvedValue({
            allowed: true,
            user: { id: 42, email: 'admin@example.com', role: 'admin' },
        });
        getClientIpMock.mockReturnValue('127.0.0.1');
        checkRateLimitMock.mockReturnValue({
            allowed: true,
            retryAfterSeconds: 60,
            remaining: 4,
        });
        queryMock.mockResolvedValue({ rows: [] });
        sendMailMock.mockResolvedValue({ messageId: 'msg-1' });
    });

    it('returns 401 when the requester is not authenticated', async () => {
        requireAdminRoleMock.mockResolvedValue({
            allowed: false,
            response: NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 }),
        });

        const { POST } = await import('./route');
        const request = new NextRequest('http://localhost/api/medical-travel/dossier/email', {
            method: 'POST',
            body: JSON.stringify({}),
            headers: { 'Content-Type': 'application/json' },
        });

        const response = await POST(request, undefined as never);
        expect(response.status).toBe(401);
        expect(sendMailMock).not.toHaveBeenCalled();
    });

    it('returns 429 when the endpoint is rate limited', async () => {
        checkRateLimitMock.mockReturnValue({
            allowed: false,
            retryAfterSeconds: 45,
            remaining: 0,
        });

        const { POST } = await import('./route');
        const request = new NextRequest('http://localhost/api/medical-travel/dossier/email', {
            method: 'POST',
            body: JSON.stringify({ dossier: buildDossierPayload() }),
            headers: { 'Content-Type': 'application/json', 'x-request-id': 'req-rate-limit' },
        });

        const response = await POST(request, undefined as never);
        const json = await response.json();

        expect(response.status).toBe(429);
        expect(json.success).toBe(false);
        expect(response.headers.get('Retry-After')).toBe('45');
        expect(sendMailMock).not.toHaveBeenCalled();
    });

    it('escapes user-controlled values in the HTML email body', async () => {
        const { POST } = await import('./route');
        const request = new NextRequest('http://localhost/api/medical-travel/dossier/email', {
            method: 'POST',
            body: JSON.stringify({
                dossier: buildDossierPayload({
                    medical: {
                        procedure: '<script>alert(1)</script>Rhinoplasty',
                        complexity: 'standard',
                        urgency: 'routine',
                    },
                    destination: {
                        clinic: '<img src=x onerror=alert(1)>Clinic',
                        city: 'Berlin',
                        country: 'DE',
                    },
                }),
            }),
            headers: { 'Content-Type': 'application/json', 'x-request-id': 'req-email' },
        });

        const response = await POST(request, undefined as never);
        const email = sendMailMock.mock.calls[0]?.[0] as { html: string; subject: string };

        expect(response.status).toBe(200);
        expect(email.subject).not.toContain('\n');
        expect(email.html).toContain('&lt;script&gt;alert(1)&lt;/script&gt;Rhinoplasty');
        expect(email.html).toContain('&lt;img src=x onerror=alert(1)&gt;Clinic');
        expect(email.html).not.toContain('<script>');
        expect(email.html).not.toContain('<img');
    });

    it('logs only safe error details when audit log persistence fails', async () => {
        queryMock.mockImplementation((sql: string) => {
            if (typeof sql === 'string' && sql.includes('INSERT INTO admin_audit_log')) {
                const error = Object.assign(
                    new Error('audit insert failed for mailer@example.com'),
                    {
                        code: 'DB_DOWN',
                        smtpPass: 'super-secret',
                    }
                );
                return Promise.reject(error);
            }
            return Promise.resolve({ rows: [] });
        });

        const { POST } = await import('./route');
        const request = new NextRequest('http://localhost/api/medical-travel/dossier/email', {
            method: 'POST',
            body: JSON.stringify({ dossier: buildDossierPayload() }),
            headers: { 'Content-Type': 'application/json', 'x-request-id': 'req-audit-fail' },
        });

        const response = await POST(request, undefined as never);

        expect(response.status).toBe(200);
        expect(loggerWarnMock).toHaveBeenCalledWith(
            'Failed to write admin audit log for dossier email',
            expect.objectContaining({
                route: '/api/medical-travel/dossier/email',
                requestId: 'req-audit-fail',
                errorName: 'Error',
                errorCode: 'DB_DOWN',
            })
        );

        const context = loggerWarnMock.mock.calls[0]?.[1] as Record<string, unknown>;
        expect(context).not.toHaveProperty('error');
        expect(context).not.toHaveProperty('smtpPass');
    });
});

function buildDossierPayload(overrides: Record<string, unknown> = {}) {
    return {
        generatedAt: '2026-03-07T12:00:00.000Z',
        medical: {
            procedure: 'Rhinoplasty',
            complexity: 'standard',
            urgency: 'routine',
            ...(overrides.medical as Record<string, unknown> | undefined),
        },
        destination: {
            clinic: 'Art Medical Center',
            city: 'Szczecin',
            country: 'Poland',
            ...(overrides.destination as Record<string, unknown> | undefined),
        },
        schedule: {
            arrival: '2026-04-10',
            departure: '2026-04-18',
            preOpDays: 1,
            postOpDays: 6,
            ...(overrides.schedule as Record<string, unknown> | undefined),
        },
        mobility: {
            destinationLocationCode: 'SZZ',
            ...(overrides.mobility as Record<string, unknown> | undefined),
        },
        costBreakdown: {
            medical: { amount: 1000, currency: 'EUR' },
            accommodation: { amount: 600, currency: 'EUR' },
            groundTransport: { amount: 120, currency: 'EUR' },
            visaFees: { amount: 0, currency: 'EUR' },
            insurance: { amount: 80, currency: 'EUR' },
            conciergeServices: { amount: 200, currency: 'EUR' },
            carbonOffset: { amount: 25, currency: 'EUR' },
            subtotal: { amount: 2824, currency: 'EUR' },
            taxesAndFees: { amount: 120, currency: 'EUR' },
            total: { amount: 2944, currency: 'EUR' },
            localCurrencyTotal: { amount: 12450, currency: 'PLN' },
            ...(overrides.costBreakdown as Record<string, unknown> | undefined),
        },
    };
}
