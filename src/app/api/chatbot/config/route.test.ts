import { beforeEach, describe, expect, it, vi } from 'vitest';
import { NextRequest } from 'next/server';

const {
    jwtVerifyMock,
    getJwtSecretMock,
    getChatbotConfigMock,
    resolveHuggingFaceModelMock,
    invalidateChatbotConfigCacheMock,
    selectLimitMock,
    updateWhereMock,
    insertValuesMock,
    logErrorMock,
    logWarnMock,
} = vi.hoisted(() => ({
    jwtVerifyMock: vi.fn(),
    getJwtSecretMock: vi.fn(),
    getChatbotConfigMock: vi.fn(),
    resolveHuggingFaceModelMock: vi.fn(),
    invalidateChatbotConfigCacheMock: vi.fn(),
    selectLimitMock: vi.fn(),
    updateWhereMock: vi.fn(),
    insertValuesMock: vi.fn(),
    logErrorMock: vi.fn(),
    logWarnMock: vi.fn(),
}));

vi.mock('jsonwebtoken', () => ({
    default: {
        verify: jwtVerifyMock,
    },
}));

vi.mock('@/server/security/jwtSecret', () => ({
    getJwtSecret: getJwtSecretMock,
}));

vi.mock('@/server/services/chatbot', () => ({
    getChatbotConfig: getChatbotConfigMock,
}));

vi.mock('@/ai/huggingface', () => ({
    resolveHuggingFaceModel: resolveHuggingFaceModelMock,
}));

vi.mock('@/lib/cache/invalidation', () => ({
    invalidateChatbotConfigCache: invalidateChatbotConfigCacheMock,
}));

vi.mock('@/lib/logger', () => ({
    log: {
        info: vi.fn(),
        debug: vi.fn(),
        warn: logWarnMock,
        error: logErrorMock,
    },
}));

vi.mock('@/lib/withErrorHandling', () => ({
    withErrorHandling: (handler: unknown) => handler,
}));

vi.mock('@/app/api/_lib/methodNotAllowed', () => ({
    methodNotAllowed: () => () =>
        Response.json({ success: false, error: 'Method not allowed' }, { status: 405 }),
}));

vi.mock('@/db/schema', () => ({
    siteSettings: {
        id: 'id',
        key: 'key',
        value: 'value',
    },
}));

vi.mock('drizzle-orm', () => ({
    eq: vi.fn(() => ({})),
}));

vi.mock('@/db/drizzle', () => {
    const selectWhereMock = vi.fn(() => ({ limit: selectLimitMock }));
    const selectFromMock = vi.fn(() => ({ where: selectWhereMock }));
    const selectMock = vi.fn(() => ({ from: selectFromMock }));

    const updateSetMock = vi.fn(() => ({ where: updateWhereMock }));
    const updateMock = vi.fn(() => ({ set: updateSetMock }));

    const insertMock = vi.fn(() => ({ values: insertValuesMock }));

    return {
        db: {
            select: selectMock,
            update: updateMock,
            insert: insertMock,
        },
        success: <T>(data: T, meta?: Record<string, unknown>) =>
            Response.json({ success: true, data, ...meta }),
        error: (message: string, status = 400) =>
            Response.json({ success: false, error: message }, { status }),
    };
});

import { PUT } from './route';

describe('PUT /api/chatbot/config', () => {
    beforeEach(() => {
        vi.clearAllMocks();

        getJwtSecretMock.mockReturnValue('test-secret');
        jwtVerifyMock.mockReturnValue({ id: 1, email: 'admin@amc.test', role: 'admin' });

        getChatbotConfigMock.mockResolvedValue({
            enabled: true,
            provider: 'huggingface',
            model: 'Qwen/Qwen2.5-72B-Instruct',
            systemPrompt: 'existing system prompt',
            assistantSystemPrompt: 'existing assistant prompt',
            maxTokens: 400,
            temperature: 0.6,
            welcomeMessage: 'existing welcome',
            huggingfaceApiKey: 'hf_existing_key_1234',
            huggingfaceApiKeys: ['hf_existing_key_1234'],
        });

        resolveHuggingFaceModelMock.mockImplementation((model: unknown) =>
            String(model || 'Qwen/Qwen2.5-72B-Instruct')
        );

        selectLimitMock.mockResolvedValue([{ id: 1 }]);
        updateWhereMock.mockResolvedValue(undefined);
        insertValuesMock.mockResolvedValue(undefined);

        invalidateChatbotConfigCacheMock.mockReturnValue(undefined);
    });

    it('preserves maxTokens=0 and returns success', async () => {
        const request = new NextRequest('http://localhost/api/chatbot/config', {
            method: 'PUT',
            headers: {
                authorization: 'Bearer test-token',
                'content-type': 'application/json',
            },
            body: JSON.stringify({
                enabled: true,
                model: 'Qwen/Qwen2.5-72B-Instruct',
                systemPrompt: 'updated system prompt',
                assistantSystemPrompt: 'updated assistant prompt',
                maxTokens: 0,
                temperature: 0.5,
                welcomeMessage: 'welcome',
            }),
        });

        const response = await PUT(request);
        const payload = await response.json();

        expect(response.status).toBe(200);
        expect(payload.success).toBe(true);
        expect(payload.data.maxTokens).toBe(0);
    });

    it('returns success even when cache invalidation fails after DB write', async () => {
        invalidateChatbotConfigCacheMock.mockImplementation(() => {
            throw new Error('cache backend unavailable');
        });

        const request = new NextRequest('http://localhost/api/chatbot/config', {
            method: 'PUT',
            headers: {
                authorization: 'Bearer test-token',
                'content-type': 'application/json',
            },
            body: JSON.stringify({
                enabled: true,
                model: 'Qwen/Qwen2.5-72B-Instruct',
                systemPrompt: 'updated system prompt',
                assistantSystemPrompt: 'updated assistant prompt',
                maxTokens: 200,
                temperature: 0.6,
                welcomeMessage: 'welcome',
            }),
        });

        const response = await PUT(request);
        const payload = await response.json();

        expect(response.status).toBe(200);
        expect(payload.success).toBe(true);
        expect(logWarnMock).toHaveBeenCalledTimes(1);
        expect(logErrorMock).not.toHaveBeenCalled();
    });

    it('returns 503 when the database circuit breaker is open', async () => {
        const circuitError = new Error(
            'Database circuit breaker is open — service temporarily unavailable'
        );
        circuitError.name = 'DatabaseCircuitOpenError';
        selectLimitMock.mockRejectedValue(circuitError);

        const request = new NextRequest('http://localhost/api/chatbot/config', {
            method: 'PUT',
            headers: {
                authorization: 'Bearer test-token',
                'content-type': 'application/json',
            },
            body: JSON.stringify({
                enabled: true,
                model: 'Qwen/Qwen2.5-72B-Instruct',
                maxTokens: 200,
            }),
        });

        const response = await PUT(request);
        const payload = await response.json();

        expect(response.status).toBe(503);
        expect(payload.success).toBe(false);
        expect(payload.error).toBe('Service temporarily unavailable');
        expect(logErrorMock).not.toHaveBeenCalled();
        expect(logWarnMock).toHaveBeenCalledWith(
            expect.stringContaining('circuit breaker'),
            expect.objectContaining({ route: '/api/chatbot/config' })
        );
    });

    it('logs error.message and cause on generic db failure', async () => {
        const dbError = new Error('connection refused') as Error & { cause?: unknown };
        dbError.cause = new Error('ECONNREFUSED 127.0.0.1:5432');
        selectLimitMock.mockRejectedValue(dbError);

        const request = new NextRequest('http://localhost/api/chatbot/config', {
            method: 'PUT',
            headers: {
                authorization: 'Bearer test-token',
                'content-type': 'application/json',
            },
            body: JSON.stringify({ enabled: false }),
        });

        const response = await PUT(request);
        const payload = await response.json();

        expect(response.status).toBe(500);
        expect(payload.error).toBe('Failed to update chatbot configuration');
        expect(logErrorMock).toHaveBeenCalledWith(
            'Error updating chatbot config',
            expect.objectContaining({
                error: 'connection refused',
                cause: expect.stringContaining('ECONNREFUSED'),
            })
        );
    });
});
