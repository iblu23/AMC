'use client';

import { useEffect, useMemo, useRef, useState, type Dispatch, type SetStateAction } from 'react';
import { AlertTriangle, GripVertical, Plus, RefreshCw, Save, X } from 'lucide-react';
import { adminApi, type Procedure } from '@/services/adminApi';
import { useFocusTrap } from '@/hooks/useFocusTrap';
import { PROCEDURE_DESIGNER_THEME } from './procedureDesignerTokens';

type ProcedureMode = 'create' | 'update';

type DynamicFieldDefinition = {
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

type WorkflowStep = {
    id: string;
    order: number;
    title: string;
    description?: string;
    details?: string;
};

type WorkflowInput = {
    id: string;
    name: string;
    type: string;
    required: boolean;
    default?: string;
};

type WorkflowAttachment = {
    id: string;
    name: string;
    url: string;
    mimeType?: string;
    safe: boolean;
};

type ProcedureFormState = {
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
};

type SaveArgs = {
    mode: ProcedureMode;
    procedure: Procedure;
};

interface ProcedureDesignerModalProps {
    isOpen: boolean;
    procedureId?: number;
    closeOnBackdrop?: boolean;
    onClose: () => void;
    onOptimisticChange?: (args: SaveArgs) => () => void;
    onPersisted?: (procedure: Procedure) => void;
}

const defaultFieldSchema: DynamicFieldDefinition[] = [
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

const createTempId = () => `tmp-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

const normalizeTextList = (rows: string[]) =>
    rows.map((row) => row.trim()).filter((row) => row.length > 0);

const normalizeUrl = (value: string) => {
    try {
        const parsed = new URL(value);
        return parsed.toString();
    } catch {
        return '';
    }
};

const defaultFormState: ProcedureFormState = {
    title: '',
    objective: '',
    scope: '',
    prerequisites: [''],
    outputs: [''],
    steps: [{ id: createTempId(), order: 0, title: '', description: '', details: '' }],
    inputs: [{ id: createTempId(), name: '', type: 'text', required: false, default: '' }],
    rolesAndResponsibilities: [''],
    approvals: [''],
    dependencies: [''],
    attachments: [],
    runtimeFieldSchema: defaultFieldSchema,
    runtimeFieldValues: {},
};

function mapProcedureToForm(procedure: Procedure): ProcedureFormState {
    const treatment = procedure.treatment;

    return {
        title: procedure.name ?? '',
        objective: treatment?.objective ?? '',
        scope: treatment?.scope ?? '',
        prerequisites:
            treatment?.prerequisites && treatment.prerequisites.length > 0
                ? treatment.prerequisites
                : [''],
        outputs:
            treatment?.workflow_outputs && treatment.workflow_outputs.length > 0
                ? treatment.workflow_outputs.map((item) => item.name)
                : [''],
        steps:
            treatment?.workflow_steps && treatment.workflow_steps.length > 0
                ? [...treatment.workflow_steps]
                      .sort((a, b) => a.order - b.order)
                      .map((step) => ({
                          id: step.id,
                          order: step.order,
                          title: step.title,
                          description: step.description ?? undefined,
                          details: step.details ?? undefined,
                      }))
                : [{ id: createTempId(), order: 0, title: '', description: '', details: '' }],
        inputs:
            treatment?.workflow_inputs && treatment.workflow_inputs.length > 0
                ? treatment.workflow_inputs.map((item) => ({
                      id: item.id,
                      name: item.name,
                      type: item.type,
                      required: item.required,
                      default: String(item.default ?? ''),
                  }))
                : [{ id: createTempId(), name: '', type: 'text', required: false, default: '' }],
        rolesAndResponsibilities:
            treatment?.workflow_responsibilities && treatment.workflow_responsibilities.length > 0
                ? treatment.workflow_responsibilities.map((item) => item.summary)
                : [''],
        approvals:
            treatment?.workflow_approvals && treatment.workflow_approvals.length > 0
                ? treatment.workflow_approvals.map((item) => item.note ?? item.status)
                : [''],
        dependencies:
            treatment?.workflow_dependencies && treatment.workflow_dependencies.length > 0
                ? treatment.workflow_dependencies.map(
                      (item) => item.note ?? String(item.procedureId)
                  )
                : [''],
        attachments:
            treatment?.workflow_attachments?.map((item) => ({
                id: item.id,
                name: item.name,
                url: item.url,
                mimeType: item.mimeType ?? undefined,
                safe: item.safe,
            })) ?? [],
        runtimeFieldSchema:
            (treatment?.custom_field_definitions as DynamicFieldDefinition[] | undefined) ??
            defaultFieldSchema,
        runtimeFieldValues: treatment?.runtime_field_values ?? {},
    };
}

function renderDynamicField(
    definition: DynamicFieldDefinition,
    values: Record<string, unknown>,
    setValues: Dispatch<SetStateAction<Record<string, unknown>>>
) {
    if (definition.condition) {
        const currentValue = values[definition.condition.field];
        if (currentValue !== definition.condition.equals) {
            return null;
        }
    }

    if (definition.type === 'section' || definition.type === 'group') {
        return (
            <fieldset
                key={definition.id}
                className="rounded-xl border border-[#e0d6c8] bg-white/70 p-4"
            >
                <legend className="px-2 text-sm font-semibold text-[#2d3c52]">
                    {definition.label}
                </legend>
                <div className="mt-3 grid gap-3">
                    {definition.children?.map((child) =>
                        renderDynamicField(child, values, setValues)
                    )}
                </div>
            </fieldset>
        );
    }

    const value = values[definition.key];
    const label = (
        <label htmlFor={definition.id} className="text-sm font-medium text-[#2b3f58]">
            {definition.label}
            {definition.required ? ' *' : ''}
        </label>
    );

    if (definition.type === 'checkbox') {
        return (
            <div key={definition.id} className="flex items-center gap-2">
                <input
                    id={definition.id}
                    type="checkbox"
                    checked={Boolean(value)}
                    onChange={(event) =>
                        setValues((prev) => ({ ...prev, [definition.key]: event.target.checked }))
                    }
                    className="h-4 w-4 rounded border-[#bfcfe0] text-[#1d5394] focus:ring-[#1d5394]"
                />
                {label}
            </div>
        );
    }

    if (definition.type === 'textarea') {
        return (
            <div key={definition.id} className="grid gap-1.5">
                {label}
                <textarea
                    id={definition.id}
                    value={typeof value === 'string' ? value : ''}
                    onChange={(event) =>
                        setValues((prev) => ({ ...prev, [definition.key]: event.target.value }))
                    }
                    className={PROCEDURE_DESIGNER_THEME.textArea}
                    rows={3}
                />
            </div>
        );
    }

    if (definition.type === 'select') {
        return (
            <div key={definition.id} className="grid gap-1.5">
                {label}
                <select
                    id={definition.id}
                    value={typeof value === 'string' ? value : ''}
                    onChange={(event) =>
                        setValues((prev) => ({ ...prev, [definition.key]: event.target.value }))
                    }
                    className={PROCEDURE_DESIGNER_THEME.input}
                >
                    <option value="">Select</option>
                    {definition.options?.map((option) => (
                        <option key={option.value} value={option.value}>
                            {option.label}
                        </option>
                    ))}
                </select>
            </div>
        );
    }

    return (
        <div key={definition.id} className="grid gap-1.5">
            {label}
            <input
                id={definition.id}
                type={definition.type === 'number' ? 'number' : 'text'}
                value={typeof value === 'string' || typeof value === 'number' ? String(value) : ''}
                onChange={(event) =>
                    setValues((prev) => ({
                        ...prev,
                        [definition.key]:
                            definition.type === 'number'
                                ? Number(event.target.value)
                                : event.target.value,
                    }))
                }
                className={PROCEDURE_DESIGNER_THEME.input}
            />
            {definition.description ? (
                <p className="text-xs text-[#596f89]">{definition.description}</p>
            ) : null}
        </div>
    );
}

export default function ProcedureDesignerModal({
    isOpen,
    procedureId,
    closeOnBackdrop = true,
    onClose,
    onOptimisticChange,
    onPersisted,
}: ProcedureDesignerModalProps) {
    const modalRef = useRef<HTMLDivElement>(null);
    const headingRef = useRef<HTMLHeadingElement>(null);

    const [loading, setLoading] = useState(false);
    const [saving, setSaving] = useState(false);
    const [retrying, setRetrying] = useState(false);
    const [errorMessage, setErrorMessage] = useState<string | null>(null);
    const [form, setForm] = useState<ProcedureFormState>(defaultFormState);
    const [showAdvanced, setShowAdvanced] = useState(false);
    const [draggedStepId, setDraggedStepId] = useState<string | null>(null);

    const isEditMode = Boolean(procedureId);
    const mode: ProcedureMode = isEditMode ? 'update' : 'create';

    useFocusTrap(modalRef, isOpen);

    useEffect(() => {
        if (!isOpen) return;

        const originalOverflow = document.body.style.overflow;
        document.body.style.overflow = 'hidden';
        const previousActive = document.activeElement as HTMLElement | null;
        const focusTimer = window.setTimeout(() => {
            headingRef.current?.focus();
        }, 0);

        return () => {
            window.clearTimeout(focusTimer);
            document.body.style.overflow = originalOverflow;
            previousActive?.focus();
        };
    }, [isOpen]);

    useEffect(() => {
        if (!isOpen) return;

        const load = async () => {
            if (!procedureId) {
                setForm(defaultFormState);
                return;
            }

            setLoading(true);
            setErrorMessage(null);
            try {
                const response = await adminApi.getProcedure(procedureId);
                if (!response.success || !response.data) {
                    throw new Error(response.error || 'Failed to load procedure.');
                }
                setForm(mapProcedureToForm(response.data));
            } catch (error) {
                setErrorMessage(
                    error instanceof Error ? error.message : 'Failed to load procedure.'
                );
            } finally {
                setLoading(false);
            }
        };

        void load();
    }, [isOpen, procedureId]);

    useEffect(() => {
        const handler = (event: KeyboardEvent) => {
            if (!isOpen) return;
            if (event.key === 'Escape') {
                event.preventDefault();
                onClose();
            }
        };

        window.addEventListener('keydown', handler);
        return () => window.removeEventListener('keydown', handler);
    }, [isOpen, onClose]);

    const validationErrors = useMemo(() => {
        const errors: string[] = [];
        if (!form.title.trim()) {
            errors.push('Title is required.');
        }

        const invalidSteps = form.steps.filter((step) => !step.title.trim());
        if (invalidSteps.length > 0) {
            errors.push('Every workflow step needs a title.');
        }

        const invalidAttachments = form.attachments.filter(
            (item) => item.url && !normalizeUrl(item.url)
        );
        if (invalidAttachments.length > 0) {
            errors.push('Attachments must include a valid HTTPS URL.');
        }

        return errors;
    }, [form]);

    const reorderSteps = (sourceId: string, targetId: string) => {
        if (sourceId === targetId) return;

        setForm((prev) => {
            const next = [...prev.steps];
            const sourceIndex = next.findIndex((step) => step.id === sourceId);
            const targetIndex = next.findIndex((step) => step.id === targetId);
            if (sourceIndex < 0 || targetIndex < 0) return prev;

            const [moved] = next.splice(sourceIndex, 1);
            next.splice(targetIndex, 0, moved);
            return {
                ...prev,
                steps: next.map((step, index) => ({ ...step, order: index })),
            };
        });
    };

    const updateSimpleList = (
        key:
            | 'prerequisites'
            | 'outputs'
            | 'rolesAndResponsibilities'
            | 'approvals'
            | 'dependencies',
        index: number,
        value: string
    ) => {
        setForm((prev) => {
            const current = [...prev[key]];
            current[index] = value;
            return { ...prev, [key]: current };
        });
    };

    const addSimpleListRow = (
        key: 'prerequisites' | 'outputs' | 'rolesAndResponsibilities' | 'approvals' | 'dependencies'
    ) => {
        setForm((prev) => ({ ...prev, [key]: [...prev[key], ''] }));
    };

    const runSave = async (attempt = 1): Promise<void> => {
        const optimisticProcedure: Procedure = {
            id: procedureId ?? -Date.now(),
            name: form.title,
            slug: '',
            description: form.objective,
            duration_minutes: 60,
            price: 0,
            is_active: true,
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString(),
            treatment: {
                locale: 'pl',
                objective: form.objective,
                scope: form.scope,
                prerequisites: normalizeTextList(form.prerequisites),
                workflow_inputs: form.inputs
                    .filter((item) => item.name.trim())
                    .map((item) => ({
                        id: item.id,
                        name: item.name.trim(),
                        type: item.type.trim() || 'text',
                        required: item.required,
                        default: item.default?.trim() || null,
                    })),
                workflow_outputs: normalizeTextList(form.outputs).map((name, index) => ({
                    id: `output-${index}`,
                    name,
                    type: 'text',
                })),
                workflow_steps: form.steps.map((step, index) => ({
                    ...step,
                    order: index,
                })),
                workflow_roles: normalizeTextList(form.rolesAndResponsibilities).map(
                    (summary, index) => ({
                        id: `role-${index}`,
                        name: `Role ${index + 1}`,
                        responsibilities: [summary],
                    })
                ),
                workflow_responsibilities: normalizeTextList(form.rolesAndResponsibilities).map(
                    (summary, index) => ({
                        id: `resp-${index}`,
                        roleId: `role-${index}`,
                        summary,
                    })
                ),
                workflow_approvals: normalizeTextList(form.approvals).map((note, index) => ({
                    id: `approval-${index}`,
                    roleId: `role-${index}`,
                    status: 'pending',
                    note,
                })),
                workflow_dependencies: normalizeTextList(form.dependencies).map((note, index) => ({
                    id: `dependency-${index}`,
                    relation: 'related',
                    procedureId: 0,
                    note,
                })),
                workflow_attachments: form.attachments.map((item) => ({
                    ...item,
                    url: normalizeUrl(item.url),
                })),
                custom_field_definitions: form.runtimeFieldSchema,
                runtime_field_schema: { layout: 'multi-section' },
                runtime_field_values: form.runtimeFieldValues,
                workflow_version: 1,
            },
        };

        const rollback = onOptimisticChange?.({ mode, procedure: optimisticProcedure });

        try {
            const body = new FormData();
            body.append('name', form.title.trim());
            body.append('description', form.objective.trim());
            body.append('treatment', JSON.stringify(optimisticProcedure.treatment));

            const response = isEditMode
                ? await adminApi.updateProcedure(procedureId!, body)
                : await adminApi.createProcedure(body);

            if (!response.success || !response.data) {
                throw new Error(response.error || 'Failed to persist procedure.');
            }

            onPersisted?.(response.data);
            onClose();
        } catch (error) {
            rollback?.();

            if (attempt < 3) {
                setRetrying(true);
                await new Promise((resolve) => setTimeout(resolve, attempt * 400));
                setRetrying(false);
                return runSave(attempt + 1);
            }

            throw error;
        }
    };

    const handleSave = async () => {
        if (validationErrors.length > 0) {
            setErrorMessage(validationErrors[0]);
            return;
        }

        setSaving(true);
        setErrorMessage(null);
        try {
            await runSave();
        } catch (error) {
            setErrorMessage(error instanceof Error ? error.message : 'Save failed.');
        } finally {
            setSaving(false);
        }
    };

    if (!isOpen) return null;

    return (
        <div
            className="fixed inset-0 z-[70] flex items-center justify-center bg-[#13223c]/65 p-4"
            onMouseDown={(event) => {
                if (!closeOnBackdrop) return;
                if (event.target === event.currentTarget) onClose();
            }}
        >
            <div
                ref={modalRef}
                role="dialog"
                aria-modal="true"
                aria-labelledby="procedure-designer-modal-title"
                className={`relative flex max-h-[95vh] w-full max-w-6xl flex-col overflow-hidden rounded-3xl ${PROCEDURE_DESIGNER_THEME.shell}`}
            >
                <div className="flex items-center justify-between border-b border-[#d9c8b3] px-6 py-4">
                    <h2
                        id="procedure-designer-modal-title"
                        ref={headingRef}
                        tabIndex={-1}
                        className="text-lg font-semibold tracking-wide text-[#1f334f] focus:outline-none"
                    >
                        {isEditMode ? 'Update Procedure Blueprint' : 'Create Procedure Blueprint'}
                    </h2>
                    <button
                        type="button"
                        onClick={onClose}
                        className="rounded-xl border border-[#cfd8e5] bg-white p-2 text-[#2b3f58] transition-colors duration-200 ease-in-out hover:bg-[#edf3fa]"
                        aria-label="Close procedure modal"
                    >
                        <X size={18} />
                    </button>
                </div>

                <div className="grid flex-1 gap-4 overflow-y-auto p-5 lg:grid-cols-[1.5fr_1fr]">
                    <section className={`grid gap-4 p-4 ${PROCEDURE_DESIGNER_THEME.panel}`}>
                        {loading ? (
                            <p className="text-sm text-[#395676]">
                                Loading latest procedure data...
                            </p>
                        ) : (
                            <>
                                <div className="grid gap-2">
                                    <label
                                        htmlFor="procedure-title"
                                        className="text-sm font-medium text-[#2b3f58]"
                                    >
                                        Title *
                                    </label>
                                    <input
                                        id="procedure-title"
                                        value={form.title}
                                        onChange={(event) =>
                                            setForm((prev) => ({
                                                ...prev,
                                                title: event.target.value,
                                            }))
                                        }
                                        className={PROCEDURE_DESIGNER_THEME.input}
                                    />
                                </div>

                                <div className="grid gap-3 md:grid-cols-2">
                                    <div className="grid gap-1.5">
                                        <label className="text-sm font-medium text-[#2b3f58]">
                                            Objective
                                        </label>
                                        <textarea
                                            value={form.objective}
                                            onChange={(event) =>
                                                setForm((prev) => ({
                                                    ...prev,
                                                    objective: event.target.value,
                                                }))
                                            }
                                            rows={4}
                                            className={PROCEDURE_DESIGNER_THEME.textArea}
                                        />
                                    </div>
                                    <div className="grid gap-1.5">
                                        <label className="text-sm font-medium text-[#2b3f58]">
                                            Scope
                                        </label>
                                        <textarea
                                            value={form.scope}
                                            onChange={(event) =>
                                                setForm((prev) => ({
                                                    ...prev,
                                                    scope: event.target.value,
                                                }))
                                            }
                                            rows={4}
                                            className={PROCEDURE_DESIGNER_THEME.textArea}
                                        />
                                    </div>
                                </div>

                                <div className="grid gap-2">
                                    <div className="flex items-center justify-between">
                                        <h3 className="text-sm font-semibold text-[#27415f]">
                                            Workflow Steps
                                        </h3>
                                        <button
                                            type="button"
                                            onClick={() =>
                                                setForm((prev) => ({
                                                    ...prev,
                                                    steps: [
                                                        ...prev.steps,
                                                        {
                                                            id: createTempId(),
                                                            order: prev.steps.length,
                                                            title: '',
                                                            description: '',
                                                            details: '',
                                                        },
                                                    ],
                                                }))
                                            }
                                            className={PROCEDURE_DESIGNER_THEME.buttonGhost}
                                        >
                                            <Plus size={14} className="inline" /> Add Step
                                        </button>
                                    </div>
                                    <ul
                                        className="grid gap-2"
                                        aria-label="Procedure workflow steps"
                                    >
                                        {form.steps.map((step, index) => (
                                            <li
                                                key={step.id}
                                                draggable
                                                onDragStart={() => setDraggedStepId(step.id)}
                                                onDragOver={(event) => event.preventDefault()}
                                                onDrop={() => {
                                                    if (draggedStepId)
                                                        reorderSteps(draggedStepId, step.id);
                                                    setDraggedStepId(null);
                                                }}
                                                className="rounded-xl border border-[#d3deea] bg-white p-3"
                                            >
                                                <div className="mb-2 flex items-center gap-2">
                                                    <GripVertical
                                                        size={14}
                                                        className="text-[#6885a5]"
                                                        aria-hidden="true"
                                                    />
                                                    <span
                                                        className={PROCEDURE_DESIGNER_THEME.badge}
                                                    >
                                                        Step {index + 1}
                                                    </span>
                                                </div>
                                                <input
                                                    value={step.title}
                                                    onChange={(event) =>
                                                        setForm((prev) => ({
                                                            ...prev,
                                                            steps: prev.steps.map((candidate) =>
                                                                candidate.id === step.id
                                                                    ? {
                                                                          ...candidate,
                                                                          title: event.target.value,
                                                                      }
                                                                    : candidate
                                                            ),
                                                        }))
                                                    }
                                                    className={PROCEDURE_DESIGNER_THEME.input}
                                                    placeholder="Step title"
                                                    aria-label={`Step ${index + 1} title`}
                                                />
                                                <textarea
                                                    value={step.details ?? ''}
                                                    onChange={(event) =>
                                                        setForm((prev) => ({
                                                            ...prev,
                                                            steps: prev.steps.map((candidate) =>
                                                                candidate.id === step.id
                                                                    ? {
                                                                          ...candidate,
                                                                          details:
                                                                              event.target.value,
                                                                      }
                                                                    : candidate
                                                            ),
                                                        }))
                                                    }
                                                    rows={2}
                                                    className={`${PROCEDURE_DESIGNER_THEME.textArea} mt-2`}
                                                    placeholder="Detailed instructions"
                                                    aria-label={`Step ${index + 1} details`}
                                                />
                                            </li>
                                        ))}
                                    </ul>
                                </div>

                                <button
                                    type="button"
                                    onClick={() => setShowAdvanced((prev) => !prev)}
                                    className={PROCEDURE_DESIGNER_THEME.buttonGhost}
                                    aria-expanded={showAdvanced}
                                    aria-controls="procedure-advanced-section"
                                >
                                    {showAdvanced ? 'Hide Optional Fields' : 'Show Optional Fields'}
                                </button>

                                {showAdvanced ? (
                                    <div
                                        id="procedure-advanced-section"
                                        className="grid gap-4 rounded-2xl border border-[#d5dfeb] bg-[#f8fbff] p-4"
                                    >
                                        <div className="grid gap-2">
                                            <h4 className="text-sm font-semibold text-[#27415f]">
                                                Prerequisites
                                            </h4>
                                            {form.prerequisites.map((item, index) => (
                                                <input
                                                    key={`prerequisite-${index}`}
                                                    value={item}
                                                    onChange={(event) =>
                                                        updateSimpleList(
                                                            'prerequisites',
                                                            index,
                                                            event.target.value
                                                        )
                                                    }
                                                    className={PROCEDURE_DESIGNER_THEME.input}
                                                    placeholder="Prerequisite"
                                                />
                                            ))}
                                            <button
                                                type="button"
                                                onClick={() => addSimpleListRow('prerequisites')}
                                                className={PROCEDURE_DESIGNER_THEME.buttonGhost}
                                            >
                                                <Plus size={14} className="inline" /> Add
                                                prerequisite
                                            </button>
                                        </div>

                                        <div className="grid gap-2">
                                            <h4 className="text-sm font-semibold text-[#27415f]">
                                                Runtime Custom Fields
                                            </h4>
                                            <div className="grid gap-3">
                                                {form.runtimeFieldSchema.map((definition) =>
                                                    renderDynamicField(
                                                        definition,
                                                        form.runtimeFieldValues,
                                                        (updater) => {
                                                            setForm((prev) => ({
                                                                ...prev,
                                                                runtimeFieldValues:
                                                                    typeof updater === 'function'
                                                                        ? updater(
                                                                              prev.runtimeFieldValues
                                                                          )
                                                                        : updater,
                                                            }));
                                                        }
                                                    )
                                                )}
                                            </div>
                                        </div>
                                    </div>
                                ) : null}
                            </>
                        )}
                    </section>

                    <aside
                        className={`grid content-start gap-4 p-4 ${PROCEDURE_DESIGNER_THEME.panel}`}
                    >
                        <h3 className="text-sm font-semibold uppercase tracking-[0.08em] text-[#45617f]">
                            Live Preview
                        </h3>
                        <div className="rounded-xl border border-[#cdd9e6] bg-white p-4">
                            <h4 className="text-base font-semibold text-[#1f334f]">
                                {form.title || 'Untitled Procedure'}
                            </h4>
                            <p className="mt-2 text-sm text-[#4e6681]">
                                {form.objective || 'Objective will appear here.'}
                            </p>
                            <ol className="mt-3 list-decimal space-y-1 pl-5 text-sm text-[#3f5974]">
                                {form.steps.map((step) => (
                                    <li key={`preview-${step.id}`}>
                                        {step.title || 'Untitled step'}
                                    </li>
                                ))}
                            </ol>
                        </div>

                        {errorMessage ? (
                            <div
                                className="rounded-xl border border-[#e8b9b2] bg-[#fff2f0] p-3 text-sm text-[#8b2f26]"
                                role="alert"
                            >
                                <div className="flex items-center gap-2">
                                    <AlertTriangle size={16} />
                                    <span>{errorMessage}</span>
                                </div>
                            </div>
                        ) : null}

                        {retrying ? (
                            <p className="flex items-center gap-2 text-sm text-[#245c96]">
                                <RefreshCw size={14} className="animate-spin" /> Retrying transient
                                failure...
                            </p>
                        ) : null}

                        <div className="grid gap-2">
                            <button
                                type="button"
                                onClick={handleSave}
                                disabled={saving || loading}
                                className={PROCEDURE_DESIGNER_THEME.buttonPrimary}
                            >
                                <Save size={14} className="mr-1 inline" />
                                {saving
                                    ? 'Saving...'
                                    : isEditMode
                                      ? 'Save Changes'
                                      : 'Create Procedure'}
                            </button>
                            <button
                                type="button"
                                onClick={onClose}
                                className={PROCEDURE_DESIGNER_THEME.buttonGhost}
                            >
                                Cancel
                            </button>
                        </div>
                    </aside>
                </div>
            </div>
        </div>
    );
}
