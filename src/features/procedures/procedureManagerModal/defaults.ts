import type { DynamicFieldDefinition, ProcedureManagerViewModel, WorkflowInput, WorkflowStep } from './types';

export const createTempId = () => `tmp-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

export const defaultRuntimeFieldSchema: DynamicFieldDefinition[] = [
    {
        id: 'custom-section-main',
        key: 'custom.main',
        label: 'Custom Section',
        type: 'section',
        children: [
            {
                id: 'custom.review.window',
                key: 'reviewWindow',
                label: 'Review Window',
                type: 'text',
                description: 'Optional review timing shown only in admin workflow.',
            },
            {
                id: 'custom.requires-anaesthesia',
                key: 'requiresAnaesthesia',
                label: 'Requires Anaesthesia',
                type: 'checkbox',
            },
        ],
    },
];

const emptyStep = (): WorkflowStep => ({
    id: createTempId(),
    order: 0,
    title: '',
    description: '',
    details: '',
});

const emptyInput = (): WorkflowInput => ({
    id: createTempId(),
    name: '',
    type: 'text',
    required: false,
    default: '',
});

export const defaultProcedureManagerViewModel: ProcedureManagerViewModel = {
    title: '',
    objective: '',
    scope: '',
    prerequisites: [''],
    outputs: [''],
    steps: [emptyStep()],
    inputs: [emptyInput()],
    rolesAndResponsibilities: [''],
    approvals: [''],
    dependencies: [''],
    attachments: [],
    runtimeFieldSchema: defaultRuntimeFieldSchema,
    runtimeFieldValues: {},
    durationMinutes: 60,
    estimatedPrice: 0,
    priceText: '',
    editorialStatus: 'draft',
    isActive: true,
};
