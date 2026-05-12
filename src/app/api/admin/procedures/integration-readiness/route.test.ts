import { afterEach, describe, expect, it, vi } from 'vitest';
import { NextRequest, NextResponse } from 'next/server';

const {
    requireAdminRoleMock,
    evaluateProcedureIntegrationMock,
    createIntegrationCorrelationIdMock,
    toProcedureSeoValidationInputMock,
    integrationReadinessRequestSchemaMock,
    logInfoMock,
} = vi.hoisted(() => ({
    requireAdminRoleMock: vi.fn(),
    evaluateProcedureIntegrationMock: vi.fn(),
    createIntegrationCorrelationIdMock: vi.fn(),
    toProcedureSeoValidationInputMock: vi.fn(),
    integrationReadinessRequestSchemaMock: {
        safeParse: vi.fn(),
    },
    logInfoMock: vi.fn(),
}));

vi.mock('@/app/api/_lib/adminAuth', () => ({
    requireAdminRole: requireAdminRoleMock,
}));

vi.mock('@/features/procedures/integration', () => ({
    createIntegrationCorrelationId: createIntegrationCorrelationIdMock,
    evaluateProcedureIntegration: evaluateProcedureIntegrationMock,
    integrationLogFields: vi.fn(() => ({})),
}));

vi.mock('@/features/procedures/integration/payloadSchemas', () => ({
    integrationReadinessRequestSchema: integrationReadinessRequestSchemaMock,
    toProcedureSeoValidationInput: toProcedureSeoValidationInputMock,
}));

vi.mock('@/lib/logger', () => ({
    log: {
        info: logInfoMock,
    },
}));

vi.mock('@/server/utils/validationResponses', () => ({
    validationErrorResponse: vi.fn(() =>
        NextResponse.json({ success: false, error: 'Invalid request body' }, { status: 400 })
    ),
    zodIssues: vi.fn(() => []),
}));

vi.mock('@/lib/withErrorHandling', () => ({
    withErrorHandling: <T extends (request: NextRequest) => Promise<NextResponse>>(handler: T) => handler,
}));

import { POST } from './route';

describe('POST /api/admin/procedures/integration-readiness', () => {
    afterEach(() => {
        vi.clearAllMocks();
    });

    it('returns auth response when admin role guard denies access', async () => {
        requireAdminRoleMock.mockResolvedValue({
            allowed: false,
            response: NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 }),
        });

        const request = new NextRequest('http://localhost/api/admin/procedures/integration-readiness', {
            method: 'POST',
            body: JSON.stringify({}),
        });

        const response = await POST(request);
        const payload = await response.json();

        expect(requireAdminRoleMock).toHaveBeenCalledWith(request);
        expect(response.status).toBe(401);
        expect(payload).toMatchObject({
            success: false,
            error: 'Unauthorized',
        });
        expect(evaluateProcedureIntegrationMock).not.toHaveBeenCalled();
    });

    it('evaluates readiness for authorized admin users', async () => {
        requireAdminRoleMock.mockResolvedValue({
            allowed: true,
            user: { id: 11, email: 'admin@example.com', role: 'admin' },
        });
        createIntegrationCorrelationIdMock.mockReturnValue('cid-123');
        integrationReadinessRequestSchemaMock.safeParse.mockReturnValue({
            success: true,
            data: {
                validation: { id: 'validation' },
                seoOverrideJustification: null,
                lastOrchestrationTopicFingerprint: null,
                currentTopicFingerprint: null,
            },
        });
        toProcedureSeoValidationInputMock.mockReturnValue({ normalized: true });
        evaluateProcedureIntegrationMock.mockReturnValue({
            correlationId: 'cid-123',
            readinessFingerprint: 'rfp-1',
            endToEndReady: true,
            modules: [{ module: 'seo', status: 'ready' }],
        });

        const request = new NextRequest('http://localhost/api/admin/procedures/integration-readiness', {
            method: 'POST',
            body: JSON.stringify({ validation: { id: 'validation' } }),
        });

        const response = await POST(request);
        const payload = await response.json();

        expect(response.status).toBe(200);
        expect(payload.success).toBe(true);
        expect(payload.data).toMatchObject({
            correlationId: 'cid-123',
            endToEndReady: true,
        });
        expect(logInfoMock).toHaveBeenCalledWith(
            'procedure.integration.readiness',
            expect.objectContaining({ actorId: 11 })
        );
    });
});
