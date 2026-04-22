import { useState } from 'react';
import { Loader2, RefreshCcw, Search, ShieldAlert, Trash2 } from 'lucide-react';

import { adminApi } from '@/services/adminApi';
import type { SeoBulkAction, SeoBulkActionResponse } from '@/services/adminApi/modules/seo';

import type { PanelProps } from './types';

export default function BulkActionsPanel({
    canManage,
    refreshAll,
    setStatusMessage,
    setErrorMessage,
}: PanelProps) {
    const [entity, setEntity] = useState<'procedures' | 'staff'>('procedures');
    const [find, setFind] = useState('');
    const [replace, setReplace] = useState('');
    const [scope, setScope] = useState<'titles' | 'descriptions'>('titles');
    const [dryRun, setDryRun] = useState(true);

    const [running, setRunning] = useState<string | null>(null);
    const [lastResult, setLastResult] = useState<SeoBulkActionResponse | null>(null);

    const run = async (payload: SeoBulkAction, label: string) => {
        if (!canManage) return;
        setRunning(label);
        setLastResult(null);
        setErrorMessage(null);
        try {
            const res = await adminApi.runSeoBulkAction(payload);
            if (res.success && res.data) {
                setLastResult(res.data);
                setStatusMessage(
                    `${label}: ${res.data.dryRun ? 'would affect' : 'affected'} ${
                        res.data.affectedCount ?? 0
                    } rows`
                );
                if (!res.data.dryRun) await refreshAll();
            } else {
                setErrorMessage(res.error ?? `${label} failed`);
            }
        } catch (err) {
            setErrorMessage(err instanceof Error ? err.message : `${label} failed`);
        } finally {
            setRunning(null);
        }
    };

    const inputClass =
        'w-full rounded-md border border-[#E2E6EA] bg-white px-3 py-2 text-sm focus:border-[#1D5394] focus:ring-1 focus:ring-[#1D5394]/40 focus:outline-none disabled:bg-[#F4F6F8]';

    return (
        <div className="space-y-6">
            <div className="rounded-lg border border-[#E2E6EA] bg-white p-4 space-y-4">
                <h3 className="text-sm font-semibold text-[#1D1F26] flex items-center gap-2">
                    <Search className="w-4 h-4" aria-hidden /> Find &amp; replace
                </h3>
                <p className="text-xs text-[#5A6A7E]">
                    Bulk-rewrite SEO titles or descriptions across procedures or staff. Use the
                    dry-run toggle to preview matches before committing.
                </p>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    <label className="flex flex-col gap-1 text-sm">
                        <span className="font-medium text-[#1D1F26]">Entity</span>
                        <select
                            value={entity}
                            onChange={(e) => setEntity(e.target.value as 'procedures' | 'staff')}
                            disabled={!canManage}
                            className={inputClass}
                        >
                            <option value="procedures">Procedures</option>
                            <option value="staff">Staff</option>
                        </select>
                    </label>
                    <label className="flex flex-col gap-1 text-sm">
                        <span className="font-medium text-[#1D1F26]">Target field</span>
                        <select
                            value={scope}
                            onChange={(e) => setScope(e.target.value as 'titles' | 'descriptions')}
                            disabled={!canManage}
                            className={inputClass}
                        >
                            <option value="titles">SEO titles</option>
                            <option value="descriptions">Meta descriptions</option>
                        </select>
                    </label>
                    <label className="flex flex-col gap-1 text-sm">
                        <span className="font-medium text-[#1D1F26]">Find</span>
                        <input
                            type="text"
                            value={find}
                            onChange={(e) => setFind(e.target.value)}
                            disabled={!canManage}
                            className={inputClass}
                        />
                    </label>
                    <label className="flex flex-col gap-1 text-sm">
                        <span className="font-medium text-[#1D1F26]">Replace with</span>
                        <input
                            type="text"
                            value={replace}
                            onChange={(e) => setReplace(e.target.value)}
                            disabled={!canManage}
                            className={inputClass}
                        />
                    </label>
                </div>
                <label className="flex items-center gap-2 text-sm">
                    <input
                        type="checkbox"
                        checked={dryRun}
                        onChange={(e) => setDryRun(e.target.checked)}
                        disabled={!canManage}
                    />
                    Dry-run (preview only, no writes)
                </label>
                <div className="flex justify-end">
                    <button
                        type="button"
                        onClick={() =>
                            void run(
                                scope === 'titles'
                                    ? { action: 'find_replace_titles', entity, find, replace, dryRun }
                                    : {
                                          action: 'find_replace_descriptions',
                                          entity,
                                          find,
                                          replace,
                                          dryRun,
                                      },
                                `Find & replace ${scope}`
                            )
                        }
                        disabled={!canManage || !find || running !== null}
                        className="inline-flex items-center gap-1.5 rounded-md bg-[#1D5394] px-3 py-1.5 text-sm text-white hover:bg-[#174173] disabled:opacity-50"
                    >
                        {running === `Find & replace ${scope}` ? (
                            <Loader2 className="w-4 h-4 animate-spin" aria-hidden />
                        ) : (
                            <Search className="w-4 h-4" aria-hidden />
                        )}
                        Run {scope === 'titles' ? 'titles' : 'descriptions'}
                    </button>
                </div>
            </div>

            <div className="rounded-lg border border-[#E2E6EA] bg-white p-4 space-y-4">
                <h3 className="text-sm font-semibold text-[#1D1F26] flex items-center gap-2">
                    <ShieldAlert className="w-4 h-4" aria-hidden /> Indexing
                </h3>
                <p className="text-xs text-[#5A6A7E]">
                    Mark every unpublished procedure / staff / news row as <span className="font-mono">noindex</span>{' '}
                    so crawlers don&apos;t see drafts. Safe to re-run.
                </p>
                <button
                    type="button"
                    onClick={() =>
                        void run(
                            { action: 'set_noindex_draft_pages' },
                            'Set noindex on drafts'
                        )
                    }
                    disabled={!canManage || running !== null}
                    className="inline-flex items-center gap-1.5 rounded-md border border-[#E2E6EA] bg-white px-3 py-1.5 text-sm hover:bg-[#F4F6F8] disabled:opacity-50"
                >
                    {running === 'Set noindex on drafts' ? (
                        <Loader2 className="w-4 h-4 animate-spin" aria-hidden />
                    ) : (
                        <ShieldAlert className="w-4 h-4" aria-hidden />
                    )}
                    Set noindex on drafts
                </button>
            </div>

            <div className="rounded-lg border border-[#E2E6EA] bg-white p-4 space-y-4">
                <h3 className="text-sm font-semibold text-[#1D1F26] flex items-center gap-2">
                    <RefreshCcw className="w-4 h-4" aria-hidden /> Caches
                </h3>
                <p className="text-xs text-[#5A6A7E]">
                    Force-revalidate every SEO-tagged cache (<span className="font-mono">page-seo</span>,{' '}
                    <span className="font-mono">global-seo</span>, <span className="font-mono">robots</span>). Useful
                    after a bulk rewrite or an incident.
                </p>
                <button
                    type="button"
                    onClick={() =>
                        void run({ action: 'revalidate_seo_caches' }, 'Revalidate SEO caches')
                    }
                    disabled={!canManage || running !== null}
                    className="inline-flex items-center gap-1.5 rounded-md border border-[#E2E6EA] bg-white px-3 py-1.5 text-sm hover:bg-[#F4F6F8] disabled:opacity-50"
                >
                    {running === 'Revalidate SEO caches' ? (
                        <Loader2 className="w-4 h-4 animate-spin" aria-hidden />
                    ) : (
                        <RefreshCcw className="w-4 h-4" aria-hidden />
                    )}
                    Revalidate SEO caches
                </button>
            </div>

            <div className="rounded-lg border border-[#F0C2C2] bg-[#FDF4F4] p-4 space-y-3">
                <h3 className="text-sm font-semibold text-[#7A1515] flex items-center gap-2">
                    <Trash2 className="w-4 h-4" aria-hidden /> Destructive
                </h3>
                <p className="text-xs text-[#7A1515]">
                    Remove <strong>every</strong> row from{' '}
                    <span className="font-mono">page_seo_overrides</span>. Hardcoded fallbacks in
                    each <span className="font-mono">page.tsx</span> will be used. This cannot be
                    undone.
                </p>
                <button
                    type="button"
                    onClick={() => {
                        if (
                            typeof window !== 'undefined' &&
                            !window.confirm('Clear ALL page SEO overrides? This cannot be undone.')
                        ) {
                            return;
                        }
                        void run(
                            { action: 'clear_all_overrides', confirm: true },
                            'Clear all overrides'
                        );
                    }}
                    disabled={!canManage || running !== null}
                    className="inline-flex items-center gap-1.5 rounded-md border border-[#A91F1F] bg-white px-3 py-1.5 text-sm text-[#7A1515] hover:bg-[#FDECEC] disabled:opacity-50"
                >
                    {running === 'Clear all overrides' ? (
                        <Loader2 className="w-4 h-4 animate-spin" aria-hidden />
                    ) : (
                        <Trash2 className="w-4 h-4" aria-hidden />
                    )}
                    Clear all overrides
                </button>
            </div>

            {lastResult ? (
                <div className="rounded-lg border border-[#E2E6EA] bg-white p-4 text-sm text-[#5A6A7E]">
                    <div className="font-semibold text-[#1D1F26] mb-1">Last result</div>
                    <pre className="text-xs font-mono whitespace-pre-wrap">
                        {JSON.stringify(lastResult, null, 2)}
                    </pre>
                </div>
            ) : null}
        </div>
    );
}
