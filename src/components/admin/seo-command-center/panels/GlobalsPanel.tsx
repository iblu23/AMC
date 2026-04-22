import { useEffect, useState } from 'react';
import { Loader2, Save } from 'lucide-react';

import { adminApi } from '@/services/adminApi';
import {
    createEmptyGlobalSeoConfig,
    normalizeGlobalSeoConfig,
    type GlobalSeoConfig,
} from '@/lib/globalSeoConfig';

import type { PanelProps } from './types';

export default function GlobalsPanel({
    canManage,
    globals,
    refreshAll,
    setStatusMessage,
    setErrorMessage,
}: PanelProps) {
    const [config, setConfig] = useState<GlobalSeoConfig>(() =>
        globals ? normalizeGlobalSeoConfig(globals.config) : createEmptyGlobalSeoConfig()
    );
    const [saving, setSaving] = useState(false);

    useEffect(() => {
        if (globals) setConfig(normalizeGlobalSeoConfig(globals.config));
    }, [globals]);

    const update = <K extends keyof GlobalSeoConfig>(key: K, value: GlobalSeoConfig[K]) => {
        setConfig((prev) => ({ ...prev, [key]: value }));
    };

    const handleSave = async () => {
        if (!canManage) return;
        setSaving(true);
        try {
            const res = await adminApi.updateGlobalSeoConfig(config);
            if (res.success) {
                setStatusMessage('Global SEO defaults saved');
                await refreshAll();
            } else {
                setErrorMessage(res.error ?? 'Failed to save global defaults');
            }
        } catch (err) {
            setErrorMessage(err instanceof Error ? err.message : 'Failed to save global defaults');
        } finally {
            setSaving(false);
        }
    };

    const inputClass =
        'w-full rounded-md border border-[#E2E6EA] bg-white px-3 py-2 text-sm focus:border-[#1D5394] focus:ring-1 focus:ring-[#1D5394]/40 focus:outline-none disabled:bg-[#F4F6F8]';

    return (
        <div className="space-y-6">
            <div className="rounded-lg border border-[#E2E6EA] bg-white p-4 space-y-4">
                <h3 className="text-sm font-semibold text-[#1D1F26]">Site-wide defaults</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <Field label="Title template" hint='e.g. "%s | Advanced Medical Clinic"'>
                        <input
                            type="text"
                            value={config.titleTemplate}
                            onChange={(e) => update('titleTemplate', e.target.value)}
                            disabled={!canManage}
                            className={inputClass}
                        />
                    </Field>
                    <Field label="Default Twitter card">
                        <select
                            value={config.defaultTwitterCard}
                            onChange={(e) => update('defaultTwitterCard', e.target.value)}
                            disabled={!canManage}
                            className={inputClass}
                        >
                            <option value="summary">summary</option>
                            <option value="summary_large_image">summary_large_image</option>
                        </select>
                    </Field>
                    <Field label="Default OG image URL">
                        <input
                            type="url"
                            value={config.defaultOgImageUrl}
                            onChange={(e) => update('defaultOgImageUrl', e.target.value)}
                            disabled={!canManage}
                            className={inputClass}
                            placeholder="https://…/og-default.jpg"
                        />
                    </Field>
                    <Field label="Twitter @handle">
                        <input
                            type="text"
                            value={config.twitterSite}
                            onChange={(e) => update('twitterSite', e.target.value)}
                            disabled={!canManage}
                            className={inputClass}
                            placeholder="@amcszczecin"
                        />
                    </Field>
                    <Field label="Default keywords">
                        <input
                            type="text"
                            value={config.defaultKeywords}
                            onChange={(e) => update('defaultKeywords', e.target.value)}
                            disabled={!canManage}
                            className={inputClass}
                        />
                    </Field>
                    <Field label="Default breadcrumbs">
                        <label className="flex items-center gap-2 text-sm">
                            <input
                                type="checkbox"
                                checked={config.defaultBreadcrumbsEnabled}
                                onChange={(e) =>
                                    update('defaultBreadcrumbsEnabled', e.target.checked)
                                }
                                disabled={!canManage}
                            />
                            Inject BreadcrumbList JSON-LD on every page
                        </label>
                    </Field>
                </div>
            </div>

            <div className="rounded-lg border border-[#E2E6EA] bg-white p-4 space-y-4">
                <h3 className="text-sm font-semibold text-[#1D1F26]">Webmaster verification</h3>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <Field label="Google Search Console">
                        <input
                            type="text"
                            value={config.googleSiteVerification}
                            onChange={(e) => update('googleSiteVerification', e.target.value)}
                            disabled={!canManage}
                            className={inputClass}
                        />
                    </Field>
                    <Field label="Bing Webmaster Tools">
                        <input
                            type="text"
                            value={config.bingSiteVerification}
                            onChange={(e) => update('bingSiteVerification', e.target.value)}
                            disabled={!canManage}
                            className={inputClass}
                        />
                    </Field>
                    <Field label="Yandex Webmaster">
                        <input
                            type="text"
                            value={config.yandexSiteVerification}
                            onChange={(e) => update('yandexSiteVerification', e.target.value)}
                            disabled={!canManage}
                            className={inputClass}
                        />
                    </Field>
                </div>
            </div>

            <div className="flex justify-end">
                <button
                    type="button"
                    onClick={() => void handleSave()}
                    disabled={!canManage || saving}
                    className="inline-flex items-center gap-1.5 rounded-md bg-[#1D5394] px-3 py-1.5 text-sm text-white hover:bg-[#174173] disabled:opacity-50"
                >
                    {saving ? (
                        <Loader2 className="w-4 h-4 animate-spin" aria-hidden />
                    ) : (
                        <Save className="w-4 h-4" aria-hidden />
                    )}
                    Save globals
                </button>
            </div>
        </div>
    );
}

function Field({
    label,
    hint,
    children,
}: {
    label: string;
    hint?: string;
    children: React.ReactNode;
}) {
    return (
        <label className="flex flex-col gap-1 text-sm">
            <span className="font-medium text-[#1D1F26]">{label}</span>
            {children}
            {hint ? <span className="text-xs text-[#5A6A7E]">{hint}</span> : null}
        </label>
    );
}
