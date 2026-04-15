import { describe, expect, it } from 'vitest';
import { procedureCreateSchema } from '@/server/validators/procedures';

describe('procedureCreateSchema runtime workflow fields', () => {
    it('accepts extended workflow payload', () => {
        const parsed = procedureCreateSchema.parse({
            name: 'Workflow-enabled procedure',
            treatment: {
                locale: 'pl',
                objective: 'Improve pre-op handoff quality',
                scope: 'Consultation and surgery preparation phase',
                prerequisites: ['Signed consent'],
                workflow_inputs: [
                    {
                        id: 'input-1',
                        name: 'Consent form',
                        type: 'document',
                        required: true,
                        default: null,
                    },
                ],
                workflow_outputs: [
                    {
                        id: 'output-1',
                        name: 'Recovery checklist',
                        type: 'document',
                    },
                ],
                workflow_steps: [
                    {
                        id: 'step-1',
                        order: 0,
                        title: 'Initial review',
                    },
                ],
                workflow_roles: [{ id: 'role-1', name: 'Surgeon' }],
                workflow_responsibilities: [
                    { id: 'resp-1', roleId: 'role-1', summary: 'Approve readiness' },
                ],
                workflow_approvals: [{ id: 'approval-1', roleId: 'role-1', status: 'pending' }],
                workflow_dependencies: [
                    {
                        id: 'dep-1',
                        procedureId: 22,
                        relation: 'requires',
                        note: 'Requires diagnostics',
                    },
                ],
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
                        children: [],
                    },
                ],
                runtime_field_schema: { layout: 'multi-section' },
                runtime_field_values: { arrivalWindow: '08:00-09:00' },
                workflow_version: 2,
            },
        });

        expect(parsed.treatment?.objective).toBe('Improve pre-op handoff quality');
        expect(parsed.treatment?.workflow_steps?.[0]?.title).toBe('Initial review');
        expect(parsed.treatment?.workflow_version).toBe(2);
    });

    it('rejects invalid attachment URL', () => {
        expect(() =>
            procedureCreateSchema.parse({
                name: 'Invalid attachment',
                treatment: {
                    locale: 'pl',
                    workflow_attachments: [
                        {
                            id: 'att-1',
                            name: 'Unsafe URL',
                            url: 'not-a-url',
                            safe: true,
                        },
                    ],
                },
            })
        ).toThrowError();
    });
});
