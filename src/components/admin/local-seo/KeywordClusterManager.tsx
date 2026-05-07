'use client';

import { useState, useEffect, useCallback, useRef, useMemo } from 'react';
import {
    Plus,
    RefreshCw,
    Trash2,
    Edit2,
    Save,
    X,
    AlertTriangle,
    Download,
    Search,
} from 'lucide-react';

type CompetitionLevel = 'low' | 'medium' | 'high';
type EntityType = 'procedure' | 'staff' | 'news' | 'patient_content';

interface KeywordCluster {
    id: number;
    clusterName: string;
    primaryKeyword: string;
    variants: string[];
    entityType: string | null;
    locationId: number | null;
    assignedContentLocationId: number | null;
    searchVolumeEstimate: number | null;
    competitionLevel: string | null;
    isActive: number;
    createdAt: string;
}

interface ApiResponse {
    success: boolean;
    data: KeywordCluster[];
    meta?: { total: number; limit: number; offset: number };
    warning?: string;
}

const COMP_CLS: Record<CompetitionLevel, string> = {
    low: 'text-emerald-600 bg-emerald-50 border-emerald-200',
    medium: 'text-amber-600 bg-amber-50 border-amber-200',
    high: 'text-red-600 bg-red-50 border-red-200',
};

function findCannibalizationConflicts(clusters: KeywordCluster[]): Set<number> {
    const keywordSets = new Map<number, Set<string>>();
    for (const c of clusters) {
        const terms = new Set<string>();
        terms.add(c.primaryKeyword.toLowerCase().trim());
        for (const v of c.variants ?? []) {
            const t = v.toLowerCase().trim();
            if (t) terms.add(t);
        }
        keywordSets.set(c.id, terms);
    }
    const conflictIds = new Set<number>();
    const entries = clusters.map((c) => ({ id: c.id, terms: keywordSets.get(c.id)! }));
    for (let i = 0; i < entries.length; i++) {
        for (let j = i + 1; j < entries.length; j++) {
            const a = entries[i];
            const b = entries[j];
            if ([...a.terms].some((t) => b.terms.has(t))) {
                conflictIds.add(a.id);
                conflictIds.add(b.id);
            }
        }
    }
    return conflictIds;
}

const BLANK = {
    clusterName: '',
    primaryKeyword: '',
    variantsRaw: '',
    entityType: '' as EntityType | '',
    searchVolumeEstimate: '',
    competitionLevel: '' as CompetitionLevel | '',
};

export default function KeywordClusterManager() {
    const [items, setItems] = useState<KeywordCluster[]>([]);
    const [total, setTotal] = useState(0);
    const [loading, setLoading] = useState(true);
    const [search, setSearch] = useState('');
    const [error, setError] = useState<string | null>(null);
    const [addingWarning, setAddingWarning] = useState<string | null>(null);
    const [adding, setAdding] = useState(false);
    const [saving, setSaving] = useState(false);
    const [editingId, setEditingId] = useState<number | null>(null);
    const [form, setForm] = useState(BLANK);
    const [editForm, setEditForm] = useState<Partial<KeywordCluster & { variantsRaw: string }>>({});
    const searchRef = useRef<ReturnType<typeof setTimeout> | null>(null);
    const conflictIds = useMemo(() => findCannibalizationConflicts(items), [items]);

    const load = useCallback(async (q?: string) => {
        setLoading(true);
        setError(null);
        try {
            const params = new URLSearchParams({ limit: '100' });
            if (q) params.set('search', q);
            const res = await fetch(`/api/admin/keyword-clusters?${params.toString()}`);
            const json = (await res.json()) as ApiResponse;
            if (json.success) {
                setItems(json.data);
                setTotal(json.meta?.total ?? json.data.length);
            }
        } catch {
            setError('Failed to load keyword clusters');
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        void load();
    }, [load]);

    const handleSearchChange = (val: string) => {
        setSearch(val);
        if (searchRef.current) clearTimeout(searchRef.current);
        searchRef.current = setTimeout(() => void load(val), 350);
    };

    const handleAdd = async () => {
        if (!form.clusterName || !form.primaryKeyword) return;
        setSaving(true);
        setAddingWarning(null);
        try {
            const variants = form.variantsRaw
                .split('\n')
                .map((v) => v.trim())
                .filter(Boolean);
            const res = await fetch('/api/admin/keyword-clusters', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    clusterName: form.clusterName,
                    primaryKeyword: form.primaryKeyword,
                    variants,
                    entityType: form.entityType || null,
                    searchVolumeEstimate: form.searchVolumeEstimate
                        ? parseInt(form.searchVolumeEstimate)
                        : null,
                    competitionLevel: form.competitionLevel || null,
                }),
            });
            const json = (await res.json()) as { success: boolean; warning?: string };
            if (json.success) {
                if (json.warning) setAddingWarning(json.warning);
                setAdding(false);
                setForm(BLANK);
                void load();
            }
        } catch {
            setError('Failed to add cluster');
        } finally {
            setSaving(false);
        }
    };

    const handleSaveEdit = async (id: number) => {
        setSaving(true);
        try {
            const patch = { ...editForm };
            if (editForm.variantsRaw !== undefined) {
                patch.variants = editForm.variantsRaw
                    .split('\n')
                    .map((v) => v.trim())
                    .filter(Boolean);
                delete patch.variantsRaw;
            }
            await fetch(`/api/admin/keyword-clusters/${id}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(patch),
            });
            setEditingId(null);
            setEditForm({});
            void load();
        } catch {
            setError('Update failed');
        } finally {
            setSaving(false);
        }
    };

    const handleDelete = async (id: number) => {
        if (!confirm('Delete this keyword cluster?')) return;
        try {
            await fetch(`/api/admin/keyword-clusters/${id}`, { method: 'DELETE' });
            void load();
        } catch {
            setError('Delete failed');
        }
    };

    const exportCsv = () => {
        const rows = [
            [
                'ID',
                'Cluster',
                'Primary Keyword',
                'Variants',
                'Entity Type',
                'Volume',
                'Competition',
                'Assigned CL ID',
            ],
            ...items.map((i) => [
                i.id,
                i.clusterName,
                i.primaryKeyword,
                (i.variants ?? []).join('; '),
                i.entityType ?? '',
                i.searchVolumeEstimate ?? '',
                i.competitionLevel ?? '',
                i.assignedContentLocationId ?? '',
            ]),
        ];
        const csv = rows
            .map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(','))
            .join('\n');
        const blob = new Blob([csv], { type: 'text/csv' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'keyword-clusters.csv';
        a.click();
        URL.revokeObjectURL(url);
    };

    return (
        <div className="space-y-5">
            <div className="flex items-center justify-between flex-wrap gap-2">
                <div>
                    <h2 className="text-base font-semibold text-[#2D202C]">Keyword Clusters</h2>
                    <p className="text-xs text-[#8FA0B4] mt-0.5">
                        {total} clusters · Hyper-local keyword management.
                    </p>
                </div>
                <div className="flex items-center gap-2">
                    <button
                        onClick={exportCsv}
                        className="px-3 py-1.5 rounded-full border border-[#E8E3E1] bg-white text-xs text-[#5A6A7E] inline-flex items-center gap-1.5 hover:bg-[#F5F0EE] transition-colors"
                    >
                        <Download className="w-3.5 h-3.5" /> Export CSV
                    </button>
                    <button
                        onClick={() => void load()}
                        disabled={loading}
                        className="px-3 py-1.5 rounded-full border border-[#E8E3E1] bg-white text-xs text-[#5A6A7E] inline-flex items-center gap-1.5 hover:bg-[#F5F0EE] transition-colors disabled:opacity-50"
                    >
                        <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />{' '}
                        Reload
                    </button>
                    <button
                        onClick={() => setAdding(true)}
                        className="px-3.5 py-1.5 rounded-full bg-[#2D202C] text-white text-xs font-medium inline-flex items-center gap-1.5 hover:bg-[#4A3548] transition-colors"
                    >
                        <Plus className="w-3.5 h-3.5" /> New Cluster
                    </button>
                </div>
            </div>

            {/* Search */}
            <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-[#8FA0B4]" />
                <input
                    value={search}
                    onChange={(e) => handleSearchChange(e.target.value)}
                    placeholder="Search clusters or keywords…"
                    className="w-full rounded-full border border-[#E8E3E1] bg-white pl-9 pr-4 py-2 text-sm text-[#2D202C] focus:outline-none focus:ring-2 focus:ring-[#CEA277]/30"
                />
            </div>

            {conflictIds.size > 0 && (
                <div className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-700">
                    <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>
                        <strong>
                            {conflictIds.size} cluster{conflictIds.size !== 1 ? 's' : ''}
                        </strong>{' '}
                        share overlapping keyword terms — potential cannibalization detected. Review
                        and consolidate or differentiate these clusters.
                    </span>
                </div>
            )}
            {error && <p className="text-sm text-red-600">{error}</p>}
            {addingWarning && (
                <div className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-700">
                    <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                    {addingWarning}
                </div>
            )}

            {/* Add form */}
            {adding && (
                <div className="rounded-2xl border border-[#CEA277]/30 bg-gradient-to-br from-[#CEA277]/5 to-white p-4 space-y-3">
                    <p className="text-xs font-semibold text-[#2D202C]">New Keyword Cluster</p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <input
                            value={form.clusterName}
                            onChange={(e) =>
                                setForm((p) => ({ ...p, clusterName: e.target.value }))
                            }
                            placeholder="Cluster name (e.g. Rhinoplasty Szczecin)"
                            className="rounded-lg border border-[#E8E3E1] bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#CEA277]/40"
                        />
                        <input
                            value={form.primaryKeyword}
                            onChange={(e) =>
                                setForm((p) => ({ ...p, primaryKeyword: e.target.value }))
                            }
                            placeholder="Primary keyword"
                            className="rounded-lg border border-[#E8E3E1] bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#CEA277]/40"
                        />
                        <textarea
                            value={form.variantsRaw}
                            onChange={(e) =>
                                setForm((p) => ({ ...p, variantsRaw: e.target.value }))
                            }
                            placeholder="Keyword variants (one per line)"
                            rows={3}
                            className="rounded-lg border border-[#E8E3E1] bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#CEA277]/40 resize-none"
                        />
                        <div className="space-y-2">
                            <select
                                value={form.entityType}
                                onChange={(e) =>
                                    setForm((p) => ({
                                        ...p,
                                        entityType: e.target.value as EntityType | '',
                                    }))
                                }
                                className="w-full rounded-lg border border-[#E8E3E1] bg-white px-3 py-2 text-sm focus:outline-none"
                            >
                                <option value="">Entity type (optional)</option>
                                <option value="procedure">Procedure</option>
                                <option value="staff">Staff</option>
                                <option value="news">News</option>
                                <option value="patient_content">Patient Content</option>
                            </select>
                            <select
                                value={form.competitionLevel}
                                onChange={(e) =>
                                    setForm((p) => ({
                                        ...p,
                                        competitionLevel: e.target.value as CompetitionLevel | '',
                                    }))
                                }
                                className="w-full rounded-lg border border-[#E8E3E1] bg-white px-3 py-2 text-sm focus:outline-none"
                            >
                                <option value="">Competition (optional)</option>
                                <option value="low">Low</option>
                                <option value="medium">Medium</option>
                                <option value="high">High</option>
                            </select>
                            <input
                                value={form.searchVolumeEstimate}
                                onChange={(e) =>
                                    setForm((p) => ({ ...p, searchVolumeEstimate: e.target.value }))
                                }
                                placeholder="Search volume estimate"
                                type="number"
                                className="w-full rounded-lg border border-[#E8E3E1] bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#CEA277]/40"
                            />
                        </div>
                    </div>
                    <div className="flex items-center gap-2">
                        <button
                            onClick={() => void handleAdd()}
                            disabled={saving}
                            className="px-4 py-1.5 rounded-full bg-[#2D202C] text-white text-xs font-medium disabled:opacity-50 hover:bg-[#4A3548] transition-colors inline-flex items-center gap-1.5"
                        >
                            <Save className="w-3.5 h-3.5" /> {saving ? 'Saving…' : 'Add Cluster'}
                        </button>
                        <button
                            onClick={() => {
                                setAdding(false);
                                setForm(BLANK);
                            }}
                            className="px-3 py-1.5 rounded-full border border-[#E8E3E1] text-xs text-[#5A6A7E] hover:bg-[#F5F0EE] transition-colors"
                        >
                            Cancel
                        </button>
                    </div>
                </div>
            )}

            {/* Cluster list */}
            <div className="space-y-2">
                {loading ? (
                    <div className="py-10 text-center text-sm text-[#8FA0B4]">
                        <RefreshCw className="w-4 h-4 animate-spin inline mr-2" />
                        Loading…
                    </div>
                ) : items.length === 0 ? (
                    <div className="py-10 text-center text-sm text-[#8FA0B4]">
                        No clusters found.
                    </div>
                ) : (
                    items.map((item) => {
                        const isEditing = editingId === item.id;
                        const comp = item.competitionLevel as CompetitionLevel | null;
                        return (
                            <div
                                key={item.id}
                                className="rounded-xl border border-[#E8E3E1]/60 bg-white p-4"
                            >
                                {isEditing ? (
                                    <div className="space-y-2">
                                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                                            <input
                                                value={editForm.clusterName ?? item.clusterName}
                                                onChange={(e) =>
                                                    setEditForm((p) => ({
                                                        ...p,
                                                        clusterName: e.target.value,
                                                    }))
                                                }
                                                className="rounded border border-[#E8E3E1] px-2 py-1.5 text-sm focus:outline-none"
                                            />
                                            <input
                                                value={
                                                    editForm.primaryKeyword ?? item.primaryKeyword
                                                }
                                                onChange={(e) =>
                                                    setEditForm((p) => ({
                                                        ...p,
                                                        primaryKeyword: e.target.value,
                                                    }))
                                                }
                                                placeholder="Primary keyword"
                                                className="rounded border border-[#E8E3E1] px-2 py-1.5 text-sm focus:outline-none"
                                            />
                                            <textarea
                                                value={
                                                    editForm.variantsRaw ??
                                                    (item.variants ?? []).join('\n')
                                                }
                                                onChange={(e) =>
                                                    setEditForm((p) => ({
                                                        ...p,
                                                        variantsRaw: e.target.value,
                                                    }))
                                                }
                                                rows={3}
                                                className="rounded border border-[#E8E3E1] px-2 py-1.5 text-sm focus:outline-none resize-none"
                                            />
                                            <select
                                                value={
                                                    editForm.competitionLevel ??
                                                    item.competitionLevel ??
                                                    ''
                                                }
                                                onChange={(e) =>
                                                    setEditForm((p) => ({
                                                        ...p,
                                                        competitionLevel: e.target.value,
                                                    }))
                                                }
                                                className="rounded border border-[#E8E3E1] px-2 py-1.5 text-sm focus:outline-none"
                                            >
                                                <option value="">Competition</option>
                                                <option value="low">Low</option>
                                                <option value="medium">Medium</option>
                                                <option value="high">High</option>
                                            </select>
                                        </div>
                                        <div className="flex items-center gap-2">
                                            <button
                                                onClick={() => void handleSaveEdit(item.id)}
                                                disabled={saving}
                                                className="px-3 py-1 rounded-full bg-[#2D202C] text-white text-xs font-medium disabled:opacity-50 hover:bg-[#4A3548] transition-colors inline-flex items-center gap-1.5"
                                            >
                                                <Save className="w-3 h-3" /> Save
                                            </button>
                                            <button
                                                onClick={() => {
                                                    setEditingId(null);
                                                    setEditForm({});
                                                }}
                                                className="px-3 py-1 rounded-full border border-[#E8E3E1] text-xs text-[#5A6A7E] hover:bg-[#F5F0EE] transition-colors"
                                            >
                                                <X className="w-3 h-3 inline" /> Cancel
                                            </button>
                                        </div>
                                    </div>
                                ) : (
                                    <div className="flex items-start justify-between gap-3">
                                        <div className="min-w-0 flex-1">
                                            <div className="flex items-center gap-2 flex-wrap">
                                                <span className="font-semibold text-[#2D202C] text-sm">
                                                    {item.clusterName}
                                                </span>
                                                {item.entityType && (
                                                    <span className="px-1.5 py-0.5 rounded-full text-xs bg-[#F5F7FA] text-[#5A6A7E] capitalize">
                                                        {item.entityType}
                                                    </span>
                                                )}
                                                {comp && (
                                                    <span
                                                        className={`px-1.5 py-0.5 rounded-full text-xs border capitalize ${COMP_CLS[comp]}`}
                                                    >
                                                        {comp}
                                                    </span>
                                                )}
                                                {item.searchVolumeEstimate !== null && (
                                                    <span className="text-xs text-[#8FA0B4]">
                                                        {item.searchVolumeEstimate.toLocaleString()}{' '}
                                                        vol
                                                    </span>
                                                )}
                                                {!item.assignedContentLocationId && (
                                                    <span className="px-1.5 py-0.5 rounded-full text-xs border border-amber-200 bg-amber-50 text-amber-700">
                                                        Unassigned
                                                    </span>
                                                )}
                                                {conflictIds.has(item.id) && (
                                                    <span className="px-1.5 py-0.5 rounded-full text-xs border border-red-200 bg-red-50 text-red-700 inline-flex items-center gap-1">
                                                        <AlertTriangle className="w-3 h-3" />{' '}
                                                        Cannibalization Risk
                                                    </span>
                                                )}
                                            </div>
                                            <p className="text-xs text-[#5A6A7E] mt-1">
                                                <span className="font-medium">Primary:</span>{' '}
                                                {item.primaryKeyword}
                                            </p>
                                            {item.variants?.length > 0 && (
                                                <p className="text-xs text-[#8FA0B4] mt-0.5 truncate max-w-lg">
                                                    {item.variants.slice(0, 5).join(' · ')}
                                                    {item.variants.length > 5 &&
                                                        ` +${item.variants.length - 5} more`}
                                                </p>
                                            )}
                                        </div>
                                        <div className="flex items-center gap-1 shrink-0">
                                            <button
                                                onClick={() => {
                                                    setEditingId(item.id);
                                                    setEditForm({});
                                                }}
                                                className="p-1.5 rounded-lg border border-[#E8E3E1] text-[#5A6A7E] hover:bg-[#F5F0EE] transition-colors"
                                            >
                                                <Edit2 className="w-3.5 h-3.5" />
                                            </button>
                                            <button
                                                onClick={() => void handleDelete(item.id)}
                                                className="p-1.5 rounded-lg border border-red-200 text-red-500 hover:bg-red-50 transition-colors"
                                            >
                                                <Trash2 className="w-3.5 h-3.5" />
                                            </button>
                                        </div>
                                    </div>
                                )}
                            </div>
                        );
                    })
                )}
            </div>
        </div>
    );
}
