import { useState, useEffect, useCallback } from 'react';

import { adminApi } from '@/services/adminApi';
import PageSeoEditor from '../editors/PageSeoEditor';
import type { PanelProps } from './types';

export default function AdvancedPanel({
    locale,
    canManage,
    setStatusMessage,
    setErrorMessage,
}: PanelProps) {
    const [defaultJson, setDefaultJson] = useState('');
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [valid, setValid] = useState<boolean | null>(null);

    const load = useCallback(async () => {
        setLoading(true);
        try {
            const res = await adminApi.getSchemaDefaults();
            if (res.success && res.data) {
                setDefaultJson(res.data.organizationSchemaJsonLd ?? '');
                setValid(res.data.valid);
            }
        } catch (err) {
            setErrorMessage(err instanceof Error ? err.message : 'Failed to load schema defaults');
        } finally {
            setLoading(false);
        }
    }, [setErrorMessage]);

    useEffect(() => {
        void load();
    }, [load]);

    const handleChange = (value: string) => {
        setDefaultJson(value);
        if (!value.trim()) {
            setValid(null);
            return;
        }
        try {
            JSON.parse(value);
            setValid(true);
        } catch {
            setValid(false);
        }
    };

    const handleSave = async () => {
        if (!canManage) return;
        if (defaultJson.trim() && valid === false) {
            setErrorMessage('Organization schema must be valid JSON');
            return;
        }
        setSaving(true);
        try {
            const res = await adminApi.updateSchemaDefaults({
                organizationSchemaJsonLd: defaultJson,
            });
            if (res.success) {
                setStatusMessage('Default Organization schema saved');
            } else {
                setErrorMessage(res.error ?? 'Failed to save schema defaults');
            }
        } catch (err) {
            setErrorMessage(err instanceof Error ? err.message : 'Failed to save schema defaults');
        } finally {
            setSaving(false);
        }
    };

    return (
        <div className="space-y-6">
            <div className="rounded-lg border border-[#E2E6EA] bg-white p-4 space-y-3">
                <div className="flex items-center justify-between gap-2">
                    <h3 className="text-sm font-semibold text-[#1D1F26]">
                        Global Organization / MedicalClinic JSON-LD
                    </h3>
                    <div className="text-xs">
                        {valid === true ? (
                            <span className="text-[#1D5A1D]">Valid JSON</span>
                        ) : valid === false ? (
                            <span className="text-[#A91F1F]">Invalid JSON</span>
                        ) : (
                            <span className="text-[#8FA0B4]">Empty</span>
                        )}
                    </div>
                </div>
                <p className="text-xs text-[#5A6A7E]">
                    Injected on every page as the organisation-level structured data. Leave blank
                    to use the built-in default <span className="font-mono">MedicalClinic</span>{' '}
                    schema.
                </p>
                <textarea
                    rows={14}
                    value={defaultJson}
                    onChange={(e) => handleChange(e.target.value)}
                    disabled={!canManage || loading}
                    className="w-full rounded-md border border-[#E2E6EA] bg-white px-3 py-2 font-mono text-xs focus:border-[#1D5394] focus:ring-1 focus:ring-[#1D5394]/40 focus:outline-none"
                    placeholder='{"@context":"https://schema.org","@type":"MedicalClinic",…}'
                />
                <div className="flex justify-end">
                    <button
                        type="button"
                        onClick={() => void handleSave()}
                        disabled={!canManage || saving || loading || valid === false}
                        className="rounded-md bg-[#1D5394] px-3 py-1.5 text-sm text-white hover:bg-[#174173] disabled:opacity-50"
                    >
                        {saving ? 'Saving…' : 'Save schema default'}
                    </button>
                </div>
            </div>

            <div>
                <h3 className="text-sm font-semibold text-[#1D1F26] mb-2">
                    Per-page Open Graph, Twitter & schema
                </h3>
                <PageSeoEditor
                    locale={locale}
                    canManage={canManage}
                    sections={['social', 'schema']}
                    onStatus={setStatusMessage}
                    onError={setErrorMessage}
                />
            </div>
        </div>
    );
}
