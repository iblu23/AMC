'use client';

import { useEffect, useMemo, useState } from 'react';
import { adminApi, type Procedure } from '@/services/adminApi';
import {
    defaultProcedureManagerViewModel,
    mapProcedureToViewModel,
    type ProcedureManagerViewModel,
} from '@/features/procedures/procedureManagerModal';
import { ProcedureManagerGlassModal } from '@/components/admin/procedure-manager-modal/ProcedureManagerGlassModal';

type ProcedureMode = 'create' | 'update';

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

const normalizeTextList = (rows: string[]) =>
    rows.map((row) => row.trim()).filter((row) => row.length > 0);

const normalizeUrl = (value: string) => {
    try {
        const parsed = new URL(value);
        if (parsed.protocol !== 'https:') return '';
        return parsed.toString();
    } catch {
        return '';
    }
};

export default function ProcedureDesignerModal({
    isOpen,
    procedureId,
    closeOnBackdrop = true,
    onClose,
    onOptimisticChange,
    onPersisted,
}: ProcedureDesignerModalProps) {
    const [loading, setLoading] = useState(false);
    const [saving, setSaving] = useState(false);
    const [retrying, setRetrying] = useState(false);
    const [errorMessage, setErrorMessage] = useState<string | null>(null);
    const [form, setForm] = useState<ProcedureManagerViewModel>(defaultProcedureManagerViewModel);

    const isEditMode = Boolean(procedureId);
    const mode: ProcedureMode = isEditMode ? 'update' : 'create';

    useEffect(() => {
        if (!isOpen) return;

        const load = async () => {
            if (!procedureId) {
                setForm(defaultProcedureManagerViewModel);
                return;
            }

            setLoading(true);
            setErrorMessage(null);
            try {
                const response = await adminApi.getProcedure(procedureId);
                if (!response.success || !response.data) {
                    throw new Error(response.error || 'Failed to load procedure.');
                }
                setForm(mapProcedureToViewModel(response.data));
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

    const runSave = async (attempt = 1): Promise<void> => {
        const optimisticProcedure: Procedure = {
            id: procedureId ?? -Date.now(),
            name: form.title,
            slug: '',
            description: form.objective,
            duration_minutes: form.durationMinutes,
            price: form.estimatedPrice,
            price_text: form.priceText || undefined,
            is_active: form.isActive,
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString(),
            treatment: {
                locale: 'pl',
                objective: form.objective,
                scope: form.scope,
                editorial_status: form.editorialStatus,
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
                    status: 'pending' as const,
                    note,
                })),
                workflow_dependencies: normalizeTextList(form.dependencies).map((note, index) => ({
                    id: `dependency-${index}`,
                    relation: 'related' as const,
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
            body.append('duration_minutes', String(form.durationMinutes));
            body.append('is_active', String(form.isActive));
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

    return (
        <ProcedureManagerGlassModal
            isOpen={isOpen}
            onClose={onClose}
            mode={mode}
            loading={loading}
            saving={saving}
            retrying={retrying}
            errorMessage={errorMessage}
            closeOnBackdrop={closeOnBackdrop}
            form={form}
            onFormChange={setForm}
            validationErrors={validationErrors}
            onSave={handleSave}
        />
    );
}
