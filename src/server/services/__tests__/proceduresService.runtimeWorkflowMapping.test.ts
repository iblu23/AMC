import { afterEach, describe, expect, it, vi } from 'vitest';

const {
    findProcedureBySlugMock,
    createProcedureMock,
    findProcedureByIdMock,
    upsertProcedureTreatmentMock,
} = vi.hoisted(() => ({
    findProcedureBySlugMock: vi.fn(),
    createProcedureMock: vi.fn(),
    findProcedureByIdMock: vi.fn(),
    upsertProcedureTreatmentMock: vi.fn(),
}));

vi.mock('@/server/repositories/procedures.repository', async () => {
    const actual = await vi.importActual<
        typeof import('@/server/repositories/procedures.repository')
    >('@/server/repositories/procedures.repository');

    return {
        ...actual,
        findProcedureBySlug: findProcedureBySlugMock,
        createProcedure: createProcedureMock,
        findProcedureById: findProcedureByIdMock,
        upsertProcedureTreatment: upsertProcedureTreatmentMock,
    };
});

vi.mock('@/server/repositories/priceCatalog.repository', async () => {
    const actual = await vi.importActual<
        typeof import('@/server/repositories/priceCatalog.repository')
    >('@/server/repositories/priceCatalog.repository');

    return {
        ...actual,
        upsertPriceManagerCategoryOption: vi.fn(),
        upsertPriceManagerProcedureNameOption: vi.fn(),
    };
});

vi.mock('@/server/services/triangleSyncService', async () => ({
    resolveCategoryId: vi.fn().mockResolvedValue(null),
    syncProcedureToTriangle: vi.fn().mockResolvedValue(undefined),
}));

import { createProcedureInService } from '@/server/services/proceduresService';

describe('createProcedureInService runtime workflow mapping', () => {
    afterEach(() => {
        vi.clearAllMocks();
    });

    it('maps workflow extension fields into treatment upsert payload', async () => {
        findProcedureBySlugMock.mockResolvedValue(null);
        createProcedureMock.mockResolvedValue(991);
        findProcedureByIdMock.mockResolvedValue({
            id: 991,
            name: 'Runtime Procedure',
            slug: 'runtime-procedure',
        });

        await createProcedureInService(
            {
                name: 'Runtime Procedure',
                treatment: {
                    locale: 'pl',
                    objective: 'Objective text',
                    scope: 'Scope text',
                    prerequisites: ['Signed consent'],
                    workflow_inputs: [
                        { id: 'input-1', name: 'Consent', type: 'checkbox', required: true },
                    ],
                    workflow_outputs: [{ id: 'out-1', name: 'Summary', type: 'document' }],
                    workflow_steps: [{ id: 'step-1', order: 0, title: 'Review' }],
                    workflow_roles: [{ id: 'role-1', name: 'Surgeon' }],
                    workflow_responsibilities: [
                        { id: 'resp-1', roleId: 'role-1', summary: 'Approve eligibility' },
                    ],
                    workflow_approvals: [{ id: 'approval-1', roleId: 'role-1', status: 'pending' }],
                    workflow_dependencies: [{ id: 'dep-1', procedureId: 12, relation: 'requires' }],
                    workflow_attachments: [
                        {
                            id: 'att-1',
                            name: 'Checklist',
                            url: 'https://example.com/checklist.pdf',
                            safe: true,
                        },
                    ],
                    custom_field_definitions: [
                        {
                            id: 'cf-1',
                            key: 'arrivalWindow',
                            label: 'Arrival Window',
                            type: 'text',
                        },
                    ],
                    runtime_field_schema: { layout: 'multi-section' },
                    runtime_field_values: { arrivalWindow: '08:00-09:00' },
                    workflow_version: 3,
                },
            },
            null
        );

        expect(upsertProcedureTreatmentMock).toHaveBeenCalledWith(
            expect.objectContaining({
                objective: 'Objective text',
                scope: 'Scope text',
                prerequisites: ['Signed consent'],
                workflowInputs: expect.any(Array),
                workflowOutputs: expect.any(Array),
                workflowSteps: expect.any(Array),
                workflowRoles: expect.any(Array),
                workflowResponsibilities: expect.any(Array),
                workflowApprovals: expect.any(Array),
                workflowDependencies: expect.any(Array),
                workflowAttachments: expect.any(Array),
                customFieldDefinitions: expect.any(Array),
                runtimeFieldSchema: { layout: 'multi-section' },
                runtimeFieldValues: { arrivalWindow: '08:00-09:00' },
                workflowVersion: 3,
            })
        );
    });
});
