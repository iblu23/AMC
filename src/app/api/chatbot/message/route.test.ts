import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { NextRequest } from 'next/server';

const { queryMock, selectMock, checkRateLimitMock, getClientIpMock, logErrorMock } = vi.hoisted(
    () => ({
        queryMock: vi.fn(),
        selectMock: vi.fn(),
        checkRateLimitMock: vi.fn(),
        getClientIpMock: vi.fn(),
        logErrorMock: vi.fn(),
    })
);

vi.mock('@/db/drizzle', () => ({
    db: {
        select: selectMock,
    },
    query: queryMock,
    success: <T>(data: T, meta?: Record<string, unknown>) =>
        Response.json({ success: true, data, ...meta }),
    error: (message: string, status = 400) =>
        Response.json({ success: false, error: message }, { status }),
}));

vi.mock('@/server/utils/rateLimit', () => ({
    checkRateLimit: checkRateLimitMock,
    getClientIp: getClientIpMock,
}));

vi.mock('@/lib/logger', () => ({
    log: {
        info: vi.fn(),
        warn: vi.fn(),
        error: logErrorMock,
        debug: vi.fn(),
    },
}));

import { POST } from './route';

describe('POST /api/chatbot/message', () => {
    beforeEach(() => {
        vi.clearAllMocks();

        getClientIpMock.mockReturnValue('127.0.0.1');
        checkRateLimitMock.mockReturnValue({
            allowed: true,
            retryAfterSeconds: 60,
            remaining: 44,
        });
        selectMock
            .mockImplementationOnce(() => ({
                from: () => ({
                    where: () => ({
                        limit: () =>
                            Promise.resolve([
                                {
                                    setting_value: JSON.stringify({
                                        enabled: true,
                                        model: 'Qwen/Qwen2.5-72B-Instruct',
                                        temperature: 0.2,
                                        maxTokens: 1024,
                                        huggingfaceApiKeys: ['hf_test_key'],
                                    }),
                                },
                            ]),
                    }),
                }),
            }))
            .mockImplementation(() => ({
                from: () => ({
                    where: () => Promise.resolve([]),
                }),
            }));

        queryMock.mockImplementation((sql: string) => {
            if (sql.includes("setting_key = 'chatbot_config'")) {
                return Promise.resolve({
                    rows: [
                        {
                            setting_value: JSON.stringify({
                                enabled: true,
                                model: 'Qwen/Qwen2.5-72B-Instruct',
                                temperature: 0.2,
                                maxTokens: 1024,
                                huggingfaceApiKeys: ['hf_test_key'],
                            }),
                        },
                    ],
                });
            }

            return Promise.resolve({ rows: [] });
        });

        vi.stubGlobal(
            'fetch',
            vi.fn().mockResolvedValue({
                ok: true,
                json: async () => ({
                    choices: [
                        {
                            message: {
                                content:
                                    '<p onclick="alert(1)">Hello</p><script>alert(1)</script><a href="javascript:alert(1)">click</a>',
                            },
                        },
                    ],
                }),
            })
        );
    });

    afterEach(() => {
        vi.unstubAllGlobals();
    });

    it('returns validation error with CSP headers when payload is invalid', async () => {
        const request = new NextRequest('http://localhost/api/chatbot/message', {
            method: 'POST',
            headers: {
                'content-type': 'application/json',
            },
            body: JSON.stringify({}),
        });

        const response = await POST(request);
        const payload = await response.json();

        expect(response.status).toBe(400);
        expect(payload).toMatchObject({
            success: false,
            error: 'Invalid chatbot request payload',
        });
        expect(response.headers.get('Content-Security-Policy')).toContain("default-src 'none'");
        expect(response.headers.get('X-Frame-Options')).toBe('DENY');
    });

    it('sanitizes chatbot reply and includes output encodings with CSP headers', async () => {
        const request = new NextRequest('http://localhost/api/chatbot/message', {
            method: 'POST',
            headers: {
                'content-type': 'application/json',
            },
            body: JSON.stringify({
                message: 'Please help me with clinic information',
            }),
        });

        const response = await POST(request);
        const payload = await response.json();

        expect(response.status).toBe(200);
        expect(payload.success).toBe(true);
        expect(payload.data.reply).not.toContain('<script');
        expect(payload.data.reply).not.toContain('onclick=');
        expect(payload.data.reply).toContain('href="#"');
        expect(payload.data.encodedReply.html).toContain('&lt;p');
        expect(payload.data.encodedReply.javascript).toContain('\\"');
        expect(response.headers.get('Content-Security-Policy')).toContain("script-src 'none'");
        expect(response.headers.get('X-Content-Type-Options')).toBe('nosniff');
    });
});
