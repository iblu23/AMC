import { useCallback, useEffect, useState } from 'react';
import {
    Loader2,
    RefreshCcw,
    Search,
    ShieldAlert,
    Trash2,
    FileJson,
    Download,
    Save,
    CheckCircle2,
    XCircle,
    Clock,
    AlertTriangle,
    RotateCcw,
    History,
    CheckCheck,
    Globe,
} from 'lucide-react';

import { adminApi } from '@/services/adminApi';
import type {
    SeoBulkAction,
    SeoBulkActionResponse,
    BulkPreviewRow,
    BulkChangelogRow,
    BulkPreset,
    BulkApprovalRow,
} from '@/services/adminApi/modules/seo';

import type { PanelProps } from './types';

export default function BulkActionsPanel({
    canManage,
    refreshAll,
    setStatusMessage,
    setErrorMessage,
}: PanelProps) {
    // Find & Replace state
    const [entity, setEntity] = useState<'procedures' | 'staff' | 'news' | 'patient_content'>('procedures');
    const [find, setFind] = useState('');
    const [replace, setReplace] = useState('');
    const [scope, setScope] = useState<'titles' | 'descriptions'>('titles');
    const [dryRun, setDryRun] = useState(true);
    const [useRegex, setUseRegex] = useState(false);
    const [previewRows, setPreviewRows] = useState<BulkPreviewRow[]>([]);
    const [previewCount, setPreviewCount] = useState<number | null>(null);

    const [running, setRunning] = useState<string | null>(null);
    const [lastResult, setLastResult] = useState<SeoBulkActionResponse | null>(null);

    // Presets state
    const [presets, setPresets] = useState<BulkPreset[]>([]);
    const [presetName, setPresetName] = useState('');
    const [loadingPresets, setLoadingPresets] = useState(false);

    // Changelog state
    const [changelog, setChangelog] = useState<BulkChangelogRow[]>([]);
    const [changelogOffset, setChangelogOffset] = useState(0);
    const [loadingChangelog, setLoadingChangelog] = useState(false);

    // Approvals state
    const [approvals, setApprovals] = useState<BulkApprovalRow[]>([]);
    const [loadingApprovals, setLoadingApprovals] = useState(false);
    const [reviewNote, setReviewNote] = useState('');

    // Cache revalidation state
    const [revalidateTemplate, setRevalidateTemplate] = useState<string>('');
    const [customTags, setCustomTags] = useState('');
    const [customPaths, setCustomPaths] = useState('');

    // Hreflang state
    const [hreflangEntity, setHreflangEntity] = useState<'procedures' | 'staff' | 'news'>('procedures');

    // Load presets and changelog on mount
    useEffect(() => {
        void loadPresets();
        void loadChangelog();
        void loadApprovals();
    }, []);

    const loadPresets = useCallback(async () => {
        setLoadingPresets(true);
        try {
            const res = await adminApi.getBulkPresets();
            if (res.success && res.data) setPresets(res.data.presets);
        } catch {
            /* ignore */
        } finally {
            setLoadingPresets(false);
        }
    }, []);

    const loadChangelog = useCallback(async () => {
        setLoadingChangelog(true);
        try {
            const res = await adminApi.getBulkChangelog(changelogOffset);
            if (res.success && res.data) {
                setChangelog(res.data.rows);
            }
        } catch {
            /* ignore */
        } finally {
            setLoadingChangelog(false);
        }
    }, [changelogOffset]);

    const loadApprovals = useCallback(async () => {
        setLoadingApprovals(true);
        try {
            const res = await adminApi.getBulkApprovals('pending');
            if (res.success && res.data) setApprovals(res.data.approvals);
        } catch {
            /* ignore */
        } finally {
            setLoadingApprovals(false);
        }
    }, []);

    const run = async (payload: SeoBulkAction, label: string) => {
        if (!canManage) return;
        setRunning(label);
        setLastResult(null);
        setErrorMessage(null);
        try {
            const res = await adminApi.runSeoBulkAction(payload);
            if (res.success && res.data) {
                setLastResult(res.data);
                if (res.data.requiresApproval) {
                    setStatusMessage(`${label} requires approval (>${res.data.affectedCount} rows). Request #${res.data.approvalId} created.`);
                    void loadApprovals();
                } else {
                    setStatusMessage(
                        `${label}: ${res.data.dryRun ? 'would affect' : 'affected'} ${res.data.affectedCount ?? 0} rows`
                    );
                }
                if (!res.data.dryRun && !res.data.requiresApproval) await refreshAll();
                if (!res.data.dryRun) void loadChangelog();
            } else {
                setErrorMessage(res.error ?? `${label} failed`);
            }
        } catch (err) {
            setErrorMessage(err instanceof Error ? err.message : `${label} failed`);
        } finally {
            setRunning(null);
        }
    };

    const previewFindReplace = async () => {
        if (!find) return;
        setRunning('Preview');
        setErrorMessage(null);
        setPreviewRows([]);
        setPreviewCount(null);
        try {
            const payload: SeoBulkAction =
                scope === 'titles'
                    ? { action: 'find_replace_titles', entity, find, replace, useRegex, dryRun: true }
                    : { action: 'find_replace_descriptions', entity, find, replace, useRegex, dryRun: true };
            const res = await adminApi.runSeoBulkAction(payload);
            if (res.success && res.data) {
                setPreviewRows(res.data.previewRows ?? []);
                setPreviewCount(res.data.affectedCount ?? 0);
            } else {
                setErrorMessage(res.error ?? 'Preview failed');
            }
        } catch (err) {
            setErrorMessage(err instanceof Error ? err.message : 'Preview failed');
        } finally {
            setRunning(null);
        }
    };

    const savePreset = async () => {
        if (!presetName.trim()) return;
        const payload: SeoBulkAction =
            scope === 'titles'
                ? { action: 'find_replace_titles', entity, find, replace, useRegex, dryRun: true }
                : { action: 'find_replace_descriptions', entity, find, replace, useRegex, dryRun: true };
        try {
            const res = await adminApi.saveBulkPreset({
                name: presetName,
                description: `Find "${find}" replace "${replace}" on ${entity} ${scope}`,
                action: payload as unknown as Record<string, unknown>,
            });
            if (res.success && res.data) {
                setStatusMessage('Preset saved');
                setPresetName('');
                void loadPresets();
            }
        } catch (err) {
            setErrorMessage(err instanceof Error ? err.message : 'Failed to save preset');
        }
    };

    const loadPreset = (preset: BulkPreset) => {
        const action = preset.action as SeoBulkAction;
        if ('entity' in action) setEntity(action.entity as typeof entity);
        if ('find' in action) setFind(String(action.find ?? ''));
        if ('replace' in action) setReplace(String(action.replace ?? ''));
        if ('useRegex' in action) setUseRegex(Boolean(action.useRegex));
        if ('action' in action) {
            setScope(action.action === 'find_replace_titles' ? 'titles' : 'descriptions');
        }
        setStatusMessage(`Loaded preset: ${preset.name}`);
    };

    const decideApproval = async (id: number, decision: 'approve' | 'reject') => {
        try {
            const res = await adminApi.decideBulkApproval(id, decision, reviewNote);
            if (res.success && res.data) {
                setStatusMessage(`Approval ${decision}d`);
                void loadApprovals();
                void loadChangelog();
                if (decision === 'approve') void refreshAll();
            } else {
                setErrorMessage(res.error ?? 'Decision failed');
            }
        } catch (err) {
            setErrorMessage(err instanceof Error ? err.message : 'Decision failed');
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
                    Bulk-rewrite SEO titles or descriptions. Use regex mode for advanced matching.
                    Operations affecting &gt;50 rows require a second superadmin approval.
                </p>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    <label className="flex flex-col gap-1 text-sm">
                        <span className="font-medium text-[#1D1F26]">Entity</span>
                        <select
                            value={entity}
                            onChange={(e) => setEntity(e.target.value as typeof entity)}
                            disabled={!canManage}
                            className={inputClass}
                        >
                            <option value="procedures">Procedures</option>
                            <option value="staff">Staff</option>
                            <option value="news">News</option>
                            <option value="patient_content">Patient Content</option>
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
                            placeholder={useRegex ? '/^Dr\./' : 'text to find'}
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
                            placeholder="replacement text"
                        />
                    </label>
                </div>
                <div className="flex flex-wrap gap-3">
                    <label className="flex items-center gap-2 text-sm">
                        <input
                            type="checkbox"
                            checked={useRegex}
                            onChange={(e) => setUseRegex(e.target.checked)}
                            disabled={!canManage}
                        />
                        Use regex
                    </label>
                    <label className="flex items-center gap-2 text-sm">
                        <input
                            type="checkbox"
                            checked={dryRun}
                            onChange={(e) => setDryRun(e.target.checked)}
                            disabled={!canManage}
                        />
                        Dry-run (no writes)
                    </label>
                </div>

                {previewRows.length > 0 || previewCount !== null ? (
                    <div className="rounded-md border border-[#E2E6EA] bg-[#FAFBFC] p-3">
                        <div className="text-xs font-medium text-[#1D1F26] mb-2">
                            Preview: {previewCount ?? 0} affected rows (showing up to 200)
                        </div>
                        {previewRows.length > 0 && (
                            <div className="max-h-48 overflow-y-auto">
                                <table className="w-full text-xs">
                                    <thead>
                                        <tr className="text-left text-[#5A6A7E] border-b border-[#E2E6EA]">
                                            <th className="py-1 pr-2">ID</th>
                                            <th className="py-1 pr-2">Slug</th>
                                            <th className="py-1">Current value</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {previewRows.map((row) => (
                                            <tr key={row.id} className="border-b border-[#E2E6EA] last:border-0">
                                                <td className="py-1 pr-2 text-[#5A6A7E]">{row.id}</td>
                                                <td className="py-1 pr-2 font-mono">{row.slug}</td>
                                                <td className="py-1 truncate max-w-xs">{row.current_val}</td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        )}
                    </div>
                ) : null}

                <div className="flex flex-wrap justify-end gap-2">
                    <button
                        type="button"
                        onClick={() => void previewFindReplace()}
                        disabled={!canManage || !find || running !== null}
                        className="inline-flex items-center gap-1.5 rounded-md border border-[#E2E6EA] bg-white px-3 py-1.5 text-sm hover:bg-[#F4F6F8] disabled:opacity-50"
                    >
                        {running === 'Preview' ? (
                            <Loader2 className="w-4 h-4 animate-spin" aria-hidden />
                        ) : (
                            <Search className="w-4 h-4" aria-hidden />
                        )}
                        Preview matches
                    </button>
                    <button
                        type="button"
                        onClick={() =>
                            void run(
                                scope === 'titles'
                                    ? { action: 'find_replace_titles', entity, find, replace, useRegex, dryRun }
                                    : { action: 'find_replace_descriptions', entity, find, replace, useRegex, dryRun },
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

            {/* ─── Presets ────────────────────────────────────────────────────── */}
            <div className="rounded-lg border border-[#E2E6EA] bg-white p-4 space-y-4">
                <div className="flex items-center gap-2">
                    <Save className="w-4 h-4 text-[#1D5394]" aria-hidden />
                    <h3 className="text-sm font-semibold text-[#1D1F26]">Presets</h3>
                </div>
                <p className="text-xs text-[#5A6A7E]">
                    Save reusable bulk-action configurations. Load a preset to restore all fields.
                </p>
                <div className="flex gap-2">
                    <input
                        type="text"
                        value={presetName}
                        onChange={(e) => setPresetName(e.target.value)}
                        placeholder="Preset name"
                        className={inputClass}
                        disabled={!canManage}
                    />
                    <button
                        type="button"
                        onClick={() => void savePreset()}
                        disabled={!canManage || !presetName.trim() || loadingPresets}
                        className="inline-flex items-center gap-1.5 rounded-md bg-[#1D5394] px-3 py-1.5 text-sm text-white hover:bg-[#174173] disabled:opacity-50"
                    >
                        {loadingPresets ? <Loader2 className="w-4 h-4 animate-spin" aria-hidden /> : <Save className="w-4 h-4" aria-hidden />}
                        Save
                    </button>
                </div>
                {presets.length > 0 && (
                    <div className="space-y-2">
                        <div className="text-xs font-medium text-[#5A6A7E]">Saved presets</div>
                        <div className="flex flex-wrap gap-2">
                            {presets.map((p) => (
                                <div key={p.id} className="flex items-center gap-1 rounded-md border border-[#E2E6EA] bg-[#FAFBFC] px-2 py-1 text-xs">
                                    <button
                                        type="button"
                                        onClick={() => loadPreset(p)}
                                        className="text-[#1D5394] hover:underline"
                                    >
                                        {p.name}
                                    </button>
                                    <button
                                        type="button"
                                        onClick={async () => {
                                            await adminApi.deleteBulkPreset(p.id);
                                            void loadPresets();
                                        }}
                                        className="text-[#A91F1F] hover:text-[#7A1515]"
                                        aria-label="Delete preset"
                                    >
                                        ×
                                    </button>
                                </div>
                            ))}
                        </div>
                    </div>
                )}
            </div>

            {/* ─── Cache Revalidation ─────────────────────────────────────────── */}
            <div className="rounded-lg border border-[#E2E6EA] bg-white p-4 space-y-4">
                <div className="flex items-center gap-2">
                    <RefreshCcw className="w-4 h-4 text-[#1D5394]" aria-hidden />
                    <h3 className="text-sm font-semibold text-[#1D1F26]">Cache revalidation</h3>
                </div>
                <p className="text-xs text-[#5A6A7E]">
                    Purge Next.js cache by template, tag, or path pattern.
                </p>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    <select
                        value={revalidateTemplate}
                        onChange={(e) => setRevalidateTemplate(e.target.value)}
                        className={inputClass}
                    >
                        <option value="">— Select template —</option>
                        <option value="procedures">Procedures</option>
                        <option value="staff">Staff</option>
                        <option value="news">News</option>
                        <option value="patients">Patients</option>
                        <option value="all">All SEO caches</option>
                    </select>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    <input
                        type="text"
                        value={customTags}
                        onChange={(e) => setCustomTags(e.target.value)}
                        placeholder="Tags (comma-separated)"
                        className={inputClass}
                    />
                    <input
                        type="text"
                        value={customPaths}
                        onChange={(e) => setCustomPaths(e.target.value)}
                        placeholder="Paths (comma-separated, e.g. /pl/zabiegi)"
                        className={inputClass}
                    />
                </div>
                <button
                    type="button"
                    onClick={() =>
                        void run({
                            action: 'revalidate_seo_caches',
                            template: revalidateTemplate as 'procedures' | 'staff' | 'news' | 'patients' | 'all' | undefined,
                            tags: customTags.split(',').map((t) => t.trim()).filter(Boolean),
                            paths: customPaths.split(',').map((t) => t.trim()).filter(Boolean),
                        }, 'Revalidate SEO caches')
                    }
                    disabled={!canManage || running !== null}
                    className="inline-flex items-center gap-1.5 rounded-md border border-[#E2E6EA] bg-white px-3 py-1.5 text-sm hover:bg-[#F4F6F8] disabled:opacity-50"
                >
                    {running === 'Revalidate SEO caches' ? (
                        <Loader2 className="w-4 h-4 animate-spin" aria-hidden />
                    ) : (
                        <RefreshCcw className="w-4 h-4" aria-hidden />
                    )}
                    Revalidate
                </button>
            </div>

            {/* ─── Hreflang Re-sync ───────────────────────────────────────────── */}
            <div className="rounded-lg border border-[#E2E6EA] bg-white p-4 space-y-4">
                <div className="flex items-center gap-2">
                    <Globe className="w-4 h-4 text-[#1D5394]" aria-hidden />
                    <h3 className="text-sm font-semibold text-[#1D1F26]">Hreflang re-sync</h3>
                </div>
                <p className="text-xs text-[#5A6A7E]">
                    Ensure content_translations table has entries for all locales (en, de) per entity.
                </p>
                <div className="flex gap-3">
                    <select
                        value={hreflangEntity}
                        onChange={(e) => setHreflangEntity(e.target.value as typeof hreflangEntity)}
                        className={inputClass}
                    >
                        <option value="procedures">Procedures</option>
                        <option value="staff">Staff</option>
                        <option value="news">News</option>
                    </select>
                    <button
                        type="button"
                        onClick={() => void run({ action: 'hreflang_resync', entity: hreflangEntity, dryRun: true }, 'Hreflang resync preview')}
                        disabled={!canManage || running !== null}
                        className="inline-flex items-center gap-1.5 rounded-md border border-[#E2E6EA] bg-white px-3 py-1.5 text-sm hover:bg-[#F4F6F8] disabled:opacity-50"
                    >
                        <Search className="w-4 h-4" aria-hidden />
                        Preview
                    </button>
                    <button
                        type="button"
                        onClick={() => void run({ action: 'hreflang_resync', entity: hreflangEntity, dryRun: false }, 'Hreflang resync')}
                        disabled={!canManage || running !== null}
                        className="inline-flex items-center gap-1.5 rounded-md bg-[#1D5394] px-3 py-1.5 text-sm text-white hover:bg-[#174173] disabled:opacity-50"
                    >
                        {running === 'Hreflang resync' ? (
                            <Loader2 className="w-4 h-4 animate-spin" aria-hidden />
                        ) : (
                            <Globe className="w-4 h-4" aria-hidden />
                        )}
                        Re-sync
                    </button>
                </div>
            </div>

            {/* ─── Indexing ─────────────────────────────────────────────────────── */}
            <div className="rounded-lg border border-[#E2E6EA] bg-white p-4 space-y-4">
                <h3 className="text-sm font-semibold text-[#1D1F26] flex items-center gap-2">
                    <ShieldAlert className="w-4 h-4" aria-hidden /> Indexing
                </h3>
                <p className="text-xs text-[#5A6A7E]">
                    Mark every unpublished patient content row as noindex so crawlers don&apos;t see drafts.
                </p>
                <button
                    type="button"
                    onClick={() => void run({ action: 'set_noindex_draft_pages' }, 'Set noindex on drafts')}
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

            {/* ─── Approvals ────────────────────────────────────────────────────── */}
            {approvals.length > 0 && (
                <div className="rounded-lg border border-amber-200 bg-amber-50 p-4 space-y-4">
                    <div className="flex items-center gap-2">
                        <AlertTriangle className="w-4 h-4 text-amber-700" aria-hidden />
                        <h3 className="text-sm font-semibold text-amber-800">Pending approvals</h3>
                    </div>
                    <p className="text-xs text-amber-700">
                        Bulk operations affecting &gt;50 rows require a second superadmin approval.
                    </p>
                    <div className="space-y-2">
                        {approvals.map((a) => (
                            <div key={a.id} className="rounded-md border border-amber-200 bg-white p-3 text-xs space-y-2">
                                <div className="flex justify-between">
                                    <span className="font-semibold">#{a.id}: {a.action}</span>
                                    <span className="text-amber-700">{a.affectedCount} rows</span>
                                </div>
                                {(() => {
                                    const p = a.preview as {rows?: unknown[]} | undefined;
                                    if (p && Array.isArray(p.rows)) {
                                        return <div className="text-[#5A6A7E]">Preview rows: {p.rows.length}</div>;
                                    }
                                    return null;
                                })()}
                                <textarea
                                    value={reviewNote}
                                    onChange={(e) => setReviewNote(e.target.value)}
                                    placeholder="Review note (optional)"
                                    className="w-full rounded border border-[#E2E6EA] px-2 py-1 text-xs"
                                    rows={2}
                                />
                                <div className="flex gap-2">
                                    <button
                                        type="button"
                                        onClick={() => void decideApproval(a.id, 'approve')}
                                        disabled={running !== null}
                                        className="inline-flex items-center gap-1 rounded-md bg-green-600 px-2 py-1 text-xs text-white hover:bg-green-700"
                                    >
                                        <CheckCircle2 className="w-3.5 h-3.5" aria-hidden />
                                        Approve
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => void decideApproval(a.id, 'reject')}
                                        disabled={running !== null}
                                        className="inline-flex items-center gap-1 rounded-md bg-red-600 px-2 py-1 text-xs text-white hover:bg-red-700"
                                    >
                                        <XCircle className="w-3.5 h-3.5" aria-hidden />
                                        Reject
                                    </button>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            )}

            {/* ─── Changelog ───────────────────────────────────────────────────── */}
            <div className="rounded-lg border border-[#E2E6EA] bg-white p-4 space-y-4">
                <div className="flex items-center gap-2">
                    <History className="w-4 h-4 text-[#1D5394]" aria-hidden />
                    <h3 className="text-sm font-semibold text-[#1D1F26]">Changelog</h3>
                </div>
                <p className="text-xs text-[#5A6A7E]">
                    Audit trail of all bulk operations. Export to JSON for staging → prod promotion.
                </p>
                <div className="flex flex-wrap gap-2">
                    <button
                        type="button"
                        onClick={() => setChangelogOffset((o) => Math.max(0, o - 50))}
                        disabled={changelogOffset === 0 || loadingChangelog}
                        className="inline-flex items-center gap-1.5 rounded-md border border-[#E2E6EA] bg-white px-3 py-1.5 text-xs hover:bg-[#F4F6F8] disabled:opacity-50"
                    >
                        Previous
                    </button>
                    <button
                        type="button"
                        onClick={() => setChangelogOffset((o) => o + 50)}
                        disabled={changelog.length < 50 || loadingChangelog}
                        className="inline-flex items-center gap-1.5 rounded-md border border-[#E2E6EA] bg-white px-3 py-1.5 text-xs hover:bg-[#F4F6F8] disabled:opacity-50"
                    >
                        Next
                    </button>
                    <a
                        href={adminApi.exportBulkChangelog()}
                        download
                        className="inline-flex items-center gap-1.5 rounded-md border border-[#E2E6EA] bg-white px-3 py-1.5 text-xs hover:bg-[#F4F6F8]"
                    >
                        <Download className="w-3.5 h-3.5" aria-hidden />
                        Export JSON
                    </a>
                </div>
                {loadingChangelog ? (
                    <div className="flex items-center gap-2 text-xs text-[#5A6A7E]">
                        <Loader2 className="w-4 h-4 animate-spin" aria-hidden />
                        Loading…
                    </div>
                ) : changelog.length === 0 ? (
                    <div className="text-xs text-[#5A6A7E]">No entries yet.</div>
                ) : (
                    <div className="max-h-64 overflow-y-auto space-y-2">
                        {changelog.map((row) => (
                            <div key={row.id} className="rounded-md border border-[#E2E6EA] bg-[#FAFBFC] px-3 py-2 text-xs">
                                <div className="flex justify-between">
                                    <span className="font-medium">{row.action}</span>
                                    <span className="text-[#5A6A7E]">{new Date(row.createdAt).toLocaleString()}</span>
                                </div>
                                <div className="flex gap-3 text-[#5A6A7E] mt-1">
                                    <span>{row.affectedCount} rows</span>
                                    {row.dryRun ? <span className="text-amber-600">dry-run</span> : <span className="text-green-600">committed</span>}
                                    {row.approvedBy && <span className="text-blue-600">approved</span>}
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </div>

            {/* ─── Destructive ──────────────────────────────────────────────────── */}
            <div className="rounded-lg border border-[#F0C2C2] bg-[#FDF4F4] p-4 space-y-3">
                <h3 className="text-sm font-semibold text-[#7A1515] flex items-center gap-2">
                    <Trash2 className="w-4 h-4" aria-hidden /> Destructive
                </h3>
                <p className="text-xs text-[#7A1515]">
                    Remove <strong>every</strong> row from page_seo_overrides. Hardcoded fallbacks will be used. This cannot be undone.
                </p>
                <button
                    type="button"
                    onClick={() => {
                        if (typeof window !== 'undefined' && !window.confirm('Clear ALL page SEO overrides? This cannot be undone.')) {
                            return;
                        }
                        void run({ action: 'clear_all_overrides', confirm: true }, 'Clear all overrides');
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
                    <pre className="text-xs font-mono whitespace-pre-wrap">{JSON.stringify(lastResult, null, 2)}</pre>
                </div>
            ) : null}
        </div>
    );
}
