'use client';

import { useState, useEffect, useCallback } from 'react';
import { Plus, RefreshCw, CheckCircle, AlertTriangle, HelpCircle, ExternalLink, Trash2, Edit2, X, Save } from 'lucide-react';

type NapStatus = 'consistent' | 'inconsistent' | 'unchecked';
type Category = 'medical' | 'general' | 'local';

interface CitationSource {
    id: number;
    name: string;
    url: string;
    category: Category;
    napStatus: NapStatus;
    lastCheckedAt: string | null;
    listedName: string | null;
    listedPhone: string | null;
    listedAddress: string | null;
    notes: string | null;
    isMonitored: number;
    orderIndex: number;
}

const STATUS_META: Record<NapStatus, { icon: React.ReactNode; label: string; cls: string }> = {
    consistent: {
        icon: <CheckCircle className="w-4 h-4" />,
        label: 'Consistent',
        cls: 'text-emerald-600 bg-emerald-50 border-emerald-200',
    },
    inconsistent: {
        icon: <AlertTriangle className="w-4 h-4" />,
        label: 'Inconsistent',
        cls: 'text-amber-600 bg-amber-50 border-amber-200',
    },
    unchecked: {
        icon: <HelpCircle className="w-4 h-4" />,
        label: 'Unchecked',
        cls: 'text-[#8FA0B4] bg-[#F5F7FA] border-[#E8E3E1]',
    },
};

const BLANK_FORM = {
    name: '',
    url: '',
    category: 'general' as Category,
    notes: '',
};

export default function CitationManager() {
    const [items, setItems] = useState<CitationSource[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [adding, setAdding] = useState(false);
    const [saving, setSaving] = useState(false);
    const [editingId, setEditingId] = useState<number | null>(null);
    const [newForm, setNewForm] = useState(BLANK_FORM);
    const [editForm, setEditForm] = useState<Partial<CitationSource>>({});

    const load = useCallback(async () => {
        setLoading(true);
        setError(null);
        try {
            const res = await fetch('/api/admin/citations');
            const json = await res.json() as { success: boolean; data: CitationSource[] };
            if (json.success) setItems(json.data);
        } catch {
            setError('Failed to load citation sources');
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => { void load(); }, [load]);

    const handleAdd = async () => {
        if (!newForm.name || !newForm.url) return;
        setSaving(true);
        try {
            const res = await fetch('/api/admin/citations', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ ...newForm, isMonitored: true }),
            });
            const json = await res.json() as { success: boolean };
            if (json.success) { setAdding(false); setNewForm(BLANK_FORM); void load(); }
        } catch { setError('Failed to add citation'); }
        finally { setSaving(false); }
    };

    const handleStatusUpdate = async (id: number, napStatus: NapStatus, patch?: Partial<CitationSource>) => {
        try {
            await fetch(`/api/admin/citations/${id}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ napStatus, ...patch }),
            });
            void load();
        } catch { setError('Update failed'); }
    };

    const handleSaveEdit = async (id: number) => {
        setSaving(true);
        try {
            await fetch(`/api/admin/citations/${id}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(editForm),
            });
            setEditingId(null);
            void load();
        } catch { setError('Update failed'); }
        finally { setSaving(false); }
    };

    const handleDelete = async (id: number) => {
        if (!confirm('Delete this citation source?')) return;
        try {
            await fetch(`/api/admin/citations/${id}`, { method: 'DELETE' });
            void load();
        } catch { setError('Delete failed'); }
    };

    const consistent = items.filter((i) => i.napStatus === 'consistent').length;
    const inconsistent = items.filter((i) => i.napStatus === 'inconsistent').length;
    const unchecked = items.filter((i) => i.napStatus === 'unchecked').length;

    return (
        <div className="space-y-5">
            <div className="flex items-center justify-between">
                <div>
                    <h2 className="text-base font-semibold text-[#2D202C]">Citation Management</h2>
                    <p className="text-xs text-[#8FA0B4] mt-0.5">Track NAP consistency across directories.</p>
                </div>
                <div className="flex items-center gap-2">
                    <button onClick={() => void load()} disabled={loading} className="px-3 py-1.5 rounded-full border border-[#E8E3E1] bg-white text-xs text-[#5A6A7E] inline-flex items-center gap-1.5 hover:bg-[#F5F0EE] transition-colors disabled:opacity-50">
                        <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} /> Reload
                    </button>
                    <button onClick={() => setAdding(true)} className="px-3.5 py-1.5 rounded-full bg-[#2D202C] text-white text-xs font-medium inline-flex items-center gap-1.5 hover:bg-[#4A3548] transition-colors">
                        <Plus className="w-3.5 h-3.5" /> Add Source
                    </button>
                </div>
            </div>

            {/* Stats */}
            <div className="grid grid-cols-3 gap-3">
                {[
                    { label: 'Consistent', value: consistent, cls: 'text-emerald-600' },
                    { label: 'Inconsistent', value: inconsistent, cls: 'text-amber-600' },
                    { label: 'Unchecked', value: unchecked, cls: 'text-[#8FA0B4]' },
                ].map((s) => (
                    <div key={s.label} className="rounded-xl border border-[#E8E3E1]/60 bg-white p-3 text-center">
                        <p className={`text-xl font-bold ${s.cls}`}>{s.value}</p>
                        <p className="text-xs text-[#8FA0B4] mt-0.5">{s.label}</p>
                    </div>
                ))}
            </div>

            {error && <p className="text-sm text-red-600">{error}</p>}

            {/* Add form */}
            {adding && (
                <div className="rounded-2xl border border-[#CEA277]/30 bg-gradient-to-br from-[#CEA277]/5 to-white p-4 space-y-3">
                    <p className="text-xs font-semibold text-[#2D202C]">New Citation Source</p>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                        <input value={newForm.name} onChange={(e) => setNewForm((p) => ({ ...p, name: e.target.value }))} placeholder="Name (e.g. ZnanyLekarz)" className="rounded-lg border border-[#E8E3E1] bg-white px-3 py-2 text-sm text-[#2D202C] focus:outline-none focus:ring-2 focus:ring-[#CEA277]/40" />
                        <input value={newForm.url} onChange={(e) => setNewForm((p) => ({ ...p, url: e.target.value }))} placeholder="https://…" className="rounded-lg border border-[#E8E3E1] bg-white px-3 py-2 text-sm text-[#2D202C] focus:outline-none focus:ring-2 focus:ring-[#CEA277]/40" />
                        <select value={newForm.category} onChange={(e) => setNewForm((p) => ({ ...p, category: e.target.value as Category }))} className="rounded-lg border border-[#E8E3E1] bg-white px-3 py-2 text-sm text-[#2D202C] focus:outline-none">
                            <option value="general">General</option>
                            <option value="medical">Medical</option>
                            <option value="local">Local</option>
                        </select>
                    </div>
                    <div className="flex items-center gap-2">
                        <button onClick={() => void handleAdd()} disabled={saving} className="px-4 py-1.5 rounded-full bg-[#2D202C] text-white text-xs font-medium disabled:opacity-50 hover:bg-[#4A3548] transition-colors inline-flex items-center gap-1.5">
                            <Save className="w-3.5 h-3.5" /> {saving ? 'Saving…' : 'Add'}
                        </button>
                        <button onClick={() => { setAdding(false); setNewForm(BLANK_FORM); }} className="px-3 py-1.5 rounded-full border border-[#E8E3E1] text-xs text-[#5A6A7E] hover:bg-[#F5F0EE] transition-colors">
                            Cancel
                        </button>
                    </div>
                </div>
            )}

            {/* Table */}
            <div className="rounded-2xl border border-[#E8E3E1]/60 bg-white overflow-hidden">
                <table className="w-full text-sm">
                    <thead>
                        <tr className="border-b border-[#E8E3E1] bg-[#FAFBFD]">
                            <th className="px-4 py-2.5 text-left text-xs font-semibold text-[#8FA0B4] uppercase tracking-wide">Directory</th>
                            <th className="px-4 py-2.5 text-left text-xs font-semibold text-[#8FA0B4] uppercase tracking-wide">Category</th>
                            <th className="px-4 py-2.5 text-left text-xs font-semibold text-[#8FA0B4] uppercase tracking-wide">Status</th>
                            <th className="px-4 py-2.5 text-left text-xs font-semibold text-[#8FA0B4] uppercase tracking-wide hidden lg:table-cell">Last Checked</th>
                            <th className="px-4 py-2.5 text-right text-xs font-semibold text-[#8FA0B4] uppercase tracking-wide">Actions</th>
                        </tr>
                    </thead>
                    <tbody>
                        {loading ? (
                            <tr><td colSpan={5} className="px-4 py-8 text-center text-sm text-[#8FA0B4]"><RefreshCw className="w-4 h-4 animate-spin inline mr-2" />Loading…</td></tr>
                        ) : items.length === 0 ? (
                            <tr><td colSpan={5} className="px-4 py-8 text-center text-sm text-[#8FA0B4]">No citation sources yet.</td></tr>
                        ) : items.map((item) => {
                            const meta = STATUS_META[item.napStatus];
                            const isEditing = editingId === item.id;
                            return (
                                <tr key={item.id} className="border-b border-[#E8E3E1]/60 last:border-0 hover:bg-[#FAFBFD] transition-colors">
                                    <td className="px-4 py-3">
                                        {isEditing ? (
                                            <div className="space-y-1">
                                                <input value={editForm.name ?? item.name} onChange={(e) => setEditForm((p) => ({ ...p, name: e.target.value }))} className="w-full rounded border border-[#E8E3E1] px-2 py-1 text-xs focus:outline-none" />
                                                <input value={editForm.listedName ?? item.listedName ?? ''} onChange={(e) => setEditForm((p) => ({ ...p, listedName: e.target.value }))} placeholder="Listed name in directory" className="w-full rounded border border-[#E8E3E1] px-2 py-1 text-xs focus:outline-none text-[#5A6A7E]" />
                                                <input value={editForm.listedPhone ?? item.listedPhone ?? ''} onChange={(e) => setEditForm((p) => ({ ...p, listedPhone: e.target.value }))} placeholder="Listed phone" className="w-full rounded border border-[#E8E3E1] px-2 py-1 text-xs focus:outline-none text-[#5A6A7E]" />
                                                <input value={editForm.listedAddress ?? item.listedAddress ?? ''} onChange={(e) => setEditForm((p) => ({ ...p, listedAddress: e.target.value }))} placeholder="Listed address" className="w-full rounded border border-[#E8E3E1] px-2 py-1 text-xs focus:outline-none text-[#5A6A7E]" />
                                            </div>
                                        ) : (
                                            <div>
                                                <a href={item.url} target="_blank" rel="noopener noreferrer" className="font-medium text-[#2D202C] hover:text-[#CEA277] inline-flex items-center gap-1 transition-colors">
                                                    {item.name} <ExternalLink className="w-3 h-3" />
                                                </a>
                                                {(item.listedName || item.listedPhone) && (
                                                    <p className="text-xs text-[#8FA0B4] mt-0.5">
                                                        {item.listedName && <span>{item.listedName}</span>}
                                                        {item.listedPhone && <span className="ml-2">{item.listedPhone}</span>}
                                                    </p>
                                                )}
                                            </div>
                                        )}
                                    </td>
                                    <td className="px-4 py-3">
                                        <span className="text-xs text-[#5A6A7E] capitalize">{item.category}</span>
                                    </td>
                                    <td className="px-4 py-3">
                                        {isEditing ? (
                                            <select
                                                value={editForm.napStatus ?? item.napStatus}
                                                onChange={(e) => setEditForm((p) => ({ ...p, napStatus: e.target.value as NapStatus }))}
                                                className="rounded border border-[#E8E3E1] px-2 py-1 text-xs focus:outline-none"
                                            >
                                                <option value="consistent">Consistent</option>
                                                <option value="inconsistent">Inconsistent</option>
                                                <option value="unchecked">Unchecked</option>
                                            </select>
                                        ) : (
                                            <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs border ${meta.cls}`}>
                                                {meta.icon} {meta.label}
                                            </span>
                                        )}
                                    </td>
                                    <td className="px-4 py-3 hidden lg:table-cell text-xs text-[#8FA0B4]">
                                        {item.lastCheckedAt ? new Date(item.lastCheckedAt).toLocaleDateString('pl-PL') : '—'}
                                    </td>
                                    <td className="px-4 py-3">
                                        <div className="flex items-center justify-end gap-1">
                                            {isEditing ? (
                                                <>
                                                    <button onClick={() => void handleSaveEdit(item.id)} disabled={saving} className="p-1.5 rounded-lg bg-[#2D202C] text-white hover:bg-[#4A3548] transition-colors disabled:opacity-50">
                                                        <Save className="w-3.5 h-3.5" />
                                                    </button>
                                                    <button onClick={() => { setEditingId(null); setEditForm({}); }} className="p-1.5 rounded-lg border border-[#E8E3E1] text-[#5A6A7E] hover:bg-[#F5F0EE] transition-colors">
                                                        <X className="w-3.5 h-3.5" />
                                                    </button>
                                                </>
                                            ) : (
                                                <>
                                                    <button
                                                        onClick={() => {
                                                            const next: NapStatus = item.napStatus === 'unchecked' ? 'consistent' : item.napStatus === 'consistent' ? 'inconsistent' : 'unchecked';
                                                            void handleStatusUpdate(item.id, next);
                                                        }}
                                                        className="px-2 py-1 rounded-lg border border-[#E8E3E1] text-xs text-[#5A6A7E] hover:bg-[#F5F0EE] transition-colors"
                                                        title="Cycle status"
                                                    >
                                                        Mark checked
                                                    </button>
                                                    <button onClick={() => { setEditingId(item.id); setEditForm({}); }} className="p-1.5 rounded-lg border border-[#E8E3E1] text-[#5A6A7E] hover:bg-[#F5F0EE] transition-colors">
                                                        <Edit2 className="w-3.5 h-3.5" />
                                                    </button>
                                                    <button onClick={() => void handleDelete(item.id)} className="p-1.5 rounded-lg border border-red-200 text-red-500 hover:bg-red-50 transition-colors">
                                                        <Trash2 className="w-3.5 h-3.5" />
                                                    </button>
                                                </>
                                            )}
                                        </div>
                                    </td>
                                </tr>
                            );
                        })}
                    </tbody>
                </table>
            </div>
        </div>
    );
}
