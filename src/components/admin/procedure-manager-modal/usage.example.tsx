/**
 * Example: controlled Procedure Manager glass modal with local state.
 * Replace `onSave` with your API call; optional `onSyncDraft` mirrors drafts to localStorage or a store.
 */
'use client';

import { useState } from 'react';
import {
    defaultProcedureManagerViewModel,
    type ProcedureManagerViewModel,
} from '@/features/procedures/procedureManagerModal';
import { ProcedureManagerGlassModal } from '@/components/admin/procedure-manager-modal';

export function ProcedureManagerModalUsageExample() {
    const [open, setOpen] = useState(false);
    const [form, setForm] = useState<ProcedureManagerViewModel>(defaultProcedureManagerViewModel);
    const [loading] = useState(false);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState<string | null>(null);

    return (
        <>
            <button type="button" onClick={() => setOpen(true)}>
                Open procedure manager
            </button>

            <ProcedureManagerGlassModal
                isOpen={open}
                onClose={() => setOpen(false)}
                mode="create"
                loading={loading}
                saving={saving}
                errorMessage={error}
                form={form}
                onFormChange={setForm}
                validationErrors={[]}
                onSyncDraft={(draft) => {
                    try {
                        localStorage.setItem('procedure-manager-draft', JSON.stringify(draft));
                    } catch {
                        /* ignore quota */
                    }
                }}
                onSave={async () => {
                    setSaving(true);
                    setError(null);
                    try {
                        // await adminApi.createProcedure(body)
                        await new Promise((r) => setTimeout(r, 400));
                        setOpen(false);
                    } catch (e) {
                        setError(e instanceof Error ? e.message : 'Save failed');
                    } finally {
                        setSaving(false);
                    }
                }}
            />
        </>
    );
}
