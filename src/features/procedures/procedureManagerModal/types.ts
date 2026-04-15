/**
 * Canonical shapes for the Procedure Manager glass modal (admin blueprint editor).
 * Mirrors treatment workflow fields on {@link Procedure} / {@link ProcedureTreatment}.
 */

export type DynamicFieldDefinition = {
    id: string;
    key: string;
    label: string;
    type: 'text' | 'textarea' | 'number' | 'checkbox' | 'select' | 'section' | 'group';
    required?: boolean;
    description?: string;
    section?: string;
    condition?: {
        field: string;
        equals: string | number | boolean;
    } | null;
    options?: Array<{ label: string; value: string }>;
    children?: DynamicFieldDefinition[];
};

export type WorkflowStep = {
    id: string;
    order: number;
    title: string;
    description?: string;
    details?: string;
};

export type WorkflowInput = {
    id: string;
    name: string;
    type: string;
    required: boolean;
    default?: string;
};

export type WorkflowAttachment = {
    id: string;
    name: string;
    url: string;
    mimeType?: string;
    safe: boolean;
};

export type EditorialStatus =
    | 'draft'
    | 'in_review'
    | 'approved'
    | 'scheduled'
    | 'published'
    | 'archived';

/**
 * Full view model for the Procedure Manager modal (controlled component).
 */
export type ProcedureManagerViewModel = {
    title: string;
    objective: string;
    scope: string;
    prerequisites: string[];
    outputs: string[];
    steps: WorkflowStep[];
    inputs: WorkflowInput[];
    rolesAndResponsibilities: string[];
    approvals: string[];
    dependencies: string[];
    attachments: WorkflowAttachment[];
    runtimeFieldSchema: DynamicFieldDefinition[];
    runtimeFieldValues: Record<string, unknown>;
    /** Procedure.duration_minutes — surfaced in manager chrome */
    durationMinutes: number;
    /** Procedure.price — admin API strips from FormData; still stored in optimistic payload for UI parity */
    estimatedPrice: number;
    priceText: string;
    editorialStatus: EditorialStatus;
    isActive: boolean;
};

export const EDITORIAL_STATUS_OPTIONS: Array<{ label: string; value: EditorialStatus }> = [
    { label: 'Draft', value: 'draft' },
    { label: 'In review', value: 'in_review' },
    { label: 'Approved', value: 'approved' },
    { label: 'Scheduled', value: 'scheduled' },
    { label: 'Published', value: 'published' },
    { label: 'Archived', value: 'archived' },
];
