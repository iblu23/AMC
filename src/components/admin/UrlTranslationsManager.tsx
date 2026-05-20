'use client';

import { useState, useEffect, useCallback } from 'react';
import { Globe, Save, Search, CheckCircle, AlertCircle, Loader2, Link2, Sparkles } from 'lucide-react';

type EntityType = 'procedures' | 'news' | 'staff' | 'services' | 'procedure_categories';

interface SlugEntry {
    id: number;
    name: string;
    slug: string | null;
    translations: Partial<Record<'en' | 'de', string>>;
}

type SlugData = Partial<Record<EntityType, SlugEntry[]>>;

interface RowEdits {
    en: string;
    de: string;
}

interface SaveStatus {
    state: 'idle' | 'saving' | 'saved' | 'error';
    message?: string;
}

const ENTITY_LABELS: Record<EntityType, string> = {
    procedures: 'Procedures',
    news: 'News',
    staff: 'Staff',
    services: 'Services',
    procedure_categories: 'Categories',
};

const ENTITY_ORDER: EntityType[] = [
    'procedures',
    'news',
    'staff',
    'services',
    'procedure_categories',
];

const STATIC_ROUTES = [
    { path: '/aktualnosci', pl: '/aktualnosci', en: '/news', de: '/news' },
    { path: '/aktualnosci/[slug]', pl: '/aktualnosci/[slug]', en: '/news/[slug]', de: '/news/[slug]' },
    { path: '/zabiegi', pl: '/zabiegi', en: '/procedures', de: '/procedures' },
    { path: '/zabiegi/[slug]', pl: '/zabiegi/[slug]', en: '/procedures/[slug]', de: '/procedures/[slug]' },
    { path: '/dla-pacjentow', pl: '/dla-pacjentow', en: '/patients', de: '/patients' },
    { path: '/dla-pacjentow/[slug]', pl: '/dla-pacjentow/[slug]', en: '/patients/[slug]', de: '/patients/[slug]' },
    { path: '/zespol', pl: '/zespol', en: '/team', de: '/team' },
    { path: '/zespol/[slug]', pl: '/zespol/[slug]', en: '/team/[slug]', de: '/team/[slug]' },
];

function normalizeSlug(raw: string): string {
    return raw
        .toLowerCase()
        .replace(/[^a-z0-9-]/g, '-')
        .replace(/-+/g, '-')
        .replace(/^-|-$/g, '');
}

export default function UrlTranslationsManager() {
    const [data, setData] = useState<SlugData>({});
    const [loading, setLoading] = useState(true);
    const [fetchError, setFetchError] = useState<string | null>(null);
    const [activeEntity, setActiveEntity] = useState<EntityType>('procedures');
    const [search, setSearch] = useState('');
    const [edits, setEdits] = useState<Record<string, RowEdits>>({});
    const [saveStatus, setSaveStatus] = useState<Record<string, SaveStatus>>({});
    const [bulkSaving, setBulkSaving] = useState(false);
    const [autoTranslating, setAutoTranslating] = useState(false);
    const [autoTranslateRowId, setAutoTranslateRowId] = useState<string | null>(null);

    const rowKey = (entityType: EntityType, id: number) => `${entityType}:${id}`;

    const fetchData = useCallback(async () => {
        setLoading(true);
        setFetchError(null);
        try {
            const res = await fetch('/api/url-translations', { credentials: 'include' });
            const json = (await res.json()) as { success: boolean; data?: SlugData; error?: string };
            if (!json.success) throw new Error(json.error ?? 'Failed to load');
            setData(json.data ?? {});
            const initialEdits: Record<string, RowEdits> = {};
            for (const [type, entries] of Object.entries(json.data ?? {})) {
                for (const entry of entries as SlugEntry[]) {
                    const k = `${type}:${entry.id}`;
                    initialEdits[k] = {
                        en: entry.translations.en ?? '',
                        de: entry.translations.de ?? '',
                    };
                }
            }
            setEdits(initialEdits);
        } catch (err) {
            setFetchError(err instanceof Error ? err.message : 'Failed to load URL translations');
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        void fetchData();
    }, [fetchData]);

    const saveRow = async (entityType: EntityType, id: number) => {
        const k = rowKey(entityType, id);
        const rowEdit = edits[k];
        if (!rowEdit) return;

        setSaveStatus((prev) => ({ ...prev, [k]: { state: 'saving' } }));

        try {
            const res = await fetch('/api/url-translations', {
                method: 'PUT',
                credentials: 'include',
                headers: { 'Content-Type': 'application/json', 'x-csrf-token': 'same-origin' },
                body: JSON.stringify({
                    entityType,
                    entityId: id,
                    translations: { en: rowEdit.en, de: rowEdit.de },
                }),
            });
            const json = (await res.json()) as { success: boolean; error?: string };
            if (!json.success) throw new Error(json.error ?? 'Save failed');

            setSaveStatus((prev) => ({ ...prev, [k]: { state: 'saved' } }));
            setData((prev) => {
                const entries = prev[entityType];
                if (!entries) return prev;
                return {
                    ...prev,
                    [entityType]: entries.map((e) =>
                        e.id === id
                            ? {
                                  ...e,
                                  translations: {
                                      en: normalizeSlug(rowEdit.en) || undefined,
                                      de: normalizeSlug(rowEdit.de) || undefined,
                                  },
                              }
                            : e
                    ),
                };
            });

            setTimeout(() => {
                setSaveStatus((prev) => ({ ...prev, [k]: { state: 'idle' } }));
            }, 2500);
        } catch (err) {
            setSaveStatus((prev) => ({
                ...prev,
                [k]: { state: 'error', message: err instanceof Error ? err.message : 'Error' },
            }));
        }
    };

    const saveAllChanged = async () => {
        const entries = data[activeEntity] ?? [];
        const dirty = entries.filter((e) => {
            const k = rowKey(activeEntity, e.id);
            const row = edits[k];
            return (
                row &&
                (normalizeSlug(row.en) !== (e.translations.en ?? '') ||
                    normalizeSlug(row.de) !== (e.translations.de ?? ''))
            );
        });

        if (dirty.length === 0) return;
        setBulkSaving(true);
        await Promise.allSettled(dirty.map((e) => saveRow(activeEntity, e.id)));
        setBulkSaving(false);
    };

    const autoTranslateAll = async (overwrite = false) => {
        setAutoTranslating(true);
        try {
            const res = await fetch('/api/url-translations/auto-translate', {
                method: 'POST',
                credentials: 'include',
                headers: { 'Content-Type': 'application/json', 'x-csrf-token': 'same-origin' },
                body: JSON.stringify({ entityType: activeEntity, overwrite }),
            });
            const json = (await res.json()) as {
                success: boolean;
                data?: { translated: number; failed: number; message?: string };
                error?: string;
            };
            if (!json.success) throw new Error(json.error ?? 'Auto-translate failed');
            await fetchData();
        } catch (err) {
            setFetchError(err instanceof Error ? err.message : 'Auto-translate failed');
        } finally {
            setAutoTranslating(false);
        }
    };

    const autoTranslateRow = async (entityType: EntityType, id: number) => {
        const k = rowKey(entityType, id);
        setAutoTranslateRowId(k);
        try {
            const res = await fetch('/api/url-translations/auto-translate', {
                method: 'POST',
                credentials: 'include',
                headers: { 'Content-Type': 'application/json', 'x-csrf-token': 'same-origin' },
                body: JSON.stringify({ entityType, entityIds: [id], overwrite: true }),
            });
            const json = (await res.json()) as {
                success: boolean;
                data?: { translated: number; failed: number };
                error?: string;
            };
            if (!json.success) throw new Error(json.error ?? 'Auto-translate failed');
            const refreshRes = await fetch('/api/url-translations', { credentials: 'include' });
            const refreshJson = (await refreshRes.json()) as { success: boolean; data?: SlugData };
            if (refreshJson.success && refreshJson.data) {
                const entries = refreshJson.data[entityType];
                if (entries) {
                    const updated = entries.find((e) => e.id === id);
                    if (updated) {
                        setEdits((prev) => ({
                            ...prev,
                            [k]: {
                                en: updated.translations.en ?? '',
                                de: updated.translations.de ?? '',
                            },
                        }));
                        setData((prev) => ({
                            ...prev,
                            [entityType]: (prev[entityType] ?? []).map((e) =>
                                e.id === id ? updated : e
                            ),
                        }));
                    }
                }
            }
        } catch (err) {
            setSaveStatus((prev) => ({
                ...prev,
                [k]: {
                    state: 'error',
                    message: err instanceof Error ? err.message : 'Auto-translate failed',
                },
            }));
        } finally {
            setAutoTranslateRowId(null);
        }
    };

    const filteredEntries = (data[activeEntity] ?? []).filter((e) => {
        if (!search.trim()) return true;
        const q = search.toLowerCase();
        return (
            e.name.toLowerCase().includes(q) ||
            (e.slug ?? '').toLowerCase().includes(q) ||
            (edits[rowKey(activeEntity, e.id)]?.en ?? '').toLowerCase().includes(q) ||
            (edits[rowKey(activeEntity, e.id)]?.de ?? '').toLowerCase().includes(q)
        );
    });

    const dirtyCount = (data[activeEntity] ?? []).filter((e) => {
        const k = rowKey(activeEntity, e.id);
        const row = edits[k];
        return (
            row &&
            (normalizeSlug(row.en) !== (e.translations.en ?? '') ||
                normalizeSlug(row.de) !== (e.translations.de ?? ''))
        );
    }).length;

    return (
        <div className="space-y-6">
            {/* Header */}
            <div className="flex items-start justify-between gap-4">
                <div>
                    <div className="flex items-center gap-2 mb-1">
                        <Globe className="w-5 h-5 text-[#1D5394]" />
                        <h2 className="text-xl font-semibold text-[#1A2B4A]">URL Translations</h2>
                    </div>
                    <p className="text-sm text-[#5A6A7E]">
                        Manage multilingual slugs for all content entities (EN &amp; DE). Static route
                        mappings are defined in routing configuration and shown below as read-only.
                    </p>
                </div>
            </div>

            {/* Static routes panel */}
            <details className="bg-white rounded-xl border border-[#E2E6EA] overflow-hidden">
                <summary className="flex items-center gap-2 px-5 py-3 cursor-pointer select-none text-sm font-medium text-[#1A2B4A] hover:bg-[#F4F6F8] transition-colors">
                    <Link2 className="w-4 h-4 text-[#5A6A7E]" />
                    Static route mappings (read-only)
                </summary>
                <div className="overflow-x-auto border-t border-[#E2E6EA]">
                    <table className="w-full text-sm">
                        <thead className="bg-[#F4F6F8]">
                            <tr>
                                {['Path', 'PL', 'EN', 'DE'].map((h) => (
                                    <th
                                        key={h}
                                        className="px-4 py-2 text-left text-xs font-semibold text-[#5A6A7E] uppercase tracking-wide"
                                    >
                                        {h}
                                    </th>
                                ))}
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-[#E2E6EA]">
                            {STATIC_ROUTES.map((r) => (
                                <tr key={r.path} className="hover:bg-[#F4F6F8]/50">
                                    <td className="px-4 py-2 font-mono text-xs text-[#1A2B4A]">
                                        {r.path}
                                    </td>
                                    <td className="px-4 py-2 font-mono text-xs text-[#5A6A7E]">
                                        {r.pl}
                                    </td>
                                    <td className="px-4 py-2 font-mono text-xs text-[#5A6A7E]">
                                        {r.en}
                                    </td>
                                    <td className="px-4 py-2 font-mono text-xs text-[#5A6A7E]">
                                        {r.de}
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </details>

            {/* Entity tabs */}
            <div className="bg-white rounded-xl border border-[#E2E6EA] overflow-hidden">
                <div className="flex border-b border-[#E2E6EA] overflow-x-auto">
                    {ENTITY_ORDER.map((et) => (
                        <button
                            key={et}
                            onClick={() => {
                                setActiveEntity(et);
                                setSearch('');
                            }}
                            className={`px-5 py-3 text-sm font-medium whitespace-nowrap transition-colors border-b-2 ${
                                activeEntity === et
                                    ? 'border-[#1D5394] text-[#1D5394] bg-[#F0F4FA]'
                                    : 'border-transparent text-[#5A6A7E] hover:text-[#1A2B4A] hover:bg-[#F4F6F8]'
                            }`}
                        >
                            {ENTITY_LABELS[et]}
                            {data[et] ? (
                                <span className="ml-2 text-xs text-[#8A9BB0]">
                                    ({data[et]!.length})
                                </span>
                            ) : null}
                        </button>
                    ))}
                </div>

                <div className="p-4 border-b border-[#E2E6EA] flex items-center gap-3">
                    <div className="relative flex-1 max-w-sm">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#8A9BB0]" />
                        <input
                            type="text"
                            placeholder="Search name or slug…"
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            className="w-full pl-9 pr-3 py-2 text-sm border border-[#E2E6EA] rounded-lg focus:outline-none focus:border-[#1D5394] focus:ring-1 focus:ring-[#1D5394]/20"
                        />
                    </div>
                    <button
                        onClick={() => void saveAllChanged()}
                        disabled={dirtyCount === 0 || bulkSaving}
                        className="flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-lg bg-[#1D5394] text-white hover:bg-[#174478] disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                    >
                        {bulkSaving ? (
                            <Loader2 className="w-4 h-4 animate-spin" />
                        ) : (
                            <Save className="w-4 h-4" />
                        )}
                        Save changed
                        {dirtyCount > 0 ? ` (${dirtyCount})` : ''}
                    </button>
                    <button
                        onClick={() => void autoTranslateAll(false)}
                        disabled={autoTranslating}
                        title="Auto-translate missing EN/DE slugs using AI"
                        className="flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-lg bg-violet-600 text-white hover:bg-violet-700 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                    >
                        {autoTranslating ? (
                            <Loader2 className="w-4 h-4 animate-spin" />
                        ) : (
                            <Sparkles className="w-4 h-4" />
                        )}
                        AI translate missing
                    </button>
                </div>

                {loading ? (
                    <div className="flex items-center justify-center py-16 text-[#5A6A7E]">
                        <Loader2 className="w-6 h-6 animate-spin mr-2" />
                        Loading…
                    </div>
                ) : fetchError ? (
                    <div className="flex items-center gap-2 p-6 text-sm text-red-600">
                        <AlertCircle className="w-4 h-4 flex-shrink-0" />
                        {fetchError}
                        <button
                            onClick={() => void fetchData()}
                            className="ml-2 underline text-[#1D5394]"
                        >
                            Retry
                        </button>
                    </div>
                ) : filteredEntries.length === 0 ? (
                    <div className="py-12 text-center text-sm text-[#8A9BB0]">
                        {search ? 'No results match your search.' : 'No entries found.'}
                    </div>
                ) : (
                    <div className="overflow-x-auto">
                        <table className="w-full text-sm">
                            <thead className="bg-[#F4F6F8]">
                                <tr>
                                    <th className="px-4 py-3 text-left text-xs font-semibold text-[#5A6A7E] uppercase tracking-wide w-56">
                                        Name
                                    </th>
                                    <th className="px-4 py-3 text-left text-xs font-semibold text-[#5A6A7E] uppercase tracking-wide w-44">
                                        PL slug
                                    </th>
                                    <th className="px-4 py-3 text-left text-xs font-semibold text-[#5A6A7E] uppercase tracking-wide">
                                        EN slug
                                    </th>
                                    <th className="px-4 py-3 text-left text-xs font-semibold text-[#5A6A7E] uppercase tracking-wide">
                                        DE slug
                                    </th>
                                    <th className="px-4 py-3 w-20" />
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-[#E2E6EA]">
                                {filteredEntries.map((entry) => {
                                    const k = rowKey(activeEntity, entry.id);
                                    const rowEdit = edits[k] ?? { en: '', de: '' };
                                    const status = saveStatus[k] ?? { state: 'idle' };
                                    const isDirty =
                                        normalizeSlug(rowEdit.en) !==
                                            (entry.translations.en ?? '') ||
                                        normalizeSlug(rowEdit.de) !==
                                            (entry.translations.de ?? '');

                                    return (
                                        <tr
                                            key={k}
                                            className={`hover:bg-[#F4F6F8]/50 transition-colors ${isDirty ? 'bg-amber-50/30' : ''}`}
                                        >
                                            <td className="px-4 py-2 font-medium text-[#1A2B4A] max-w-[14rem] truncate">
                                                {entry.name}
                                            </td>
                                            <td className="px-4 py-2 font-mono text-xs text-[#5A6A7E] max-w-[11rem] truncate">
                                                {entry.slug ?? '—'}
                                            </td>
                                            <td className="px-4 py-2">
                                                <input
                                                    type="text"
                                                    value={rowEdit.en}
                                                    onChange={(e) =>
                                                        setEdits((prev) => ({
                                                            ...prev,
                                                            [k]: { ...rowEdit, en: e.target.value },
                                                        }))
                                                    }
                                                    placeholder="english-slug"
                                                    className="w-full px-2 py-1 text-xs font-mono border border-[#E2E6EA] rounded focus:outline-none focus:border-[#1D5394] focus:ring-1 focus:ring-[#1D5394]/20 bg-white"
                                                />
                                            </td>
                                            <td className="px-4 py-2">
                                                <input
                                                    type="text"
                                                    value={rowEdit.de}
                                                    onChange={(e) =>
                                                        setEdits((prev) => ({
                                                            ...prev,
                                                            [k]: { ...rowEdit, de: e.target.value },
                                                        }))
                                                    }
                                                    placeholder="deutsches-slug"
                                                    className="w-full px-2 py-1 text-xs font-mono border border-[#E2E6EA] rounded focus:outline-none focus:border-[#1D5394] focus:ring-1 focus:ring-[#1D5394]/20 bg-white"
                                                />
                                            </td>
                                            <td className="px-4 py-2">
                                                <div className="flex items-center justify-end gap-1.5">
                                                    {(status.state === 'saving' ||
                                                        autoTranslateRowId === k) && (
                                                        <Loader2 className="w-4 h-4 animate-spin text-[#5A6A7E]" />
                                                    )}
                                                    {status.state === 'saved' && (
                                                        <CheckCircle className="w-4 h-4 text-emerald-500" />
                                                    )}
                                                    {status.state === 'error' && (
                                                        <span title={status.message}>
                                                            <AlertCircle className="w-4 h-4 text-red-500" />
                                                        </span>
                                                    )}
                                                    <button
                                                        onClick={() =>
                                                            void autoTranslateRow(activeEntity, entry.id)
                                                        }
                                                        disabled={autoTranslateRowId === k}
                                                        className="p-1 rounded text-violet-600 hover:bg-violet-50 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
                                                        title="Auto-translate this row with AI"
                                                    >
                                                        <Sparkles className="w-3.5 h-3.5" />
                                                    </button>
                                                    <button
                                                        onClick={() =>
                                                            void saveRow(activeEntity, entry.id)
                                                        }
                                                        disabled={
                                                            !isDirty || status.state === 'saving'
                                                        }
                                                        className="p-1 rounded text-[#1D5394] hover:bg-[#1D5394]/10 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
                                                        title="Save this row"
                                                    >
                                                        <Save className="w-3.5 h-3.5" />
                                                    </button>
                                                </div>
                                            </td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>
        </div>
    );
}
